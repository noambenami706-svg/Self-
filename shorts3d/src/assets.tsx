// Real (CC0, Poly Haven) assets: glTF models, PBR textures and HDRI lighting.
// Everything is preloaded once (delayRender) so each frame renders with all assets ready.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { continueRender, delayRender, staticFile } from "remotion";
import { V3 } from "./kit";

export const MODELS = ["fancy_picture_frame_01", "Chandelier_01", "ArmChair_01", "WoodenTable_01", "folding_wooden_stool", "Lantern_01", "can_rusted",
  "Barrel_01", "brass_candleholders", "ceramic_vase_01", "GothicCabinet_01", "painted_wooden_bench", "hanging_industrial_lamp", "WoodenChair_01", "metal_office_desk"] as const;
export const TEXTURES = ["brick_wall_001", "brown_planks_05", "castle_brick_02_red", "checkered_pavement_tiles", "clay_plaster", "red_brick_03", "dark_brick_wall", "cobblestone_floor_01", "grey_roof_tiles"] as const;
export const HDRIS = ["kloofendal_48d_partly_cloudy_puresky", "brown_photostudio_02"] as const;

const gltfs: Record<string, THREE.Group> = {};
const imgs: Record<string, THREE.Texture> = {};
const hdrs: Record<string, THREE.DataTexture> = {};
let all: Promise<void> | null = null;
export const preloadAssets = () => {
  if (all) return all;
  const gl = new GLTFLoader(); const tl = new THREE.TextureLoader(); const rl = new RGBELoader();
  const jobs: Promise<unknown>[] = [];
  for (const m of MODELS) jobs.push(gl.loadAsync(staticFile(`assets/models/${m}/${m}.gltf`)).then((g) => { gltfs[m] = g.scene; }).catch(() => undefined));
  for (const t of TEXTURES) for (const k of ["diff", "nor", "rough"]) jobs.push(tl.loadAsync(staticFile(`assets/tex/${t}/${k}.jpg`)).then((x) => { imgs[`${t}/${k}`] = x; }).catch(() => undefined));
  for (const h of HDRIS) jobs.push(rl.loadAsync(staticFile(`assets/hdri/${h}.hdr`)).then((x) => { x.mapping = THREE.EquirectangularReflectionMapping; hdrs[h] = x; }).catch(() => undefined));
  all = Promise.all(jobs).then(() => undefined);
  return all;
};
export const useAssetsReady = () => {
  const [ready, setReady] = React.useState(false);
  const [h] = React.useState(() => delayRender("assets", { timeoutInMilliseconds: 120000 }));
  React.useEffect(() => { preloadAssets().then(() => { setReady(true); continueRender(h); }); }, [h]);
  return ready;
};

/** A cloned glTF model. `fit` scales it so its largest dimension equals fit (world units); it is grounded at y=0. */
export const Model: React.FC<{ id: (typeof MODELS)[number]; p?: V3; r?: V3; s?: number; fit?: number; tint?: string }> = ({ id, p = [0, 0, 0], r = [0, 0, 0], s = 1, fit, tint }) => {
  const obj = useMemo(() => {
    const src = gltfs[id]; if (!src) return null;
    const c = src.clone(true);
    c.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (tint) { o.material = o.material.clone(); o.material.color = new THREE.Color(tint); } } });
    const box = new THREE.Box3().setFromObject(c); const size = box.getSize(new THREE.Vector3());
    const k = fit ? fit / Math.max(size.x, size.y, size.z) : 1;
    c.scale.setScalar(k); c.position.set(-(box.min.x + size.x / 2) * k, -box.min.y * k, -(box.min.z + size.z / 2) * k);
    const g = new THREE.Group(); g.add(c); return g;
  }, [id, fit, tint]);
  if (!obj) return null;
  return <group position={p} rotation={r} scale={s}><primitive object={obj} /></group>;
};

const pbrCache: Record<string, THREE.MeshStandardMaterial> = {};
/** PBR material from a Poly Haven texture set, tiled `rep` times. */
export const pbr = (id: (typeof TEXTURES)[number], rep: [number, number] = [1, 1], tint = "#ffffff", rough = 1) => {
  const k = id + rep + tint + rough;
  if (!pbrCache[k]) {
    const tex = (n: string, srgb: boolean) => {
      const base = imgs[`${id}/${n}`]; if (!base) return null;
      const t = base.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
    };
    pbrCache[k] = new THREE.MeshStandardMaterial({ map: tex("diff", true), normalMap: tex("nor", false), roughnessMap: tex("rough", false), roughness: rough, color: tint });
  }
  return pbrCache[k];
};

/** Image-based lighting (and optional visible sky) from an HDRI. */
export const Env: React.FC<{ id: (typeof HDRIS)[number]; background?: boolean; intensity?: number; rot?: number }> = ({ id, background, intensity = 1, rot = 0 }) => {
  const { gl, scene } = useThree();
  useMemo(() => {
    const h = hdrs[id]; if (!h) return;
    const pm = new THREE.PMREMGenerator(gl); const env = pm.fromEquirectangular(h).texture; pm.dispose();
    scene.environment = env; (scene as any).environmentIntensity = intensity; (scene as any).environmentRotation = new THREE.Euler(0, rot, 0);
    if (background) { scene.background = h; (scene as any).backgroundRotation = new THREE.Euler(0, rot, 0); (scene as any).backgroundIntensity = 1; }
  }, [id, gl, scene, background, intensity, rot]);
  return null;
};
