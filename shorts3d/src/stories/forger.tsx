// Teaser: Han van Meegeren - painting a "Vermeer" in custody to escape a treason charge (1945).
import React from "react";
import * as THREE from "three";
import { ShotScene, V3, useShot, ease, lerp } from "../kit";
import { Story } from "../Short";
import { Env, Model, pbr } from "../assets";
import { Canal } from "../sets/amsterdam";
import {
  Char3, CharSpec, CloudSky, Easel, Frame, Stick, TBall, TBox, TCyl, ToonLights, brickTex, marbleTex, masterpiece, newspaper,
  paint, plankTex, plasterTex, wallpaperTex, toonMat,
} from "../toon";

const SPLIT = 64; // frame where the signature macro cuts to the reaction
// ---------------------------------------------------------------- cast (distinct silhouettes, costume = role)
const HAN: Omit<CharSpec, "p"> = { body: "#ece4cf", body2: "#5a3b22", hat: "beret", hatC: "#9b1f2e", stache: "#2a1a10", seed: 1, splats: true, collar: "#ffffff", buttons: "#5a3b22" };
const GUARD_BIG: Omit<CharSpec, "p"> = { body: "#2b3f7a", hat: "police", hatC: "#1b2550", fat: 1.55, seed: 2, buttons: "#f3c43a", badge: true, collar: "#2b3f7a" };
const GUARD_THIN: Omit<CharSpec, "p"> = { body: "#2b3f7a", hat: "police", hatC: "#1b2550", fat: 0.8, tall: 1.3, seed: 3, buttons: "#f3c43a", badge: true };
const EXPERT: Omit<CharSpec, "p"> = { body: "#6b4a2e", body2: "#3c2a1a", hat: "bowler", hatC: "#2a1e16", glasses: true, seed: 4, tie: "#2a4fa8", collar: "#f4f1e8", buttons: "#3c2a1a" };
const OFFICER: Omit<CharSpec, "p"> = { body: "#eef0f2", body2: "#c9a227", hat: "officer", hatC: "#e9ecef", fat: 1.75, seed: 5, medals: true, epaulettes: "#d9a22e", sash: "#b3141c", buttons: "#d9a22e" };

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
const Studio: React.FC<{ art: THREE.Texture; night?: boolean; children?: React.ReactNode }> = ({ art, night, children }) => {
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
      <directionalLight position={[-6.5, 9, -14]} target-position={[0, 0, 1]} intensity={night ? 1.4 : 4.2} color={night ? "#9fb8ff" : "#ffe3b0"} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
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
      {children}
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

/** interrogation room: teal walls vs warm hanging lamp (complementary), files, clock, ashtray with smoke */
const Interrogation: React.FC = () => {
  const { t } = useShot();
  const folder = paint("folder-vm", 512, 360, (g, w, h) => { g.fillStyle = "#d9b77a"; g.fillRect(0, 0, w, h); g.fillStyle = "#c4161c"; g.font = "900 54px sans-serif"; g.fillText("GEHEIM", 30, 80); g.fillStyle = "#15131a"; g.font = "bold 40px monospace"; g.fillText("H. VAN MEEGEREN", 30, 170); g.fillText("DOSSIER 1945-07", 30, 230); g.strokeStyle = "#c4161c"; g.lineWidth = 8; g.strokeRect(300, 260, 190, 80); g.font = "900 44px sans-serif"; g.fillStyle = "#c4161c"; g.fillText("VERRAAD", 304, 316); });
  const sign = paint("politie", 512, 128, (g, w, h) => { g.fillStyle = "#14306b"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "900 72px sans-serif"; g.textAlign = "center"; g.fillText("POLITIE", w / 2, 92); });
  const clock = paint("clock", 256, 256, (g, w, h) => { g.fillStyle = "#f6f1e3"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = "#15131a"; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = "#15131a"; g.fillRect(128 + Math.cos(a) * 95 - 4, 128 + Math.sin(a) * 95 - 4, 8, 8); } });
  const wall = pbr("clay_plaster", [3, 1.5], "#d4f4ee");
  return (
    <>
      <Env id="brown_photostudio_02" intensity={0.45} />
      <hemisphereLight args={["#e6f6ff", "#7a6a5a", 1.3]} />
      <spotLight position={[0, 4.2, 0]} target-position={[0, 0, 0]} angle={0.75} penumbra={0.6} intensity={45} color="#ffe0b0" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
      <directionalLight position={[-4, 5, 6]} intensity={0.9} color="#bfe0ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pbr("brown_planks_05", [4, 4], "#c9a27a")}><planeGeometry args={[14, 14]} /></mesh>
      <mesh position={[0, 3, -3]} receiveShadow material={wall}><planeGeometry args={[14, 6]} /></mesh>
      <mesh position={[-4, 3, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={wall}><planeGeometry args={[10, 6]} /></mesh>
      <mesh position={[4, 3, 1]} rotation={[0, -Math.PI / 2, 0]} receiveShadow material={wall}><planeGeometry args={[10, 6]} /></mesh>
      <mesh position={[0, 3, 4.5]} rotation={[0, Math.PI, 0]} receiveShadow material={wall}><planeGeometry args={[14, 6]} /></mesh>
      <TBox p={[0, 0.5, -2.95]} s={[14, 1.0, 0.06]} c="#4f7f7a" line={0} />
      <pointLight position={[0, 2.6, 3.0]} intensity={6} color="#ffe2b0" distance={7} />
      <mesh position={[-1.6, 3.6, -2.94]}><planeGeometry args={[2.0, 0.5]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      <group position={[1.8, 3.4, -2.93]}><mesh><circleGeometry args={[0.38, 32]} /><meshStandardMaterial map={clock} /></mesh>
        <mesh position={[0, 0, 0.01]} rotation={[0, 0, -t * 2]}><planeGeometry args={[0.03, 0.5]} /><meshBasicMaterial color="#c4161c" /></mesh>
        <mesh position={[0, 0.08, 0.02]} rotation={[0, 0, 0.6]}><planeGeometry args={[0.05, 0.28]} /><meshBasicMaterial color="#15131a" /></mesh></group>
      <group position={[3.0, 2.6, -2.92]}><mesh><planeGeometry args={[1.0, 1.0]} /><meshBasicMaterial color="#7cc4ff" toneMapped={false} /></mesh>
        {[-0.3, 0, 0.3].map((x) => <TCyl key={x} p={[x, 0, 0.04]} rt={0.03} h={1.0} c="#3a3f47" line={0.01} />)}</group>
      <Model id="metal_office_desk" p={[0, 0, 0]} fit={1.9} />
      <Model id="WoodenChair_01" p={[0, 0, 1.15]} r={[0, Math.PI, 0]} fit={1.15} />
      <Model id="WoodenChair_01" p={[0, 0, -1.15]} fit={1.15} />
      <Model id="hanging_industrial_lamp" p={[0, 3.3, 0]} fit={0.7} />
      <Stick a={[0, 3.9, 0]} b={[0, 6, 0]} w={0.015} />
      <mesh position={[-0.35, 0.79, 0.15]} rotation={[-Math.PI / 2, 0, 0.15]}><planeGeometry args={[0.62, 0.44]} /><meshStandardMaterial map={folder} /></mesh>
      <TCyl p={[-0.6, 0.79, -0.3]} rt={0.12} rb={0.1} h={0.05} c="#6b6f75" line={0.008} />
      <TBox p={[-0.53, 0.82, -0.3]} s={[0.16, 0.025, 0.025]} c="#f1ece0" line={0.004} />
      {[0, 1, 2, 3].map((k) => { const ph = (t * 0.5 + k * 0.25) % 1; return <mesh key={k} position={[-0.45 + Math.sin(ph * 6 + k) * 0.05, 0.85 + ph * 0.8, -0.3]} scale={0.03 + ph * 0.08}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#e8e8ee" transparent opacity={0.35 * (1 - ph)} depthWrite={false} /></mesh>; })}
    </>
  );
};
const INTERRO: Omit<CharSpec, "p"> = { body: "#5e6670", body2: "#2a2e33", hat: "bowler", hatC: "#3a3f47", stache: "#6b6b6b", fat: 1.25, tie: "#8a1c2a", collar: "#f4f1e8", buttons: "#2a2e33", seed: 6 };

// ---------------------------------------------------------------- story
const D = 30;
const paintArt = (p: number, sign = "") => masterpiece("emmaus", p, sign);

const forger: Story = {
  id: "forger",
  tail: 2.7,
  music: 0.13,
  hl: /^(masterpiece|die|Vermeer|treason|Death|painted|prove)/i,
  shots: [
    { // 1 HOOK - he must paint a masterpiece or die. Crane down from the window light.
      cue: "In", amb: ["room", 0.25], sfx: [[2, "brush", 0.5], [48, "brush", 0.45], [92, "brush", 0.5], [90, "riser", 0.3]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [2.4, 3.8, 6.6], path: [[1.7, 2.6, 5.4], [1.05, 2.0, 4.4]], look: [0.3, 1.6, -0.8], lookPath: [[0.45, 1.45, -0.6], [0.55, 1.4, -0.5]], fov: 52, fovTo: 46 }}>
          <Studio art={paintArt(0.55)} />
          <Char3 {...HAN} p={HP} ry={-0.85} face="focus" stroke="l" lean={0.08} pose={{ la: 1.5, laz: 0.05, le: 0.5, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />}
            keys={[{ f: 96, head: 0.9, face: "worried", blend: 5 }, { f: 118, head: 0, face: "focus" }]} sweat />
          <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="smug" pose={{ la: 0.5, ra: 0.3 }} hold={<Rifle />}
            keys={[{ f: 40, face: "laugh", talk: true, pose: { la: 1.0, le: 1.6 } }, { f: 80, face: "smug", talk: false, pose: { la: 0.5, le: 0.35 } }]} />
          <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="worried" pose={{ ra: 0.2, la: 0.2 }} keys={[{ f: 25, head: 0.6 }, { f: 75, head: -0.4 }]} />
          <Char3 {...EXPERT} p={[-0.55, 0, 1.45]} ry={0.35} face="focus" pose={{ ra: 1.4, raz: 0.1, re: 0.7 }} hold={<Magnifier />} sweat
            keys={[{ f: 0, lean: 0.05 }, { f: 50, lean: 0.3, head: -0.3, blend: 25 }]} />
        </ShotScene>
      ),
    },
    { // 2 DRONE over the Amsterdam canals: "The Dutch said..."
      cue: "The Dutch", amb: ["water", 0.35], sfx: [[0, "swoosh_down", 0.45], [10, "bell", 0.35]], noWhoosh: true, render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 34, 36], path: [[0, 20, 22], [0.5, 9.5, 10]], look: [0, 0, -30], lookPath: [[0, 1, -28], [1.5, 3.5, -22]], fov: 52, fovTo: 50, ease: "out", hand: 0.05 }}>
          <Canal />
        </ShotScene>
      ),
    },
    { // 3 the rival enjoying the "treasure": admires it, then turns and toasts. Laughs.
      cue: "to Hermann", sfx: [[36, "officer_laugh.mp3", 0.9], [58, "clink", 0.6]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [-2.9, 1.7, 5.4], path: [[-1.8, 1.85, 4.6], [-0.9, 1.95, 4.0]], look: [0.2, 2.2, -2.0], lookPath: [[0.4, 2.0, -1.4], [0.6, 1.9, -1.0]], fov: 48, fovTo: 42 }}>
          <Hall />
          <Char3 {...OFFICER} p={[0.75, 0, -1.0]} ry={2.9} face="happy" pose={{ ra: 1.0, raz: 0.3, re: 1.2, la: 0.3 }} hold={<Glass />}
            keys={[{ f: 22, ry: -0.35, face: "laugh", hop: 0.12, blend: 9 }, { f: 36, talk: true }, { f: 55, pose: { ra: 2.3, re: 0.3 } }, { f: 85, pose: { ra: 1.6, re: 1.4 }, talk: false, face: "smug" }]} />
          <Char3 {...EXPERT} body="#1d1d22" body2="#c4161c" tie="#c4161c" p={[-1.7, 0, -1.4]} ry={0.5} face="happy" pose={{ ra: 1.3, raz: -0.4, re: 0.9, la: 1.3, laz: -0.4, le: 0.9 }} seed={9}
            keys={Array.from({ length: 14 }).map((_, i) => ({ f: i * 7, blend: 3, pose: { raz: i % 2 ? -0.15 : -0.45, laz: i % 2 ? -0.15 : -0.45 } }))} />
        </ShotScene>
      ),
    },
    { // 4 newspaper slam: TREASON
      cue: "That's treason.", flash: true, sfx: [[-8, "paper", 0.6]], render: (dur) => {
        const np = newspaper("HET PAROOL", "VERRAAD!", "Painter sold a Vermeer|to Hermann Göring");
        return <ShotScene dur={dur} cam={{ from: [0, 0, 4.4], to: [0, 0, 3.7], look: [0, 0, 0], fov: 44, shake: 0.06 }}>
          <ambientLight intensity={2.2} />
          <mesh position={[0, 0, -2]}><planeGeometry args={[14, 14]} /><meshBasicMaterial map={rays("#1d2b55", "#2f4a8f")} /></mesh>
          <NewsSpin tex={np} dur={dur} />
        </ShotScene>;
      },
    },
    { // 5 "The punishment?" - he sweats under the lamp
      cue: "The punishment?", sfx: [[0, "riser", 0.35]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.0, 1.95, -2.9], to: [0.0, 1.9, -2.3], look: [0, 1.7, 1.15], fov: 40 }}>
          <Interrogation />
          <Char3 {...HAN} p={[0, 0.22, 1.2]} ry={Math.PI} face="worried" sweat pose={{ la: 0.9, ra: 0.9, laz: 0.0, raz: 0.0, le: 0.6, re: 0.6 }} keys={[{ f: 18, head: 0.35, blend: 3 }, { f: 28, head: -0.3, blend: 3 }]} />
        </ShotScene>
      ),
    },
    { // 6 DEATH - bars slam, he jumps
      cue: "Death.", flash: true, grade: "saturate(1.3)", noWhoosh: true, sfx: [[-5, "bars", 0.9], [17, "gong", 0.5]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 2.0, 4.6], to: [0, 2.05, 4.0], look: [0, 1.75, 0], fov: 40, shake: 0.06, ease: "out" }}>
          <RedRoom />
          <Char3 {...HAN} p={[0, 0, 0]} face="shock" red pose={{ ra: 0.3, la: 0.3 }} keys={[{ f: 2, hop: 0.35, pose: { ra: 2.7, raz: 0.5, la: 2.7, laz: 0.5, re: 0.1, le: 0.1 }, blend: 4 }]} />
        </ShotScene>
      ),
    },
    { // 7 "His defense?" - interrogator slams the desk
      cue: "His defense?", sfx: [[12, "knock", 0.9], [14, "slam", 0.5]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [2.6, 2.5, 2.4], to: [2.2, 2.3, 2.0], look: [0, 1.4, 0], fov: 46 }}>
          <Interrogation />
          <Char3 {...INTERRO} p={[0, 0, -1.45]} ry={0} face="angry" pose={{ la: 0.6, ra: 0.6 }}
            keys={[{ f: 10, lean: 0.45, pose: { la: 1.25, ra: 1.25, le: 0.2, re: 0.2, laz: 0.3, raz: 0.3 }, blend: 3 }, { f: 12, hop: 0.04 }, { f: 16, talk: true }, { f: 40, talk: false }]} />
          <Char3 {...HAN} p={[0, 0.22, 1.2]} ry={Math.PI} face="worried" pose={{ la: 0.9, ra: 0.9, laz: 0.0, raz: 0.0, le: 0.6, re: 0.6 }} keys={[{ f: 12, hop: 0.1, face: "shock" }, { f: 30, face: "sly", head: -0.3 }]} />
        </ShotScene>
      ),
    },
    { // 8 his answer: leans in, smug - "I didn't sell him a Vermeer."
      cue: "I didn't", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.35, 2.0, -2.4], to: [0.25, 1.95, -1.9], look: [0, 1.85, 1.0], fov: 40 }}>
          <Interrogation />
          <Char3 {...HAN} p={[0, 0.22, 1.2]} ry={Math.PI} face="sly" talk pose={{ la: 0.9, ra: 1.3, laz: 0.0, raz: 0.0, le: 0.6, re: 1.4 }} keys={[{ f: 4, lean: 0.25, blend: 12 }, { f: 20, pose: { ra: 1.9, re: 1.1, raz: 0.3 } }]} />
        </ShotScene>
      ),
    },
    { // 9 "I painted it." - the interrogator's cigarette drops: "You... what?"
      cue: "I painted", sfx: [[6, "pop", 0.5], [7, "boing", 0.35], [24, "interrogator.mp3", 1.0]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.1, 2.15, 1.4], to: [0.05, 2.1, 0.9], look: [0, 2.0, -1.45], fov: 42 }}>
          <Interrogation />
          <Char3 {...INTERRO} p={[0, 0, -1.45]} ry={0} face="angry" lean={0.2} pose={{ la: 1.2, ra: 1.2, laz: 0.3, raz: 0.3 }}
            keys={[{ f: 6, face: "shock", hop: 0.15, lean: -0.1, pose: { la: 2.5, ra: 2.5, laz: 0.4, raz: 0.4 } }, { f: 24, talk: true }, { f: 58, talk: false }]} />
          <Cigarette />
        </ShotScene>
      ),
    },
    { // 10 the proof: he signs "J. Vermeer" - everybody's jaw drops - "WHAT?!"
      cue: "And there", capTop: true, sfx: [[3, "scribble", 0.5], [16, "scribble", 0.45], [SPLIT, "boom", 0.6], [SPLIT + 4, "boing", 0.35], [SPLIT + 10, "guards_what.mp3", 1.0]], render: (dur) => <SignShot dur={dur} />,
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

const Cigarette: React.FC = () => {
  const { f } = useShot(); const k = Math.max(0, f - 6) / 12; const y = 1.95 - Math.min(1, k) ** 2 * 1.1;
  return <group position={[0.18, y, -1.0]} rotation={[0, 0, k * 3]}><TBox p={[0, 0, 0]} s={[0.16, 0.025, 0.025]} c="#f1ece0" line={0.004} /><TBall p={[0.085, 0, 0]} r={0.014} c="#ff6a2a" emissive="#ff4a00" ei={2} line={0} /></group>;
};
const SignShot: React.FC<{ dur: number }> = ({ dur }) => {
  const split = SPLIT;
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
    {dur - split > 0 && <Sequence from={split} durationInFrames={dur - split} layout="none">{b(dur - split)}</Sequence>}
  </>
);

export default forger;
export { HAN, GUARD_BIG, GUARD_THIN, EXPERT, OFFICER, INTERRO, Brush, Palette, Glass, Magnifier, Rifle, Studio, Hall, RedRoom, Interrogation, paintArt, HP, rays, NewsSpin, Cigarette, SignBrush, SplitShot };
void D; void lerp;
