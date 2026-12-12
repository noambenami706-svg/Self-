// 3D kit: stylized low-poly world pieces + flat round-head character billboards.
import React, { createContext, useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export type V3 = [number, number, number];
export const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---------------------------------------------------------------- shot context (camera + timing)
type ShotCtx = { f: number; dur: number; p: number; t: number; cam: V3 };
export const Shot = createContext<ShotCtx>({ f: 0, dur: 1, p: 0, t: 0, cam: [0, 0, 10] });
export const useShot = () => useContext(Shot);

export type CamSpec = { from: V3; to?: V3; look: V3; lookTo?: V3; fov?: number; fovTo?: number; shake?: number; orbit?: number; path?: V3[]; lookPath?: V3[]; ease?: "inout" | "out" | "in" | "linear"; hand?: number };
const crPath = (pts: V3[], k: number): V3 => { const c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, "centripetal"); const v = c.getPoint(Math.max(0, Math.min(1, k))); return [v.x, v.y, v.z]; };

const CamApply: React.FC<{ pos: V3; look: V3; fov: number }> = ({ pos, look, fov }) => {
  const { camera } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...pos); c.fov = fov; c.near = 0.1; c.far = 800; c.lookAt(...look); c.updateProjectionMatrix();
  return null;
};

export const ShotScene: React.FC<{ dur: number; cam: CamSpec; children: React.ReactNode; sky?: [string, string]; fog?: [string, number, number] }> = ({ dur, cam, children, sky, fog }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const p = Math.min(1, f / Math.max(1, dur));
  const e = cam.ease === "linear" ? p : cam.ease === "out" ? 1 - Math.pow(1 - p, 3) : cam.ease === "in" ? p * p * p : ease(p) * 0.85 + p * 0.15;
  let pos = cam.path ? crPath([cam.from, ...cam.path], e) : lerp3(cam.from, cam.to ?? cam.from, e);
  if (cam.orbit) {
    const a = cam.orbit * (e - 0.5); const dx = pos[0] - cam.look[0], dz = pos[2] - cam.look[2];
    pos = [cam.look[0] + dx * Math.cos(a) - dz * Math.sin(a), pos[1], cam.look[2] + dx * Math.sin(a) + dz * Math.cos(a)];
  }
  const t = f / fps;
  if (cam.shake) pos = [pos[0] + Math.sin(t * 61) * cam.shake * Math.max(0, 1 - p * 1.5), pos[1] + Math.cos(t * 47) * cam.shake * Math.max(0, 1 - p * 1.5), pos[2]];
  const hd = cam.hand ?? 0.02; pos = [pos[0] + Math.sin(t * 0.9) * hd, pos[1] + Math.sin(t * 1.3 + 1) * hd * 0.6, pos[2]];
  const look = cam.lookPath ? crPath([cam.look, ...cam.lookPath], e) : lerp3(cam.look, cam.lookTo ?? cam.look, e);
  const fovNow = lerp(cam.fov ?? 42, cam.fovTo ?? cam.fov ?? 42, e);
  return (
    <Shot.Provider value={{ f, dur, p, t, cam: pos }}>
      <CamApply pos={pos} look={look} fov={fovNow} />
      {sky && <Sky top={sky[0]} bottom={sky[1]} />}
      {fog && <fog attach="fog" args={fog} />}
      {children}
    </Shot.Provider>
  );
};

// ---------------------------------------------------------------- environment
export const Sky: React.FC<{ top: string; bottom: string }> = ({ top, bottom }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
    fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.15,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, h),1.0);} ",
  }), [top, bottom]);
  const { cam } = useShot();
  return <mesh position={cam} material={mat} renderOrder={-10}><sphereGeometry args={[400, 24, 16]} /></mesh>;
};

export const Lights: React.FC<{ sun?: V3; color?: string; intensity?: number; ambient?: number; ground?: string; skyc?: string; area?: number }> = ({ sun = [8, 14, 6], color = "#fff1d6", intensity = 2.6, ambient = 1.1, ground = "#6a7a5a", skyc = "#cfe6ff", area = 25 }) => (
  <>
    <hemisphereLight args={[skyc, ground, ambient]} />
    <directionalLight position={sun} intensity={intensity} color={color} castShadow
      shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0005} shadow-radius={6}
      shadow-camera-left={-area} shadow-camera-right={area} shadow-camera-top={area} shadow-camera-bottom={-area} shadow-camera-far={120} />
  </>
);

export const Ground: React.FC<{ color: string; size?: number; y?: number }> = ({ color, size = 400, y = 0 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshStandardMaterial color={color} roughness={1} /></mesh>
);

export const Box: React.FC<{ p: V3; s: V3; c: string; r?: V3; rough?: number; metal?: number; emissive?: string; ei?: number; cast?: boolean }> = ({ p, s, c, r = [0, 0, 0], rough = 0.8, metal = 0, emissive, ei = 0, cast = true }) => (
  <mesh position={p} rotation={r} castShadow={cast} receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={rough} metalness={metal} emissive={emissive ?? "#000"} emissiveIntensity={ei} /></mesh>
);
export const Cyl: React.FC<{ p: V3; rt: number; rb?: number; h: number; c: string; r?: V3; seg?: number; metal?: number; rough?: number; emissive?: string; ei?: number }> = ({ p, rt, rb, h, c, r = [0, 0, 0], seg = 16, metal = 0, rough = 0.7, emissive, ei = 0 }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow><cylinderGeometry args={[rt, rb ?? rt, h, seg]} /><meshStandardMaterial color={c} metalness={metal} roughness={rough} emissive={emissive ?? "#000"} emissiveIntensity={ei} /></mesh>
);
export const Ball: React.FC<{ p: V3; r: number; c: string; s?: V3; emissive?: string; ei?: number; opacity?: number }> = ({ p, r, c, s = [1, 1, 1], emissive, ei = 0, opacity = 1 }) => (
  <mesh position={p} scale={s} castShadow={opacity > 0.9}><sphereGeometry args={[r, 18, 12]} /><meshStandardMaterial color={c} emissive={emissive ?? "#000"} emissiveIntensity={ei} transparent={opacity < 1} opacity={opacity} roughness={0.8} /></mesh>
);
/** a bar between two points */
export const Bar: React.FC<{ a: V3; b: V3; w: number; c: string }> = ({ a, b, w, c }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb); const mid = va.clone().add(vb).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return <mesh position={mid} quaternion={q} castShadow><boxGeometry args={[w, len, w]} /><meshStandardMaterial color={c} roughness={0.6} metalness={0.3} /></mesh>;
};

export const Tree: React.FC<{ p: V3; s?: number; c?: string }> = ({ p, s = 1, c = "#3f8f3a" }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.8, 0]} rt={0.18} rb={0.25} h={1.6} c="#6b4a2b" seg={7} />
    <mesh position={[0, 2.4, 0]} castShadow><coneGeometry args={[1.1, 2.2, 7]} /><meshStandardMaterial color={c} flatShading /></mesh>
    <mesh position={[0, 3.4, 0]} castShadow><coneGeometry args={[0.8, 1.7, 7]} /><meshStandardMaterial color={c} flatShading /></mesh>
  </group>
);

export const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// ---------------------------------------------------------------- canvas textures (newspapers, labels, receipts)
export const useCanvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, key: string) =>
  useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d")!; draw(g);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

export const Panel: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; r?: V3; emissive?: boolean }> = ({ p, w, h, tex, r = [0, 0, 0], emissive }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <planeGeometry args={[w, h]} />
    {emissive ? <meshBasicMaterial map={tex} side={THREE.DoubleSide} /> : <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.9} />}
  </mesh>
);

// ---------------------------------------------------------------- characters (flat sprites in 3D, like the reference style)
const imgCache: Record<string, HTMLImageElement> = {};
const texCache: Record<string, THREE.Texture> = {};
let preloadPromise: Promise<void> | null = null;
/** Load every sprite image once, before any frame renders (textures must exist when the frame is drawn). */
export const preloadSprites = () => {
  if (!preloadPromise) preloadPromise = fetch(staticFile("sprites/index.json")).then((r) => r.json()).then((names: string[]) =>
    Promise.all(names.map((n) => new Promise<void>((res) => { const im = new Image(); im.onload = () => { imgCache[n] = im; res(); }; im.onerror = () => res(); im.src = staticFile(`sprites/${n}.png`); }))).then(() => undefined));
  return preloadPromise;
};
export const useSpriteTex = (name: string) => useMemo(() => {
  if (texCache[name]) return texCache[name];
  const im = imgCache[name] ?? imgCache[name.replace(/_(point|cross|shake|up)/, "_down")];
  const tx = new THREE.Texture(im); tx.needsUpdate = true; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; texCache[name] = tx; return tx;
}, [name]);

const blobTex = (() => { let t: THREE.Texture | null = null; return () => {
  if (t) return t; const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); t = new THREE.CanvasTexture(cv); return t; }; })();

export type CharProps = { role: string; expr?: string; arms?: string; red?: boolean; p: V3; h?: number; flip?: boolean; bob?: number; walk?: number; face?: boolean; lean?: number };
/** Billboard character. h = height in world units (head+body). Faces the camera on Y. */
export const Char: React.FC<CharProps> = ({ role, expr = "neutral", arms = "down", red, p, h = 1.9, flip, bob = 0, walk = 0, face = true, lean = 0 }) => {
  const name = `${role}_${expr}_${arms}${red ? "_red" : ""}`;
  const tex = useSpriteTex(name); const { t, cam } = useShot();
  const aspect = 700 / 1000 * 1.0; // sprites are 700 wide, height cropped (~ up to 1000)
  const img: any = tex.image; const ar = img && img.width ? img.width / img.height : aspect;
  const w = h * ar;
  const by = Math.abs(Math.sin(t * (walk ? 9 : 3) + p[0])) * (walk ? 0.08 : 0.02) * h + bob;
  const yaw = face ? Math.atan2(cam[0] - p[0], cam[2] - p[2]) : 0;
  return (
    <group position={p}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><planeGeometry args={[w * 0.75, w * 0.3]} /><meshBasicMaterial map={blobTex()} transparent depthWrite={false} /></mesh>
      <group rotation={[0, yaw, 0]}>
        <mesh position={[0, h / 2 + by, 0]} rotation={[0, 0, lean + (walk ? Math.sin(t * 9 + p[0]) * 0.05 : 0)]} scale={[flip ? -1 : 1, 1, 1]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={tex} transparent alphaTest={0.4} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- effects
export const Sparkles: React.FC<{ center: V3; spread: number; n?: number; color?: string; size?: number }> = ({ center, spread, n = 30, color = "#ffffff", size = 0.06 }) => {
  const { t } = useShot(); const r = rng(42);
  return <>{Array.from({ length: n }).map((_, i) => {
    const x = center[0] + (r() - 0.5) * spread, y = center[1] + (r() - 0.5) * spread * 0.6, z = center[2] + (r() - 0.5) * spread;
    const k = Math.max(0, Math.sin(t * (3 + r() * 4) + r() * 10)); return <Ball key={i} p={[x, y, z]} r={size * (0.3 + k)} c={color} emissive={color} ei={2} />;
  })}</>;
};

export const Explosion: React.FC<{ p: V3; k: number; s?: number }> = ({ p, k, s = 1 }) => (
  <group position={p} scale={s * (0.3 + ease(k * 2) * 1.4)}>
    <Ball p={[0, 0, 0]} r={1} c="#ff7a1a" emissive="#ff5a00" ei={1.5} opacity={Math.max(0, 1 - k)} />
    <Ball p={[0.3, 0.4, 0.3]} r={0.7} c="#ffd25a" emissive="#ffb000" ei={2} opacity={Math.max(0, 1 - k)} />
    <Ball p={[-0.2, 0.9, 0]} r={0.6} c="#555" opacity={Math.max(0, 0.8 - k * 0.5)} />
  </group>
);
