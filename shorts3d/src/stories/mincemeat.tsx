// Operation Mincemeat (1943): a dead man in a British uniform fools Hitler.
import React from "react";
import * as THREE from "three";
import { ShotScene, V3, useShot, ease } from "../kit";
import { Story } from "../Short";
import { Env, Model, pbr } from "../assets";
import { Char3, CharSpec, CloudSky, Stick, TBall, TBox, TCyl, ToonLights, paint, wallpaperTex } from "../toon";
import { rays, NewsSpin, SplitShot } from "./forger";

// ---------------------------------------------------------------- cast
const BRIT: Omit<CharSpec, "p"> = { body: "#8a7a4a", body2: "#5a4a2a", hat: "officer", hatC: "#6b5a32", stache: "#5a3a1e", collar: "#f4f1e8", tie: "#5a4a2a", buttons: "#c9a227", seed: 51 };
const BRIT2: Omit<CharSpec, "p"> = { body: "#7f7448", body2: "#5a4a2a", hat: "none", hair: "#c98a3a", glasses: true, collar: "#f4f1e8", tie: "#2a3f6a", buttons: "#c9a227", tall: 1.15, fat: 0.85, seed: 52 };
const GENERAL: Omit<CharSpec, "p"> = { body: "#7a6a3a", body2: "#4a3a1a", hat: "officer", hatC: "#5a4a2a", stache: "#f4f4f0", fat: 1.65, medals: true, epaulettes: "#d9a22e", collar: "#f4f1e8", tie: "#5a4a2a", buttons: "#d9a22e", seed: 53 };
const MARTIN: Omit<CharSpec, "p"> = { body: "#6b5a32", body2: "#4a3a1a", hat: "none", hair: "#3a2a1e", collar: "#f4f1e8", tie: "#3a2a1a", buttons: "#c9a227", seed: 54 };
const HITLER: Omit<CharSpec, "p"> = { body: "#7a7260", body2: "#3a3a30", hat: "none", hair: "#2a1a10", stache: "sq#15131a", fat: 0.95, collar: "#f4f1e8", tie: "#3a3a30", buttons: "#c9a227", seed: 55 };
const SPY: Omit<CharSpec, "p"> = { body: "#5e6670", body2: "#2a2e33", hat: "officer", hatC: "#4a525c", glasses: true, collar: "#f4f1e8", tie: "#15131a", buttons: "#c9c9c9", seed: 56 };
const SPY2: Omit<CharSpec, "p"> = { body: "#4f5762", body2: "#2a2e33", hat: "officer", hatC: "#3a424c", stache: "#3a2a1e", fat: 1.3, collar: "#f4f1e8", tie: "#15131a", buttons: "#c9c9c9", seed: 57 };
const SOLDIER: Omit<CharSpec, "p"> = { body: "#5a6a5a", hat: "helmet", hatC: "#4a5a4a", buttons: "#2a2e2a", seed: 58 };
const TOMMY: Omit<CharSpec, "p"> = { body: "#7a6a3a", hat: "helmet", hatC: "#5a5a3a", buttons: "#3a3a2a", seed: 59 };
const FISHER: Omit<CharSpec, "p"> = { body: "#2a4fa8", hat: "beret", hatC: "#1d1d22", stache: "#2a1a10", seed: 60 };

// ---------------------------------------------------------------- textures
const mapTex = (hl: "none" | "sicily" | "greece") => paint("map-" + hl, 1024, 720, (g, w, h) => {
  g.fillStyle = "#7fb7d9"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(255,255,255,0.15)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, i * 20); g.lineTo(w, i * 20 + 8); g.stroke(); }
  const land = (pts: number[][], c = "#e7d7a8") => { g.fillStyle = c; g.strokeStyle = "#5a4a2a"; g.lineWidth = 4; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.closePath(); g.fill(); g.stroke(); };
  land([[0, 0], [1, 0], [1, 0.35], [0.85, 0.42], [0.72, 0.38], [0.6, 0.3], [0.5, 0.33], [0.42, 0.25], [0.3, 0.3], [0.18, 0.28], [0.05, 0.45], [0, 0.5]]); // Europe
  land([[0.0, 0.85], [0.3, 0.78], [0.5, 0.82], [0.75, 0.8], [1, 0.86], [1, 1], [0, 1]], "#e9c98a"); // Africa
  land([[0.42, 0.25], [0.47, 0.3], [0.52, 0.42], [0.56, 0.5], [0.53, 0.53], [0.49, 0.45], [0.45, 0.36]]); // Italy
  land([[0.47, 0.58], [0.55, 0.56], [0.53, 0.62], [0.46, 0.62]], hl === "sicily" ? "#ff5a3a" : "#e7d7a8"); // Sicily
  land([[0.66, 0.38], [0.74, 0.4], [0.76, 0.5], [0.72, 0.6], [0.67, 0.55], [0.65, 0.45]], hl === "greece" ? "#ff5a3a" : "#e7d7a8"); // Greece
  land([[0.37, 0.4], [0.4, 0.4], [0.4, 0.5], [0.37, 0.5]]); // Sardinia
  g.fillStyle = "#15131a"; g.font = "900 34px sans-serif"; g.fillText("SICILY", 0.44 * w, 0.68 * h); g.fillText("GREECE", 0.66 * w, 0.66 * h);
  g.font = "bold 26px sans-serif"; g.fillText("ITALY", 0.43 * w, 0.24 * h); g.fillText("SPAIN", 0.08 * w, 0.4 * h);
});
const card = (key: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w = 768, h = 1024) => paint("card-" + key, w, h, draw);
const paper = (g: CanvasRenderingContext2D, w: number, h: number, c = "#f4ecd8") => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); };
const lines = (g: CanvasRenderingContext2D, x: number, y: number, n: number, w: number) => { g.fillStyle = "rgba(30,30,40,0.55)"; for (let i = 0; i < n; i++) g.fillRect(x, y + i * 34, w * (0.6 + ((i * 37) % 40) / 100), 10); };
const ID = card("id", (g, w, h) => { paper(g, w, h, "#e9e2c8"); g.fillStyle = "#3a5a8a"; g.fillRect(14, 14, w - 28, 150); g.fillStyle = "#fff"; g.font = "900 54px sans-serif"; g.textAlign = "center"; g.fillText("NAVAL IDENTITY CARD", w / 2, 110);
  g.fillStyle = "#cfc6aa"; g.fillRect(60, 220, 260, 330); g.fillStyle = "#6b5a32"; g.beginPath(); g.arc(190, 340, 80, 0, 7); g.fill(); g.fillRect(110, 420, 160, 130);
  g.fillStyle = "#15131a"; g.textAlign = "left"; g.font = "bold 40px serif"; g.fillText("Name:", 360, 270); g.font = "900 52px serif"; g.fillText("MAJOR", 360, 340); g.fillText("WILLIAM", 360, 400); g.fillText("MARTIN", 360, 460);
  g.font = "bold 36px serif"; g.fillText("Royal Marines", 360, 530); lines(g, 60, 640, 8, 600); g.fillStyle = "#c4161c"; g.font = "italic 900 56px serif"; g.fillText("W. Martin", 380, 960); }, 768, 1024);
const PHOTO = card("photo", (g, w, h) => { g.fillStyle = "#f6f1e3"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a3a3a"; g.fillRect(60, 60, w - 120, h - 260); const gr = g.createLinearGradient(0, 60, 0, h - 200); gr.addColorStop(0, "#8a8a8a"); gr.addColorStop(1, "#4a4a4a"); g.fillStyle = gr; g.fillRect(60, 60, w - 120, h - 260);
  g.fillStyle = "#e8e0d0"; g.beginPath(); g.ellipse(w / 2, 380, 120, 150, 0, 0, 7); g.fill(); g.fillStyle = "#2a2a2a"; g.beginPath(); g.ellipse(w / 2, 300, 150, 120, 0, Math.PI, 0); g.fill(); g.fillStyle = "#c9c9c9"; g.fillRect(w / 2 - 180, 560, 360, 260);
  g.fillStyle = "#15131a"; g.font = "italic 900 64px serif"; g.textAlign = "center"; g.fillText("All my love, Pam", w / 2, h - 90); });
const LETTER = card("letter", (g, w, h) => { paper(g, w, h, "#fbf3e4"); g.fillStyle = "#c4161c"; g.font = "900 120px serif"; g.textAlign = "center"; g.fillText("♥", w / 2, 170); g.fillStyle = "#2a2a6a"; g.font = "italic 48px serif"; g.textAlign = "left";
  ["My darling Bill,", "I miss you more", "every single day...", "", "Come home soon.", "", "Yours forever,", "Pam xxx"].forEach((l, i) => g.fillText(l, 80, 280 + i * 78)); });
const TICKET = card("ticket", (g, w, h) => { g.fillStyle = "#f2c230"; g.fillRect(0, 0, w, h); g.fillStyle = "#c4161c"; g.fillRect(0, 0, w, 90); g.fillStyle = "#fff"; g.font = "900 56px sans-serif"; g.textAlign = "center"; g.fillText("PRINCE OF WALES", w / 2, 66);
  g.fillStyle = "#15131a"; g.font = "900 110px serif"; g.fillText("THEATRE", w / 2, 220); g.font = "bold 54px sans-serif"; g.fillText("ADMIT ONE", w / 2, 300); g.fillText("22 APRIL 1943", w / 2, 370); g.setLineDash([16, 12]); g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.78, 90); g.lineTo(w * 0.78, h); g.stroke(); }, 900, 420);
const BANK = card("bank", (g, w, h) => { paper(g, w, h); g.fillStyle = "#15131a"; g.font = "900 58px serif"; g.textAlign = "center"; g.fillText("LLOYDS BANK", w / 2, 110); g.textAlign = "left"; g.font = "bold 40px serif"; g.fillText("Dear Major Martin,", 70, 220);
  lines(g, 70, 270, 5, 600); g.fillStyle = "#c4161c"; g.font = "900 92px sans-serif"; g.save(); g.translate(w / 2, 640); g.rotate(-0.18); g.textAlign = "center"; g.fillText("OVERDRAWN", 0, 0); g.font = "900 60px sans-serif"; g.fillText("£79 19s 2d", 0, 90); g.restore(); lines(g, 70, 820, 4, 600); });
const SECRET = card("secret", (g, w, h) => { paper(g, w, h, "#efe6cc"); g.fillStyle = "#c4161c"; g.font = "900 84px sans-serif"; g.textAlign = "center"; g.fillText("TOP SECRET", w / 2, 130); g.fillStyle = "#15131a"; g.font = "bold 40px serif"; g.textAlign = "left";
  g.fillText("Target of the invasion:", 70, 280); g.font = "900 130px serif"; g.textAlign = "center"; g.fillText("GREECE", w / 2, 450); g.strokeStyle = "#c4161c"; g.lineWidth = 10; g.beginPath(); g.ellipse(w / 2, 410, 290, 110, 0, 0, 7); g.stroke(); g.textAlign = "left"; lines(g, 70, 600, 8, 600); });
const TELEGRAM = card("telegram", (g, w, h) => { paper(g, w, h, "#f1e7c6"); g.fillStyle = "#15131a"; g.font = "900 64px monospace"; g.textAlign = "center"; g.fillText("TELEGRAM", w / 2, 120); g.fillRect(60, 150, w - 120, 8);
  g.font = "bold 40px monospace"; g.textAlign = "left"; g.fillText("TO: PRIME MINISTER", 70, 240); g.font = "900 78px monospace"; ["MINCEMEAT", "SWALLOWED", "WHOLE."].forEach((l, i) => g.fillText(l, 70, 420 + i * 110)); g.font = "bold 40px monospace"; g.fillText("-- STOP --", 70, 820); });

// ---------------------------------------------------------------- props
const Briefcase: React.FC<{ chain?: boolean }> = ({ chain = true }) => (
  <group>
    <TBox p={[0, 0, 0]} s={[0.5, 0.36, 0.12]} c="#5a2e1a" line={0.012} />
    <TBox p={[0, 0.2, 0]} s={[0.16, 0.05, 0.05]} c="#3a1e10" line={0.008} />
    <TBox p={[0.18, 0.1, 0.065]} s={[0.05, 0.04, 0.01]} c="#d9a22e" line={0.004} />
    {chain && Array.from({ length: 6 }).map((_, i) => <mesh key={i} position={[-0.25 - i * 0.05, 0.12 + i * 0.03, 0]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]}><torusGeometry args={[0.025, 0.007, 6, 12]} /><meshStandardMaterial color="#c9c9c9" metalness={0.9} roughness={0.25} /></mesh>)}
  </group>
);
const Tank: React.FC<{ p: V3; ry?: number; c?: string; turret?: number }> = ({ p, ry = 0, c = "#5f6a52", turret = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <TBox p={[0, 0.32, 0]} s={[1.3, 0.42, 2.2]} c={c} line={0.02} />
    {[-0.62, 0.62].map((x) => <TBox key={x} p={[x, 0.22, 0]} s={[0.24, 0.44, 2.4]} c="#2a2e2a" line={0.015} />)}
    <group position={[0, 0.66, -0.1]} rotation={[0, turret, 0]}><TBox p={[0, 0, 0]} s={[0.8, 0.32, 0.9]} c={c} line={0.018} /><TCyl p={[0, 0, 0.8]} rt={0.07} h={1.1} c="#3a3f35" r={[Math.PI / 2, 0, 0]} line={0.012} /></group>
  </group>
);
const Bulb: React.FC<{ p: V3; on: boolean }> = ({ p, on }) => (
  <group position={p}><TBall p={[0, 0, 0]} r={0.18} c={on ? "#fff3a0" : "#d9d9d9"} emissive={on ? "#ffd21f" : "#000"} ei={on ? 2.5 : 0} line={0.015} /><TBox p={[0, -0.2, 0]} s={[0.12, 0.1, 0.12]} c="#8a8a8a" line={0.01} />
    {on && <pointLight intensity={6} distance={3} color="#ffe07a" />}</group>
);
const Table: React.FC<{ p: V3; w?: number; d?: number; c?: string; h?: number }> = ({ p, w = 2.2, d = 1.1, c = "#c9ced4", h = 0.9 }) => (
  <group position={p}><TBox p={[0, h, 0]} s={[w, 0.08, d]} c={c} line={0.015} />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <Stick key={i} a={[a * (w / 2 - 0.08), 0, b * (d / 2 - 0.08)]} b={[a * (w / 2 - 0.08), h, b * (d / 2 - 0.08)]} w={0.04} c="#6a6f75" />)}</group>
);

// ---------------------------------------------------------------- sets
const Room: React.FC<{ wall: string; floor?: string; tex?: THREE.Texture; children?: React.ReactNode; lamp?: string }> = ({ wall, floor = "#8a6a4a", tex, children, lamp = "#fff1d6" }) => (
  <>
    <ToonLights sun={[4, 9, 7]} sunI={2.2} amb={1.1} />
    <pointLight position={[0, 3.6, 1]} intensity={10} color={lamp} distance={9} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pbr("brown_planks_05", [4, 4], floor)}><planeGeometry args={[16, 16]} /></mesh>
    <mesh position={[0, 3, -3]} receiveShadow><planeGeometry args={[16, 6]} /><meshStandardMaterial color={wall} map={tex ?? null} roughness={0.9} /></mesh>
    <mesh position={[-4.5, 3, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow><planeGeometry args={[12, 6]} /><meshStandardMaterial color={wall} map={tex ?? null} roughness={0.9} /></mesh>
    <mesh position={[4.5, 3, 1]} rotation={[0, -Math.PI / 2, 0]} receiveShadow><planeGeometry args={[12, 6]} /><meshStandardMaterial color={wall} map={tex ?? null} roughness={0.9} /></mesh>
    {children}
  </>
);
const tiles = () => paint("tiles-cold", 256, 256, (g, w, h) => { g.fillStyle = "#cfe6ea"; g.fillRect(0, 0, w, h); g.strokeStyle = "#9fbcc2"; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [8, 4]);
/** cold (but bright) morgue: the body on a steel table */
const Morgue: React.FC<{ children?: React.ReactNode; dressed?: number }> = ({ children, dressed = 1 }) => (
  <Room wall="#ffffff" tex={tiles()} floor="#a8c4c8" lamp="#e6f6ff">
    <Table p={[0, 0, 0]} w={1.2} d={2.6} c="#b9c2c9" />
    <group position={[0, 1.18, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
      <Char3 {...MARTIN} p={[0, -0.95, 0]} body={dressed > 0.5 ? MARTIN.body : "#f1ece0"} tie={dressed > 0.5 ? MARTIN.tie : undefined} buttons={dressed > 0.5 ? MARTIN.buttons : undefined} face="ko" fidget={0} pose={{ la: 0.05, ra: 0.05 }} />
    </group>
    <Model id="hanging_industrial_lamp" p={[0, 3.2, 0]} fit={0.9} />
    <TCyl p={[3.2, 0.9, -2.2]} rt={0.45} h={1.8} c="#9aa6ae" line={0.02} />
    <TBox p={[3.2, 1.2, -1.74]} s={[0.6, 0.3, 0.02]} c="#f4f1e8" line={0.006} />
    {children}
  </Room>
);
/** British war room: big wall map + plotting table */
const WarRoom: React.FC<{ hl?: "none" | "sicily" | "greece"; children?: React.ReactNode }> = ({ hl = "sicily", children }) => (
  <Room wall="#d9c9a0" tex={wallpaperTex("#d9c9a0", "#c4b07a", [6, 3])} floor="#9a7a5a">
    <mesh position={[0, 2.6, -2.95]}><planeGeometry args={[4.4, 3.1]} /><meshStandardMaterial map={mapTex(hl)} roughness={0.8} /></mesh>
    <TBox p={[0, 2.6, -2.98]} s={[4.6, 3.3, 0.04]} c="#5a3a1e" line={0.02} />
    <TBox p={[-3.6, 3.4, -2.9]} s={[1.6, 0.8, 0.05]} c="#1d3a7a" line={0.01} />
    <Model id="metal_office_desk" p={[2.6, 0, -1.6]} fit={1.8} />
    <Model id="WoodenChair_01" p={[-2.8, 0, -0.6]} fit={1.0} r={[0, 0.6, 0]} />
    {children}
  </Room>
);
/** Hitler's office: plain red/black banners (no symbols), table map */
const Bunker: React.FC<{ hl?: "none" | "sicily" | "greece"; children?: React.ReactNode }> = ({ hl = "none", children }) => (
  <Room wall="#8a8a80" tex={pbr("castle_brick_02_red", [3, 1.2], "#c9c0b0").map ?? undefined} floor="#6a5040" lamp="#ffd9a0">
    {[-2.4, 2.4].map((x) => <group key={x}><TBox p={[x, 3.0, -2.92]} s={[1.0, 3.6, 0.04]} c="#a8141c" line={0.01} /><TBox p={[x, 3.0, -2.9]} s={[0.25, 3.6, 0.04]} c="#15131a" line={0} /></group>)}
    <mesh position={[0, 2.8, -2.95]}><planeGeometry args={[2.6, 1.8]} /><meshStandardMaterial map={mapTex(hl)} roughness={0.8} /></mesh>
    <TBox p={[0, 2.8, -2.98]} s={[2.8, 2.0, 0.04]} c="#3a2a1a" line={0.015} />
    <Table p={[0, 0, -0.4]} w={2.6} d={1.4} c="#5a3a22" h={0.85} />
    <mesh position={[0, 0.9, -0.4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.3, 1.2]} /><meshStandardMaterial map={mapTex(hl)} roughness={0.8} /></mesh>
    <Model id="brass_candleholders" p={[1.1, 0.89, -0.8]} fit={0.4} />
    {children}
  </Room>
);
/** night sea, moon, a surfaced submarine */
const Sea: React.FC<{ night?: boolean; children?: React.ReactNode; beach?: boolean }> = ({ night = true, children, beach }) => {
  const { t } = useShot();
  return (
    <>
      <CloudSky night={night} top={night ? "#14245a" : "#3f8fe8"} bottom={night ? "#3a5aa8" : "#cfe8ff"} />
      <ToonLights sun={night ? [-6, 10, -8] : [6, 12, 8]} sunC={night ? "#b9d0ff" : "#fff3dc"} sunI={night ? 1.4 : 2.4} amb={night ? 0.8 : 1.2} />
      {night && <TBall p={[-9, 11, -30]} r={2.2} c="#fff6d8" emissive="#fff6d8" ei={1.5} line={0} />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -20]}><planeGeometry args={[200, 200, 1, 1]} /><meshStandardMaterial color={night ? "#1d3f7a" : "#2d8ab0"} roughness={0.25} metalness={0.2} /></mesh>
      {Array.from({ length: 40 }).map((_, i) => { const x = ((i * 37) % 40) - 20, z = -((i * 53) % 60) + 4 + Math.sin(t + i) * 0.3; return <mesh key={i} position={[x + Math.sin(t * 0.7 + i) * 0.4, 0.0, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.6, 0.08]} /><meshBasicMaterial color={night ? "#6a8ad0" : "#e6f6ff"} transparent opacity={0.7} /></mesh>; })}
      {beach && <><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 6]}><planeGeometry args={[60, 14]} /><meshStandardMaterial color="#e9d29a" roughness={1} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -0.9]}><planeGeometry args={[60, 0.5]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.8} /></mesh></>}
      {children}
    </>
  );
};
const Submarine: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh scale={[1.2, 1, 7]} castShadow><sphereGeometry args={[1, 24, 16]} /><meshToonMaterial color="#3a3f47" /></mesh>
    <TBox p={[0, 1.2, 0.5]} s={[1.0, 1.4, 2.2]} c="#2f343b" line={0.03} />
    <TCyl p={[0, 2.3, 0.3]} rt={0.06} h={1.0} c="#2a2e33" line={0.01} />
    <mesh position={[0.7, 1.4, 0.5]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.4, 0.4]} /><meshBasicMaterial map={paint("seraph", 512, 140, (g, w, h) => { g.fillStyle = "#2f343b"; g.fillRect(0, 0, w, h); g.fillStyle = "#e9ecef"; g.font = "900 96px sans-serif"; g.textAlign = "center"; g.fillText("P219", w / 2, 108); })} /></mesh>
  </group>
);
const Canister: React.FC<{ p: V3; r?: V3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}><TCyl p={[0, 0, 0]} rt={0.32} h={2.0} c="#9aa6ae" r={[0, 0, Math.PI / 2]} line={0.015} />
    <mesh position={[0, 0.33, 0]}><planeGeometry args={[1.2, 0.3]} /><meshBasicMaterial map={paint("optical", 512, 128, (g, w, h) => { g.fillStyle = "#9aa6ae"; g.fillRect(0, 0, w, h); g.fillStyle = "#15131a"; g.font = "900 64px sans-serif"; g.textAlign = "center"; g.fillText("OPTICAL — HANDLE WITH CARE", w / 2, 88); })} /></mesh></group>
);
const Greece: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <>
    <CloudSky top="#3f8fe8" bottom="#ffe9c0" />
    <ToonLights sun={[8, 14, 6]} sunI={2.8} amb={1.2} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[120, 120]} /><meshStandardMaterial color="#d9c48a" roughness={1} /></mesh>
    <group position={[0, 0, -16]}>
      <TBox p={[0, 0.4, 0]} s={[12, 0.8, 5]} c="#efe6cc" line={0.03} /><TBox p={[0, 4.9, 0]} s={[12.4, 0.8, 5.4]} c="#efe6cc" line={0.03} />
      <mesh position={[0, 5.8, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 0.18, 0.44]}><coneGeometry args={[8.8, 4, 4]} /><meshToonMaterial color="#efe6cc" /></mesh>
      {Array.from({ length: 8 }).map((_, i) => <TCyl key={i} p={[-5.2 + i * 1.48, 2.6, 2.0]} rt={0.36} h={3.6} c="#f6f0dc" line={0.02} />)}
    </group>
    {[-6, 7].map((x, i) => <group key={i} position={[x, 0, -6 - i * 3]}><TCyl p={[0, 1.6, 0]} rt={0.12} h={3.2} c="#6b4a2e" line={0.01} /><TBall p={[0, 3.6, 0]} r={1.1} c="#5a8a3a" s={[1, 1.3, 1]} line={0.02} /></group>)}
    {children}
  </>
);
const Landing: React.FC = () => {
  const { t } = useShot();
  return (
    <Sea night={false} beach>
      {Array.from({ length: 4 }).map((_, i) => <group key={i} position={[-6 + i * 4, 0, -6 + Math.min(4.5, t * 1.8) - (i % 2) * 2]}>
        <TBox p={[0, 0.45, 0]} s={[2, 0.9, 3]} c="#5f6a52" line={0.02} /><TBox p={[0, 0.7, 1.6]} s={[2, 1.3, 0.12]} r={[Math.min(1.2, Math.max(0, t - 2) * 1.5), 0, 0]} c="#4f5a44" line={0.015} /></group>)}
      {Array.from({ length: 9 }).map((_, i) => <Char3 key={i} {...TOMMY} p={[-7 + i * 1.7, 0, 0.5 + (i % 3) * 0.9 + Math.max(0, t - 1.0) * 1.1]} ry={0} walk={1} seed={70 + i} pose={{ la: 1.2, ra: 1.2 }} />)}
      <group position={[7, 0, 4]}><Stick a={[0, 0, 0]} b={[0, 3.2, 0]} w={0.05} c="#3a2a1a" /><mesh position={[0.6, 2.9, 0]}><planeGeometry args={[1.2, 0.7]} /><meshBasicMaterial map={paint("sicily-sign", 256, 150, (g, w, h) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, w, h); g.fillStyle = "#15131a"; g.font = "900 54px sans-serif"; g.textAlign = "center"; g.fillText("SICILIA", w / 2, 96); })} side={THREE.DoubleSide} /></mesh></group>
    </Sea>
  );
};

// ---------------------------------------------------------------- card shot (quick prop insert)
const CardShot: React.FC<{ dur: number; tex: THREE.Texture; aspect?: number; bg?: [string, string] }> = ({ dur, tex, aspect = 0.75, bg = ["#1d2b55", "#2f4a8f"] }) => (
  <ShotScene dur={dur} cam={{ from: [0, 0, 4.4], to: [0, 0, 3.8], look: [0, 0, 0], fov: 44, shake: 0.03 }}>
    <ambientLight intensity={2.2} />
    <mesh position={[0, 0, -2]}><planeGeometry args={[14, 14]} /><meshBasicMaterial map={rays(bg[0], bg[1])} /></mesh>
    <group scale={[aspect / 0.75, 1, 1]}><NewsSpin tex={tex} dur={dur} /></group>
  </ShotScene>
);

// ---------------------------------------------------------------- loop shot (frame 1)
const Dressing: React.FC<{ dur: number }> = ({ dur }) => (
  <ShotScene dur={dur} cam={{ from: [3.9, 3.3, 1.4], to: [3.0, 2.8, 1.1], look: [0, 1.0, -0.1], fov: 50 }}>
    <Morgue>
      <Char3 {...BRIT} p={[-1.15, 0, 0.1]} ry={1.5} face="focus" lean={0.25} stroke="r" pose={{ ra: 1.4, re: 0.6, la: 1.2, le: 0.8 }} />
      <Char3 {...BRIT2} p={[0.35, 0, -1.9]} ry={0.1} face="sly" lean={0.2} pose={{ la: 1.5, le: 0.5, ra: 1.3, re: 0.9 }} hold={<group rotation={[0, 0, 0.3]}><Briefcase chain={false} /></group>}
        keys={[{ f: 20, face: "worried" }, { f: 45, face: "sly", head: 0.4 }]} />
    </Morgue>
  </ShotScene>
);

const mincemeat: Story = {
  id: "mincemeat",
  tail: 1.6,
  music: 0.12,
  hl: /^(dead|Hitler|tanks|wrong|1943|Sicily|corpse|stupidest|Martin|fiancée|letters|tickets|bank|briefcase|Greece|submarine|Nazis|perfect|swallowed|whole|never)/i,
  shots: [
    { // 1 HOOK: dressing a dead man in uniform
      cue: "They dress", amb: ["room", 0.2], sfx: [[2, "scratch", 0.3], [30, "clink", 0.3]], render: (dur) => <Dressing dur={dur} />,
    },
    { // Hitler moves his tanks to the wrong country
      cue: "And it works", sfx: [[4, "boing", 0.3]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.2, 2.6, 2.4], to: [0.1, 2.4, 1.9], look: [0, 0.9, -0.5], fov: 46 }}>
          <Bunker hl="greece">
            <MapTanks to="greece" />
            <Char3 {...HITLER} p={[0, 0, -1.6]} face="smug" lean={0.2} pose={{ ra: 1.6, re: 0.2, la: 0.4 }} keys={[{ f: 0, pose: { ra: 1.2, raz: -0.3 } }, { f: 20, pose: { ra: 1.5, raz: 0.4 } }]} />
          </Bunker>
        </ShotScene>
      ),
    },
    { // 1943, Allies want Sicily
      cue: "It's 1943.", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 2.6, 4.2], to: [0, 2.6, 3.0], look: [0, 2.4, -3], fov: 48 }}>
          <WarRoom hl="sicily">
            <Char3 {...BRIT} p={[0.9, 0, -1.8]} ry={-0.4} face="focus" pose={{ la: 2.3, laz: -0.3, le: 0.1 }} />
          </WarRoom>
        </ShotScene>
      ),
    },
    { // everyone knows it - even Hitler
      cue: "Problem?", sfx: [[0, "pop", 0.3]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.3, 2.1, 2.6], to: [0.2, 2.05, 2.0], look: [0, 1.9, -1.6], fov: 42 }}>
          <Bunker hl="sicily">
            <Char3 {...HITLER} p={[0, 0, -1.6]} face="sly" pose={{ ra: 2.0, re: 0.4, raz: 0.2 }} keys={[{ f: 10, face: "smug", head: -0.3 }]} />
          </Bunker>
        </ShotScene>
      ),
    },
    { // two British officers + light bulb idea
      cue: "So two British", sfx: [[24, "pop", 0.5]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 2.2, 4.2], to: [0, 2.2, 3.6], look: [0, 1.9, -1], fov: 46 }}>
          <WarRoom hl="sicily">
            <Char3 {...BRIT} p={[-0.7, 0, -0.8]} ry={0.3} face="focus" pose={{ ra: 1.9, re: 1.9, raz: 0.3 }} keys={[{ f: 24, face: "sly", hop: 0.1, pose: { ra: 2.6, re: 0.2 } }]} />
            <Char3 {...BRIT2} p={[0.8, 0, -1.0]} ry={-0.3} face="worried" keys={[{ f: 26, face: "happy" }]} />
            <BulbAt p={[-0.7, 3.1, -0.8]} at={24} />
          </WarRoom>
        </ShotScene>
      ),
    },
    { // the general mocks: "A corpse? That's the stupidest plan I've ever heard!"
      cue: "A corpse?", sfx: [[2, "boing", 0.25]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.2, 2.3, 3.0], to: [0.1, 2.25, 2.5], look: [0, 1.8, -0.4], fov: 44 }}>
          <WarRoom hl="sicily">
            <Char3 {...GENERAL} p={[0, 0, -0.4]} face="laugh" talk pose={{ ra: 1.3, re: 0.3, la: 1.2, le: 1.6 }} keys={[{ f: 0, hop: 0.1 }, { f: 14, hop: 0.1 }, { f: 28, hop: 0.1 }, { f: 42, hop: 0.1 }]} />
          </WarRoom>
        </ShotScene>
      ),
    },
    { // they find a body
      cue: "They find a body.", amb: ["room", 0.2], sfx: [[0, "gong", 0.25]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 3.6, 2.6], to: [0, 3.2, 1.8], look: [0, 1.0, 0], fov: 46 }}>
          <Morgue dressed={0}>
            <Char3 {...BRIT} p={[-1.0, 0, 0.6]} ry={1.6} face="worried" pose={{ la: 0.3, ra: 0.3 }} />
            <Char3 {...BRIT2} p={[1.0, 0, 0.4]} ry={-1.6} face="shock" pose={{ la: 1.0, le: 1.6 }} />
          </Morgue>
        </ShotScene>
      ),
    },
    { cue: "Give him", sfx: [[2, "paper", 0.5]], render: (dur) => <CardShot dur={dur} tex={ID} /> },
    { // and then... they give him a life
      cue: "And then...", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [4.4, 2.9, 2.0], to: [3.8, 2.6, 1.6], look: [-0.4, 1.2, 0], fov: 48 }}>
          <Morgue>
            <Char3 {...BRIT} p={[-1.1, 0, 0.0]} ry={1.5} face="sly" lean={0.3} pose={{ ra: 1.4, re: 0.6 }} keys={[{ f: 0, pose: { ra: 1.0, re: 1.2 } }, { f: 14, pose: { ra: 1.5, re: 0.3 }, lean: 0.4 }]} hold={<group rotation={[0, 0, 0.4]}><TBox p={[0, 0, 0]} s={[0.22, 0.3, 0.01]} c="#fbf3e4" line={0.005} /></group>} />
          </Morgue>
        </ShotScene>
      ),
    },
    { cue: "A photo of", sfx: [[0, "pop", 0.45]], render: (dur) => <CardShot dur={dur} tex={PHOTO} bg={["#7a1d3a", "#a8325a"]} /> },
    { cue: "Love letters.", sfx: [[0, "pop", 0.45]], render: (dur) => <CardShot dur={dur} tex={LETTER} bg={["#a8325a", "#d9507a"]} /> },
    { cue: "Theater tickets.", sfx: [[0, "pop", 0.45]], render: (dur) => <CardShot dur={dur} tex={TICKET} aspect={1.6} bg={["#c96a00", "#f29a1a"]} /> },
    { cue: "Even an angry", sfx: [[0, "pop", 0.45], [10, "boing", 0.3]], render: (dur) => <CardShot dur={dur} tex={BANK} bg={["#5a0a0a", "#a8141c"]} /> },
    { // briefcase chained to the wrist
      cue: "And chained", sfx: [[4, "clink", 0.6], [10, "clink", 0.4]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [1.7, 2.3, 2.1], to: [1.4, 2.1, 1.7], look: [0.4, 1.1, 0.2], fov: 42 }}>
          <Morgue>
            <group position={[0.62, 1.05, 0.25]} rotation={[0, 0.2, 0]}><Briefcase /></group>
          </Morgue>
        </ShotScene>
      ),
    },
    { cue: "The invasion?", flash: true, sfx: [[-6, "paper", 0.5], [6, "boom", 0.35]], render: (dur) => <CardShot dur={dur} tex={SECRET} bg={["#1d2b55", "#c4161c"]} /> },
    { // dry ice + submarine at night
      cue: "They pack him", amb: ["water", 0.4], noWhoosh: true, sfx: [[0, "swoosh_down", 0.4]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [9, 5, 10], path: [[6, 3.4, 7], [4.2, 2.6, 5]], look: [0, 1.2, 0], fov: 46, hand: 0.04 }}>
          <Sea>
            <Submarine p={[0, 0, 0]} />
            <SubCrew />
          </Sea>
        </ShotScene>
      ),
    },
    { // let the waves do the rest -> Spanish beach
      cue: "and let the", amb: ["water", 0.5], sfx: [[10, "water", 0.35]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [3.6, 2.8, 7.5], to: [3.0, 2.4, 6.4], look: [0, 0.2, -0.6], fov: 46 }}>
          <Sea night={false} beach>
            <FloatingBody />
            <Char3 {...FISHER} p={[2.0, 0, 1.4]} ry={-2.2} face="shock" pose={{ la: 2.2, ra: 0.4 }} keys={[{ f: 18, hop: 0.2 }]} />
          </Sea>
        </ShotScene>
      ),
    },
    { // Spain lets the Nazis copy everything - camera flashes
      cue: "Spain lets", sfx: [[6, "pop", 0.4], [18, "pop", 0.4], [30, "pop", 0.4]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [2.4, 2.7, 4.6], to: [2.0, 2.6, 4.0], look: [0, 1.2, -0.5], fov: 46 }}>
          <Bunker hl="none">
            <group position={[0, 0.9, -0.2]} rotation={[-Math.PI / 2, 0, 0.2]}><mesh><planeGeometry args={[0.5, 0.66]} /><meshBasicMaterial map={SECRET} /></mesh></group>
            <Char3 {...SPY} p={[-0.8, 0, 0.6]} ry={2.6} face="focus" lean={0.3} pose={{ ra: 1.5, la: 1.5, re: 0.8, le: 0.8 }} hold={<FlashCam at={[6, 18, 30]} />} />
            <Char3 {...SPY2} p={[0.9, 0, -1.3]} ry={-0.3} face="focus" pose={{ ra: 1.6, re: 1.4 }} />
          </Bunker>
        </ShotScene>
      ),
    },
    { // they check it all: tickets, letters
      cue: "The tickets.", sfx: [[0, "pop", 0.35]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.3, 2.1, 1.6], to: [0.2, 2.05, 1.2], look: [0, 1.9, -0.6], fov: 40 }}>
          <Bunker hl="none">
            <Char3 {...SPY2} p={[0, 0, -0.6]} face="focus" glasses pose={{ ra: 1.6, re: 1.2, la: 1.5, le: 1.3 }} hold={<group position={[0, 0.1, 0.1]}><mesh><planeGeometry args={[0.4, 0.19]} /><meshBasicMaterial map={TICKET} /></mesh></group>}
              keys={[{ f: 18, face: "sly", head: 0.2 }]} />
          </Bunker>
        </ShotScene>
      ),
    },
    { // "Greece! They're going to Greece!"
      cue: "Greece! They're", sfx: [[0, "boing", 0.3]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 2.0, 2.4], to: [0, 2.0, 2.0], look: [0, 1.7, -0.6], fov: 44 }}>
          <Bunker hl="greece">
            <Char3 {...SPY} p={[0, 0, -0.6]} face="laugh" talk pose={{ ra: 2.7, raz: 0.3, la: 2.7, laz: 0.3 }} hold={<group><mesh><planeGeometry args={[0.36, 0.48]} /><meshBasicMaterial map={SECRET} side={THREE.DoubleSide} /></mesh></group>}
              keys={[{ f: 0, hop: 0.25 }, { f: 12, hop: 0.25 }, { f: 24, hop: 0.25 }]} />
          </Bunker>
        </ShotScene>
      ),
    },
    { // Hitler believes it: pushes tanks on the map
      cue: "Hitler believes", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [1.6, 2.4, 1.6], to: [1.2, 2.3, 1.2], look: [0, 1.0, -0.5], fov: 44 }}>
          <Bunker hl="greece">
            <MapTanks to="greece" />
            <Char3 {...HITLER} p={[0, 0, -1.5]} face="smug" lean={0.25} pose={{ ra: 1.4, re: 0.3, la: 0.4 }} />
          </Bunker>
        </ShotScene>
      ),
    },
    { // a whole tank division rolls to Greece
      cue: "He sends", sfx: [[0, "boom", 0.3]], render: (dur) => <TanksToGreece dur={dur} />,
    },
    { // Allies land in Sicily
      cue: "Then the Allies", amb: ["water", 0.4], sfx: [[8, "boom", 0.45], [30, "boom", 0.35]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 6, 14], to: [0, 4.2, 10], look: [0, 0.8, 0], fov: 50, ease: "out" }}><Landing /></ShotScene>
      ),
    },
    { cue: "And London", sfx: [[0, "paper", 0.5], [14, "scribble", 0.4]], render: (dur) => <CardShot dur={dur} tex={TELEGRAM} bg={["#1d3a7a", "#2f5aa8"]} /> },
    { // Hitler's tanks still in Greece, waiting -> cut back to frame 1 (loop)
      cue: "And Hitler's tanks?", sfx: [[0, "riser", 0.25]], render: (dur) => (
        <SplitShot dur={dur} split={dur - 8}
          a={(d) => (
            <ShotScene dur={d} cam={{ from: [5, 2.6, 9], to: [3, 2.0, 6.5], look: [0, 1.2, -4], fov: 48 }}>
              <Greece>
                <Tank p={[-2.6, 0, -3]} ry={0.2} /><Tank p={[1.0, 0, -5]} ry={-0.3} /><Tank p={[3.6, 0, -2.0]} ry={0.5} />
                <Char3 {...SOLDIER} p={[0.4, 0, 0.5]} ry={0.3} face="worried" pose={{ la: 2.9, ra: 2.9, laz: 0.2, raz: 0.2, le: 1.6, re: 1.6 }} keys={[{ f: Math.round(d * 0.5), head: 0.6 }]} />
                <Char3 {...SOLDIER} p={[-1.4, 0, 0.9]} ry={0.6} face="neutral" fidget={0.3} pose={{ la: 0.2, ra: 0.2 }} keys={[{ f: 0, head: -0.6 }, { f: Math.round(d * 0.6), head: 0.6, blend: 20 }]} />
                <Char3 {...SOLDIER} p={[2.2, 0, 1.4]} ry={-0.4} face="worried" pose={{ ra: 2.2, re: 1.8 }} />
              </Greece>
            </ShotScene>
          )}
          b={(d) => <Dressing dur={d} />} />
      ),
    },
  ],
};

// ---------------------------------------------------------------- animated bits
const MapTanks: React.FC<{ to: "greece" | "sicily" }> = ({ to }) => {
  const { p } = useShot(); const k = ease(Math.min(1, p * 1.4));
  const a: V3 = [-0.75, 0.93, -0.75], b: V3 = to === "greece" ? [0.45, 0.93, -0.35] : [0.05, 0.93, -0.25];
  return <>{[0, 1, 2].map((i) => <group key={i} position={[a[0] + (b[0] - a[0]) * k + i * 0.09, a[1], a[2] + (b[2] - a[2]) * k + (i % 2) * 0.08]} scale={0.07}><Tank p={[0, 0, 0]} ry={1.2} c="#3a3f35" /></group>)}</>;
};
const BulbAt: React.FC<{ p: V3; at: number }> = ({ p, at }) => { const { f } = useShot(); return f >= at ? <group scale={Math.min(1, (f - at) / 5)}><Bulb p={p} on /></group> : null; };
const FlashCam: React.FC<{ at: number[] }> = ({ at }) => {
  const { f } = useShot(); const fl = at.some((x) => f >= x && f < x + 3);
  return <group><TBox p={[0, 0.05, 0.1]} s={[0.28, 0.22, 0.2]} c="#1d1d22" line={0.01} /><TCyl p={[0, 0.05, 0.24]} rt={0.06} h={0.1} c="#3a3f47" r={[Math.PI / 2, 0, 0]} line={0.008} />
    <TBall p={[0, 0.25, 0.1]} r={0.08} c={fl ? "#ffffff" : "#c9c9c9"} emissive={fl ? "#ffffff" : "#000000"} ei={fl ? 6 : 0} line={0.01} />{fl && <pointLight position={[0, 0.3, 0.3]} intensity={25} distance={5} />}</group>;
};
const SubCrew: React.FC = () => {
  const { p } = useShot(); const k = ease(p);
  return <>
    <Char3 {...BRIT} p={[0.5, 1.0, 2.2]} ry={1.6} hat="none" hair="#2a1a10" body="#2a3550" face="focus" pose={{ la: 1.4, ra: 1.4 }} />
    <Char3 {...BRIT2} p={[0.5, 1.0, 3.4]} ry={1.6} body="#2a3550" face="worried" pose={{ la: 1.4, ra: 1.4 }} />
    <Canister p={[1.1 + k * 1.6, 1.4 - Math.max(0, k - 0.6) * 3.5, 2.8]} r={[0, Math.PI / 2, -Math.max(0, k - 0.5) * 1.2]} />
  </>;
};
const FloatingBody: React.FC = () => {
  const { t, p } = useShot(); const x = -0.3 + p * 0.6, z = -1.8 + ease(p) * 1.6;
  return <group position={[x, 0.08 + Math.sin(t * 2) * 0.05, z]} rotation={[-Math.PI / 2, 0, 0.3 + Math.sin(t) * 0.1]}>
    <Char3 {...MARTIN} p={[0, -0.95, 0]} face="ko" fidget={0} pose={{ la: 0.6, ra: 0.6 }} />
    <group position={[0.55, -0.2, 0.12]}><Briefcase /></group>
  </group>;
};
const TanksToGreece: React.FC<{ dur: number }> = ({ dur }) => {
  const Inner: React.FC = () => { const { t } = useShot(); return <>{[0, 1, 2, 3, 4].map((i) => <Tank key={i} p={[0.8 * (i % 2), 0, 8 - i * 4.2 - t * 3]} ry={Math.PI} turret={Math.sin(t + i) * 0.2} />)}</>; };
  const sign = paint("greece-sign", 512, 200, (g, w, h) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#15131a"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = "#15131a"; g.font = "900 110px sans-serif"; g.textAlign = "center"; g.fillText("GREECE →", w / 2, 140); });
  return (
    <ShotScene dur={dur} cam={{ from: [5, 3.2, 9], to: [4, 2.6, 6], look: [0, 0.8, -2], fov: 50 }}>
      <CloudSky top="#3f8fe8" bottom="#ffe9c0" />
      <ToonLights sun={[8, 14, 6]} sunI={2.6} amb={1.2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[120, 120]} /><meshStandardMaterial color="#9ab85a" roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.4, 0.01, -10]} receiveShadow><planeGeometry args={[3.4, 60]} /><meshStandardMaterial color="#c9b48a" roughness={1} /></mesh>
      <Inner />
      <group position={[2.6, 0, 2]}><Stick a={[0, 0, 0]} b={[0, 2.6, 0]} w={0.06} c="#3a2a1a" /><mesh position={[0, 2.5, 0.05]} rotation={[0, -0.5, 0]}><planeGeometry args={[1.6, 0.62]} /><meshBasicMaterial map={sign} side={THREE.DoubleSide} /></mesh></group>
    </ShotScene>
  );
};

export default mincemeat;
