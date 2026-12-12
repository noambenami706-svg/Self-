// Teaser: Han van Meegeren - painting a "Vermeer" in custody to escape a treason charge (1945).
import React from "react";
import * as THREE from "three";
import { ShotScene, V3, useShot, ease, lerp } from "../kit";
import { Story } from "../Short";
import { Env, Model, pbr } from "../assets";
import {
  Char3, CharSpec, CloudSky, Easel, Frame, Stick, TBall, TBox, TCyl, ToonLights, brickTex, marbleTex, masterpiece, newspaper,
  paint, plankTex, plasterTex, wallpaperTex, toonMat,
} from "../toon";

// ---------------------------------------------------------------- cast (distinct silhouettes, costume = role)
const HAN: Omit<CharSpec, "p"> = { body: "#ece4cf", body2: "#5a3b22", hat: "beret", hatC: "#9b1f2e", stache: "#2a1a10", seed: 1 };
const GUARD_BIG: Omit<CharSpec, "p"> = { body: "#2b3f7a", hat: "police", hatC: "#1b2550", fat: 1.55, seed: 2 };
const GUARD_THIN: Omit<CharSpec, "p"> = { body: "#2b3f7a", hat: "police", hatC: "#1b2550", fat: 0.8, tall: 1.3, seed: 3 };
const EXPERT: Omit<CharSpec, "p"> = { body: "#6b4a2e", body2: "#3c2a1a", hat: "bowler", hatC: "#2a1e16", glasses: true, seed: 4 };
const OFFICER: Omit<CharSpec, "p"> = { body: "#eef0f2", body2: "#c9a227", hat: "officer", hatC: "#e9ecef", fat: 1.75, seed: 5 };

// ---------------------------------------------------------------- hand props
const Brush: React.FC<{ c?: string }> = ({ c = "#2a4fa8" }) => (
  <group rotation={[0.9, 0, -0.3]}><TCyl p={[0, 0.16, 0]} rt={0.018} h={0.34} c="#c08a3e" line={0.008} /><TBall p={[0, 0.35, 0]} r={0.035} c={c} s={[1, 1.6, 1]} line={0.008} /></group>
);
const Palette: React.FC = () => (
  <group rotation={[-1.2, 0, 0.3]}>
    <TCyl p={[0, 0, 0]} rt={0.24} h={0.03} c="#d8b07a" line={0.01} />
    {["#2a4fa8", "#b8392f", "#e8c35a", "#f5f1e6", "#3c7a3a"].map((c, i) => <TBall key={i} p={[Math.cos(i * 1.1) * 0.15, 0.03, Math.sin(i * 1.1) * 0.15]} r={0.035} c={c} s={[1, 0.4, 1]} line={0} />)}
  </group>
);
const Glass: React.FC = () => (
  <group><TCyl p={[0, 0.06, 0]} rt={0.008} h={0.12} c="#dfe9f0" line={0.006} /><TCyl p={[0, 0.17, 0]} rt={0.07} rb={0.03} h={0.12} c="#7d1328" line={0.008} /></group>
);
const Magnifier: React.FC = () => (
  <group rotation={[0.3, 0, 0.4]}><TCyl p={[0, 0.1, 0]} rt={0.02} h={0.2} c="#3c2a1a" line={0.008} />
    <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.018, 8, 24]} /><meshToonMaterial color="#c9a227" /></mesh>
    <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.1, 24]} /><meshBasicMaterial color="#bfe6ff" transparent opacity={0.45} side={THREE.DoubleSide} /></mesh></group>
);
const Rifle: React.FC = () => (
  <group rotation={[0.1, 0, -0.5]}><TBox p={[0, 0.2, 0]} s={[0.05, 0.9, 0.06]} c="#5a3b22" /><TCyl p={[0, 0.75, 0]} rt={0.018} h={0.5} c="#3a3f47" line={0.008} /></group>
);

// ---------------------------------------------------------------- sets
/** The custody studio: warm brick + planks (orange) against blue uniforms and a blue window. */
const Studio: React.FC<{ art: THREE.Texture }> = ({ art }) => {
  const { t } = useShot();
  const cal = paint("cal1945", 256, 320, (g, w, h) => {
    g.fillStyle = "#f6f1e3"; g.fillRect(0, 0, w, h); g.fillStyle = "#c4161c"; g.fillRect(0, 0, w, 80);
    g.fillStyle = "#fff"; g.font = "bold 50px sans-serif"; g.textAlign = "center"; g.fillText("JULI", w / 2, 58);
    g.fillStyle = "#15131a"; g.font = "900 96px sans-serif"; g.fillText("1945", w / 2, 180);
    g.font = "bold 22px sans-serif"; for (let i = 0; i < 28; i++) g.fillText(String(i + 1), 30 + (i % 7) * 33, 220 + Math.floor(i / 7) * 26);
  });
  const sign = paint("signAtelier", 512, 128, (g, w, h) => { g.fillStyle = "#1d2b55"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3c43a"; g.font = "900 64px sans-serif"; g.textAlign = "center"; g.fillText("CEL 7 · BEWAKING", w / 2, 86); });
  const view = paint("winview", 512, 400, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3d8fe6"); gr.addColorStop(1, "#bfe3ff"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff"; for (const [x, y, r] of [[120, 90, 40], [170, 80, 55], [230, 95, 38], [380, 150, 30], [420, 140, 42]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = "#9a6b4a"; for (let i = 0; i < 6; i++) g.fillRect(i * 90, 280 - (i % 3) * 30, 80, 200); g.fillStyle = "#6e8f4a"; g.fillRect(0, 360, w, 40);
  });
  const brick = pbr("brick_wall_001", [4, 1.6], "#ffd9c4");
  // back wall built around a window opening so the sun through it casts bar shadows on the floor
  const W = 16, H = 6, wx = -1.6, wy = 3.4, ww = 1.8, wh = 1.5;
  return (
    <>
      <Env id="brown_photostudio_02" intensity={0.55} />
      <hemisphereLight args={["#fff4e6", "#a07850", 0.9]} />
      <directionalLight position={[-6.5, 9, -14]} target-position={[0, 0, 1]} intensity={4.2} color="#ffe3b0" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-far={40} shadow-bias={-0.0006} />
      <directionalLight position={[5, 6, 8]} intensity={1.1} color="#cfe2ff" />
      <pointLight position={[2.5, 2.6, 1.2]} intensity={5} color="#ffb766" distance={8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pbr("brown_planks_05", [5, 5], "#ffe2c0")}><planeGeometry args={[16, 16]} /></mesh>
      {[[-W / 4 + wx / 2 - ww / 4 - 0.0, wy, (W / 2 + wx - ww / 2)], [W / 4 + wx / 2 + ww / 4, wy, (W / 2 - wx - ww / 2)]].map(([cx, , w], i) => (
        <mesh key={i} position={[i === 0 ? wx - ww / 2 - (w as number) / 2 : wx + ww / 2 + (w as number) / 2, H / 2, -3.5]} castShadow receiveShadow material={brick}><boxGeometry args={[w as number, H, 0.3]} /></mesh>
      ))}
      <mesh position={[wx, (wy - wh / 2) / 2, -3.5]} castShadow receiveShadow material={brick}><boxGeometry args={[ww, wy - wh / 2, 0.3]} /></mesh>
      <mesh position={[wx, (H + wy + wh / 2) / 2, -3.5]} castShadow receiveShadow material={brick}><boxGeometry args={[ww, H - wy - wh / 2, 0.3]} /></mesh>
      <mesh position={[wx, wy, -4.6]}><planeGeometry args={[4, 3.2]} /><meshBasicMaterial map={view} toneMapped={false} /></mesh>
      {[-0.6, -0.2, 0.2, 0.6].map((x) => <TCyl key={x} p={[wx + x, wy, -3.42]} rt={0.035} h={wh} c="#3a3f47" line={0.012} />)}
      <TBox p={[wx, wy - wh / 2 - 0.06, -3.3]} s={[ww + 0.3, 0.12, 0.35]} c="#7a4a2a" />
      <mesh position={[-4.5, 3, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={pbr("brick_wall_001", [3, 1.6], "#ffcfb5")}><planeGeometry args={[12, 6]} /></mesh>
      <mesh position={[5, 3, 1]} rotation={[0, -Math.PI / 2, 0]} receiveShadow material={pbr("clay_plaster", [3, 1.5], "#f3e2c4")}><planeGeometry args={[12, 6]} /></mesh>
      {/* dust in the sunbeam */}
      {Array.from({ length: 40 }).map((_, i) => { const r = (i * 9301 + 49297) % 233280 / 233280, r2 = (i * 4271 + 13) % 997 / 997; const y = 0.4 + ((r * 4 + t * 0.08) % 3.2);
        return <mesh key={i} position={[-1.2 + r2 * 1.2 + y * 0.18, y, -2.6 + r * 2.4 + y * 0.35]}><sphereGeometry args={[0.012, 6, 4]} /><meshBasicMaterial color="#fff6d8" transparent opacity={0.7} /></mesh>; })}
      <mesh position={[2.6, 3.1, -3.34]}><planeGeometry args={[0.85, 1.06]} /><meshStandardMaterial map={cal} roughness={0.9} /></mesh>
      <mesh position={[0.9, 5.0, -3.34]}><planeGeometry args={[2.6, 0.65]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      {/* real props */}
      <Model id="WoodenTable_01" p={[2.7, 0, -2.2]} fit={1.9} />
      {["#2a4fa8", "#b8392f", "#e8c35a", "#3c7a3a"].map((c, i) => <Model key={c} id="can_rusted" p={[2.0 + i * 0.36, 0.86, -2.1 + (i % 2) * 0.2]} fit={0.26} tint={c} />)}
      <Model id="ceramic_vase_01" p={[3.4, 0.86, -2.4]} fit={0.35} />
      {[0, 1, 2].map((k) => <Stick key={k} a={[3.4, 1.05, -2.4]} b={[3.32 + k * 0.08, 1.45, -2.42]} w={0.015} c="#c08a3e" />)}
      <Model id="Lantern_01" p={[1.9, 0.86, -2.45]} fit={0.4} />
      <Model id="Barrel_01" p={[-3.8, 0, -2.7]} fit={1.1} />
      <Model id="folding_wooden_stool" p={[0.45, 0, 1.0]} r={[0, 0.5, 0]} fit={0.6} />
      <TBox p={[-3.9, 0.75, -3.1]} s={[1.1, 1.5, 0.06]} c="#e9dcc0" r={[0, 0.3, -0.12]} />
      <TBox p={[-3.2, 0.6, -3.2]} s={[0.9, 1.2, 0.06]} c="#d8c9a6" r={[0, 0.15, 0.1]} />
      <Easel p={[-0.1, 0, -0.5]} ry={0.55} art={art} w={1.3} h={1.5} />
    </>
  );
};

const Hall: React.FC = () => {
  const art = masterpiece("adulteress", 1, "");
  const art2 = paint("art-landscape", 512, 380, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9cc3e6"); gr.addColorStop(0.6, "#e7d7a8"); gr.addColorStop(0.61, "#5d7a3a"); gr.addColorStop(1, "#33461f"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#7a4a2a"; g.fillRect(320, 150, 30, 90); g.beginPath(); g.moveTo(280, 160); g.lineTo(335, 60); g.lineTo(390, 160); g.fill(); });
  const wp = new THREE.MeshStandardMaterial({ map: wallpaperTex("#9a1d2c", "#d4a640", [6, 3]), roughness: 0.7 });
  return (
    <>
      <Env id="brown_photostudio_02" intensity={0.7} />
      <hemisphereLight args={["#fff0d8", "#7a2a2a", 0.8]} />
      <directionalLight position={[4, 10, 8]} intensity={2.4} color="#fff0d0" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <pointLight position={[0, 4.4, 0.5]} intensity={10} color="#ffd38a" distance={12} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pbr("checkered_pavement_tiles", [5, 5], "#ffffff", 0.35)}><planeGeometry args={[18, 18]} /></mesh>
      <mesh position={[0, 3.5, -3.2]} receiveShadow material={wp}><planeGeometry args={[18, 7]} /></mesh>
      <mesh position={[-5, 3.5, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={wp}><planeGeometry args={[12, 7]} /></mesh>
      <TBox p={[0, 0.25, -3.1]} s={[18, 0.5, 0.2]} c="#5a2a14" />
      <TBox p={[0, 6.6, -3.1]} s={[18, 0.35, 0.3]} c="#d9a22e" />
      <Frame p={[0, 2.7, -3.0]} art={art} w={1.7} h={2.0} />
      <Frame p={[-3.0, 2.9, -3.0]} art={art2} w={1.4} h={1.04} />
      <Frame p={[3.1, 2.9, -3.0]} art={art2} w={1.2} h={0.9} />
      <Model id="Chandelier_01" p={[0, 4.3, 0.3]} fit={1.6} />
      <Model id="ArmChair_01" p={[1.9, 0, -1.6]} r={[0, -0.4, 0]} fit={1.2} />
      <Model id="GothicCabinet_01" p={[-3.6, 0, -2.6]} fit={2.2} />
      <Model id="brass_candleholders" p={[-3.6, 2.2, -2.6]} fit={0.5} />
      <Model id="ceramic_vase_01" p={[3.6, 0, -2.5]} fit={1.0} />
      <Model id="WoodenTable_01" p={[-1.4, 0, -0.9]} r={[0, 0.3, 0]} fit={1.2} />
      <Model id="brass_candleholders" p={[-1.4, 0.68, -0.9]} fit={0.35} />
    </>
  );
};

/** red alarm room for "Death." */
const RedRoom: React.FC = () => {
  const { t } = useShot();
  const bars = [-2.6, -2.0, -1.4, -0.8, 0.8, 1.4, 2.0, 2.6];
  return (
    <>
      <ambientLight intensity={1.6} color="#ff8a8a" />
      <directionalLight position={[0, 6, 6]} intensity={2.4} color="#ff5050" />
      <mesh position={[0, 2, -2]} material={toonMat("#ffffff", brickTex("#8f1b1b", "#c45a4a", [3, 2]))}><planeGeometry args={[10, 8]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={toonMat("#5a1414")}><planeGeometry args={[10, 10]} /></mesh>
      {bars.map((x) => <TCyl key={x} p={[x * (1 + Math.max(0, 1 - t * 9) * 1.5), 2, 1.6]} rt={0.06} h={5} c="#2a2a30" />)}
      <TBox p={[0, 0.3, 1.6]} s={[5, 0.12, 0.12]} c="#2a2a30" /><TBox p={[0, 3.4, 1.6]} s={[5, 0.12, 0.12]} c="#2a2a30" />
    </>
  );
};

// ---------------------------------------------------------------- story
const D = 30;
const paintArt = (p: number, sign = "") => masterpiece("emmaus", p, sign);

const forger: Story = {
  id: "forger",
  shots: [
    { // 1 weird action, frame 1: a prisoner painting a masterpiece under guard. Crane down from the window light.
      cue: "In", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [2.4, 3.6, 6.4], path: [[1.7, 2.6, 5.4], [1.1, 2.05, 4.6]], look: [0.3, 1.6, -0.8], lookPath: [[0.45, 1.45, -0.6], [0.55, 1.35, -0.5]], fov: 52, fovTo: 48 }}>
          <Studio art={paintArt(0.55)} />
          <Char3 {...HAN} p={HP} ry={-0.85} face="focus" stroke="l" lean={0.08} pose={{ la: 1.5, laz: 0.05, le: 0.5, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />}
            keys={[{ f: 52, head: 0.9, face: "worried" }, { f: 70, head: 0, face: "focus" }]} />
          <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="smug" pose={{ la: 0.5, ra: 0.3 }} hold={<Rifle />}
            keys={[{ f: 30, face: "laugh", talk: true, pose: { la: 1.0, le: 1.6 } }, { f: 62, face: "smug", talk: false, pose: { la: 0.5, le: 0.35 } }]} />
          <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="worried" pose={{ ra: 0.2, la: 0.2 }} keys={[{ f: 20, head: 0.6 }, { f: 55, head: -0.4 }]} />
          <Char3 {...EXPERT} p={[-0.55, 0, 1.45]} ry={0.35} face="focus" pose={{ ra: 1.4, raz: 0.1, re: 0.7 }} hold={<Magnifier />} sweat
            keys={[{ f: 0, lean: 0.05 }, { f: 40, lean: 0.3, head: -0.3, blend: 20 }]} />
        </ShotScene>
      ),
    },
    { // 2 close: sweat, eyes dart, brush keeps going
      cue: "Literally.", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [-0.95, 2.15, 2.1], to: [-0.75, 2.1, 1.8], look: [1.1, 1.85, -0.2], fov: 44 }}>
          <Studio art={paintArt(0.7)} />
          <Char3 {...HAN} p={HP} ry={-0.85} face="worried" sweat stroke="l" pose={{ la: 1.5, laz: 0.05, le: 0.5, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />}
            keys={[{ f: 10, head: 0.45, blend: 3 }, { f: 18, head: -0.2, blend: 3 }]} />
          <Char3 {...GUARD_BIG} p={[2.7, 0, -1.4]} ry={-0.9} face="smug" hold={<Rifle />} pose={{ ra: 0.4, la: 0.6 }} />
        </ShotScene>
      ),
    },
    { // 3 the rival enjoying the "treasure": admires it, then turns and toasts
      cue: "The Dutch", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [-2.9, 1.7, 5.4], path: [[-1.8, 1.85, 4.6], [-0.9, 1.95, 4.1]], look: [0.2, 2.2, -2.0], lookPath: [[0.4, 2.0, -1.4], [0.6, 1.9, -1.0]], fov: 48, fovTo: 44 }}>
          <Hall />
          <Char3 {...OFFICER} p={[0.75, 0, -1.0]} ry={2.9} face="happy" pose={{ ra: 1.0, raz: 0.3, re: 1.2, la: 0.3 }} hold={<Glass />}
            keys={[{ f: 34, ry: -0.35, face: "laugh", talk: true, hop: 0.12, blend: 9 }, { f: 52, pose: { ra: 2.3, re: 0.3 } }, { f: 72, pose: { ra: 1.6, re: 1.4 }, talk: false, face: "smug" }]} />
          <Char3 {...EXPERT} body="#1d1d22" body2="#c4161c" p={[-1.7, 0, -1.4]} ry={0.5} face="happy" pose={{ ra: 1.3, raz: -0.4, re: 0.9, la: 1.3, laz: -0.4, le: 0.9 }} seed={9}
            keys={[0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80].map((f, i) => ({ f, blend: 3, pose: { raz: i % 2 ? -0.15 : -0.45, laz: i % 2 ? -0.15 : -0.45 } }))} />
        </ShotScene>
      ),
    },
    { // 4 newspaper slam
      cue: "The punishment?", flash: true, render: (dur) => {
        const np = newspaper("HET PAROOL", "VERRAAD!", "Painter sold a Vermeer|to Hermann Göring");
        return <ShotScene dur={dur} cam={{ from: [0, 0, 4.4], to: [0, 0, 3.7], look: [0, 0, 0], fov: 44, shake: 0.06 }}>
          <ambientLight intensity={2.2} />
          <mesh position={[0, 0, -2]}><planeGeometry args={[14, 14]} /><meshBasicMaterial map={rays("#1d2b55", "#2f4a8f")} /></mesh>
          <NewsSpin tex={np} dur={dur} />
        </ShotScene>;
      },
    },
    { // 5 death: bars slam shut, he jumps
      cue: "Death.", flash: true, grade: "saturate(1.3)", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 2.0, 4.6], to: [0, 2.05, 4.0], look: [0, 1.75, 0], fov: 40, shake: 0.05, ease: "out" }}>
          <RedRoom />
          <Char3 {...HAN} p={[0, 0, 0]} face="shock" red pose={{ ra: 0.3, la: 0.3 }} keys={[{ f: 2, hop: 0.35, pose: { ra: 2.7, raz: 0.5, la: 2.7, laz: 0.5, re: 0.1, le: 0.1 }, blend: 4 }]} />
        </ShotScene>
      ),
    },
    { // 6 he turns from the canvas to us with a sly look
      cue: "His only", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [1.8, 2.25, 3.0], to: [1.45, 2.2, 2.4], look: [0.85, 1.9, 0.2], fov: 40 }}>
          <Studio art={paintArt(1)} />
          <Char3 {...HAN} p={HP} ry={-0.85} face="focus" pose={{ la: 1.5, laz: 0.05, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />}
            keys={[{ f: 6, ry: 0.35, blend: 10 }, { f: 14, face: "sly", pose: { la: 1.1, le: 1.6 } }, { f: 30, lean: 0.12, blend: 12 }]} />
        </ShotScene>
      ),
    },
    { // 7 the signature: "J. Vermeer" - everybody's jaw drops
      cue: "Prove", capTop: true, render: (dur) => <SignShot dur={dur} />,
    },
  ],
};
const HP: V3 = [0.95, 0, 0.25];
const rays = (a: string, b: string) => paint("rays" + a + b, 1024, 1024, (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
  for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, w, (i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2); g.fill(); }
});

const NewsSpin: React.FC<{ tex: THREE.Texture; dur: number }> = ({ tex }) => {
  const { f } = useShot(); const k = ease(Math.min(1, f / 10));
  return <mesh rotation={[0, 0, (1 - k) * 6.5 - 0.06]} scale={0.25 + k * 0.75}><planeGeometry args={[1.8, 2.4]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
};

const SignShot: React.FC<{ dur: number }> = ({ dur }) => {
  const split = Math.round(dur * 0.42);
  return (
    <SplitShot dur={dur} split={split}
      a={(d) => (
        <ShotScene dur={d} cam={{ from: [1.05, 1.3, 0.75], to: [0.9, 1.22, 0.45], look: [0.22, 1.05, -0.6], fov: 42 }}>
          <SigningStudio />
          <SignBrush />
        </ShotScene>
      )}
      b={(d) => (
        <ShotScene dur={d} cam={{ from: [1.25, 1.95, 4.5], to: [1.45, 2.1, 5.3], look: [0.55, 1.4, -0.5], fov: 50, ease: "out" }}>
          <Studio art={masterpiece("emmaus", 1, "J. Vermeer")} />
          <Char3 {...HAN} p={HP} ry={0.2} face="smug" pose={{ la: 0.5, ra: 0.3 }} holdL={<Brush />} keys={[{ f: 6, pose: { la: 2.2, le: 0.2, laz: 0.4 }, blend: 8 }]} />
          <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="neutral" pose={{ la: 0.5, ra: 0.3 }} keys={[{ f: 5, face: "shock", hop: 0.3, pose: { la: 2.4, ra: 2.4, laz: 0.4, raz: 0.4 } }]} />
          <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="neutral" pose={{ ra: 0.2, la: 0.2 }} keys={[{ f: 8, face: "shock", hop: 0.3, pose: { ra: 2.5, la: 2.5 } }]} />
          <Char3 {...EXPERT} p={[-0.55, 0, 1.45]} ry={0.35} face="focus" pose={{ ra: 1.4, re: 0.7 }} hold={<Magnifier />} sweat keys={[{ f: 3, face: "shock", hop: 0.25, lean: -0.15, pose: { ra: 2.2, la: 1.6, le: 1.2 } }]} />
        </ShotScene>
      )} />
  );
};
/** brush tip travelling along the signature in the canvas' lower-right corner */
const SignBrush: React.FC = () => {
  const { p, t } = useShot(); const k = ease(Math.min(1, p * 1.4));
  // canvas local -> world: easel at (-0.1,0,-0.5) ry 0.55, canvas centre y 1.63, front z 0.16
  const lx = 0.12 + k * 0.42, ly = -0.62 + Math.sin(t * 30) * 0.015;
  const c = Math.cos(0.55), sn = Math.sin(0.55);
  const pos: V3 = [-0.1 + lx * c + 0.2 * sn, 1.63 + ly + 0.05, -0.5 - lx * sn + 0.2 * c];
  return <group position={pos} rotation={[0, 0.55, 0]}><group rotation={[-0.4, 0, 0.5]}><TCyl p={[0, 0.25, 0]} rt={0.012} h={0.5} c="#c08a3e" line={0.006} /><TBall p={[0, 0.0, 0]} r={0.025} c="#e6c98c" s={[1, 1.8, 1]} line={0.006} /></group></group>;
};
const SigningStudio: React.FC = () => {
  const { p } = useShot(); return <Studio art={masterpiece("emmaus", 1, "J. Ver" + "meer".slice(0, Math.floor(ease(p * 1.4) * 4)))} />;
};
import { Sequence } from "remotion";
const SplitShot: React.FC<{ dur: number; split: number; a: (d: number) => React.ReactNode; b: (d: number) => React.ReactNode }> = ({ dur, split, a, b }) => (
  <>
    <Sequence from={0} durationInFrames={split} layout="none">{a(split)}</Sequence>
    <Sequence from={split} durationInFrames={dur - split} layout="none">{b(dur - split)}</Sequence>
  </>
);

export default forger;
void D; void lerp;
