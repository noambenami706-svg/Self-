// Teaser: Han van Meegeren - painting a "Vermeer" in custody to escape a treason charge (1945).
import React from "react";
import * as THREE from "three";
import { ShotScene, V3, useShot, ease, lerp } from "../kit";
import { Story } from "../Short";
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
  return (
    <>
      <ToonLights sun={[-6, 9, 6]} sunI={2.6} amb={1.6} />
      <pointLight position={[2.5, 2.6, 1.5]} intensity={6} color="#ffc27a" distance={9} />
      {/* floor + walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={toonMat("#ffffff", plankTex("#b8804a", [5, 5]))}><planeGeometry args={[16, 16]} /></mesh>
      <mesh position={[0, 3, -3.5]} receiveShadow material={toonMat("#ffffff", brickTex("#cf6a3f", "#ead6b8", [4, 2]))}><planeGeometry args={[16, 6]} /></mesh>
      <mesh position={[-4.5, 3, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={toonMat("#ffffff", brickTex("#c45f37", "#ead6b8", [3, 2]))}><planeGeometry args={[12, 6]} /></mesh>
      <mesh position={[5, 3, 1]} rotation={[0, -Math.PI / 2, 0]} receiveShadow material={toonMat("#ffffff", plasterTex("#e6d2ad", [2, 2]))}><planeGeometry args={[12, 6]} /></mesh>
      {/* barred window with blue sky and a light shaft */}
      <group position={[-1.6, 3.4, -3.45]}>
        <mesh><planeGeometry args={[1.8, 1.5]} /><meshBasicMaterial color="#7cc4ff" toneMapped={false} /></mesh>
        <TBall p={[0.4, 0.3, 0.01]} r={0.25} c="#ffffff" s={[1.6, 0.6, 0.1]} line={0} />
        {[-0.6, -0.2, 0.2, 0.6].map((x) => <TCyl key={x} p={[x, 0, 0.06]} rt={0.035} h={1.5} c="#3a3f47" line={0.012} />)}
        <TBox p={[0, 0.8, 0.05]} s={[2.0, 0.12, 0.14]} c="#7a4a2a" /><TBox p={[0, -0.8, 0.08]} s={[2.1, 0.12, 0.25]} c="#7a4a2a" />
      </group>
      <mesh position={[-0.6, 1.7, -1.4]} rotation={[-0.75, 0.25, 0]}><planeGeometry args={[1.7, 4.6]} /><meshBasicMaterial color="#fff2c6" transparent opacity={0.13} depthWrite={false} /></mesh>
      {/* diegetic text */}
      <mesh position={[2.6, 3.1, -3.44]}><planeGeometry args={[0.85, 1.06]} /><meshToonMaterial map={cal} /></mesh>
      <mesh position={[0.9, 5.0, -3.44]}><planeGeometry args={[2.6, 0.65]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      {/* clutter: table, paint jars, canvases leaning, stool, lamp */}
      <TBox p={[2.6, 0.82, -1.6]} s={[1.8, 0.1, 0.9]} c="#8a5a2b" />
      {[[-0.75, -0.35], [0.75, -0.35], [-0.75, 0.35], [0.75, 0.35]].map(([x, z], i) => <TBox key={i} p={[2.6 + x, 0.4, -1.6 + z]} s={[0.08, 0.8, 0.08]} c="#6e4521" />)}
      {["#2a4fa8", "#b8392f", "#e8c35a", "#3c7a3a", "#f5f1e6"].map((c, i) => <group key={c}><TCyl p={[1.9 + i * 0.32, 0.98, -1.5 + (i % 2) * 0.2]} rt={0.1} h={0.22} c="#d9d4c6" /><TCyl p={[1.9 + i * 0.32, 1.1, -1.5 + (i % 2) * 0.2]} rt={0.085} h={0.03} c={c} line={0} /></group>)}
      <TCyl p={[3.3, 1.05, -1.8]} rt={0.12} h={0.35} c="#7d6b55" />{[0, 1, 2].map((k) => <Stick key={k} a={[3.3, 1.1, -1.8]} b={[3.22 + k * 0.08, 1.55, -1.82]} w={0.015} c="#c08a3e" />)}
      <TBox p={[-3.9, 0.75, -2.9]} s={[1.1, 1.5, 0.06]} c="#e9dcc0" r={[0, 0.4, -0.12]} />
      <TBox p={[-3.4, 0.6, -3.1]} s={[0.9, 1.2, 0.06]} c="#d8c9a6" r={[0, 0.2, 0.1]} />
      <TCyl p={[0.6, 0.35, 0.6]} rt={0.28} h={0.06} c="#8a5a2b" /><Stick a={[0.45, 0, 0.5]} b={[0.55, 0.33, 0.58]} w={0.03} c="#6e4521" /><Stick a={[0.75, 0, 0.5]} b={[0.65, 0.33, 0.58]} w={0.03} c="#6e4521" />
      <group position={[2.5, 2.9, 0.3]}><Stick a={[0, 2.5, 0]} b={[0, 0.2, 0]} w={0.012} /><TCyl p={[0, 0.1, 0]} rt={0.12} rb={0.32} h={0.3} c="#2f6b4f" seg={20} />
        <TBall p={[0, -0.05, 0]} r={0.09} c="#fff3c4" emissive="#ffd27a" ei={2 + Math.sin(t * 3) * 0.2} line={0} /></group>
      {/* the easel + work in progress */}
      <Easel p={[-0.1, 0, -0.5]} ry={0.55} art={art} w={1.3} h={1.5} />
    </>
  );
};

const Hall: React.FC = () => {
  const art = masterpiece("adulteress", 1, "");
  const art2 = paint("art-landscape", 512, 380, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9cc3e6"); gr.addColorStop(0.6, "#e7d7a8"); gr.addColorStop(0.61, "#5d7a3a"); gr.addColorStop(1, "#33461f"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#7a4a2a"; g.fillRect(320, 150, 30, 90); g.beginPath(); g.moveTo(280, 160); g.lineTo(335, 60); g.lineTo(390, 160); g.fill(); });
  const banner = paint("hall-banner", 256, 512, (g, w, h) => { g.fillStyle = "#b3141c"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3c43a"; g.fillRect(18, 0, 10, h); g.fillRect(w - 28, 0, 10, h); g.beginPath(); g.arc(w / 2, 170, 70, 0, 7); g.fill(); g.fillStyle = "#b3141c"; g.beginPath(); g.arc(w / 2, 170, 52, 0, 7); g.fill(); });
  const { t } = useShot();
  return (
    <>
      <ToonLights sun={[4, 10, 8]} sunI={2.2} amb={1.7} skyC="#fff0d8" gnd="#7a2a2a" />
      <pointLight position={[0, 4.6, 0.5]} intensity={9} color="#ffd38a" distance={12} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={toonMat("#ffffff", marbleTex("#f3ede0", "#2b2a35", [7, 7]))}><planeGeometry args={[18, 18]} /></mesh>
      <mesh position={[0, 3.5, -3.2]} material={toonMat("#ffffff", wallpaperTex("#9a1d2c", "#d4a640", [6, 3]))}><planeGeometry args={[18, 7]} /></mesh>
      <mesh position={[-5, 3.5, 1]} rotation={[0, Math.PI / 2, 0]} material={toonMat("#ffffff", wallpaperTex("#8a1a28", "#d4a640", [5, 3]))}><planeGeometry args={[12, 7]} /></mesh>
      <TBox p={[0, 0.25, -3.1]} s={[18, 0.5, 0.2]} c="#5a2a14" />
      <TBox p={[0, 6.6, -3.1]} s={[18, 0.35, 0.3]} c="#d9a22e" />
      <Frame p={[0, 2.7, -3.0]} art={art} w={1.7} h={2.0} />
      <Frame p={[-3.0, 2.9, -3.0]} art={art2} w={1.4} h={1.04} />
      <Frame p={[3.1, 2.9, -3.0]} art={art2} w={1.2} h={0.9} />
      {[-4.4, 4.5].map((x) => <mesh key={x} position={[x, 4.2, -3.05]}><planeGeometry args={[1.0, 2.6]} /><meshToonMaterial map={banner} /></mesh>)}
      {[-1.7, 1.7].map((x) => <group key={x}><TCyl p={[x, 0.45, -2.4]} rt={0.18} h={0.9} c="#e9e4d8" /><TBall p={[x, 1.08, -2.4]} r={0.26} c="#2d5e9e" s={[1, 1.3, 1]} /></group>)}
      {/* chandelier */}
      <group position={[0, 5.4, 0.3]} rotation={[0, t * 0.2, 0]}><Stick a={[0, 2, 0]} b={[0, 0, 0]} w={0.02} c="#c9a227" />
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.7, 0.04, 8, 30]} /><meshToonMaterial color="#d9a22e" /></mesh>
        {Array.from({ length: 8 }).map((_, i) => <TBall key={i} p={[Math.cos(i * 0.785) * 0.7, 0.12, Math.sin(i * 0.785) * 0.7]} r={0.06} c="#fff3c4" emissive="#ffcc66" ei={2.5} line={0} />)}</group>
      {/* velvet chair + side table (rival enjoying himself) */}
      <TBox p={[1.6, 0.5, -1.2]} s={[1.0, 0.25, 0.9]} c="#7a1626" /><TBox p={[1.6, 1.0, -1.6]} s={[1.0, 1.0, 0.2]} c="#7a1626" />
      <TCyl p={[-1.3, 0.45, -0.6]} rt={0.35} h={0.06} c="#d9a22e" /><Stick a={[-1.3, 0, -0.6]} b={[-1.3, 0.43, -0.6]} w={0.04} c="#d9a22e" />
      <TCyl p={[-1.25, 0.62, -0.6]} rt={0.09} rb={0.12} h={0.28} c="#2d6b3a" />
      {Array.from({ length: 5 }).map((_, i) => <TBox key={i} p={[-1.45 + i * 0.05, 0.52, -0.45]} s={[0.04, 0.04, 0.04]} c="#d9a22e" line={0} />)}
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
      {bars.map((x) => <TCyl key={x} p={[x + Math.max(0, 1 - t * 4) * 0 , 2, 1.6]} rt={0.06} h={5} c="#2a2a30" />)}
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
    { // 1 weird action, frame 1: a prisoner painting a masterpiece under guard
      cue: "In", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [1.6, 2.3, 5.8], to: [1.2, 2.05, 4.8], look: [0.55, 1.35, -0.5], fov: 50 }}>
          <Studio art={paintArt(0.55)} />
          <Char3 {...HAN} p={HP} ry={-0.85} face="focus" pose={{ la: 1.55, laz: 0.05, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />} />
          <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="smug" pose={{ la: 0.5, ra: 0.3 }} hold={<Rifle />} />
          <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="worried" pose={{ ra: 0.2, la: 0.2 }} />
          <Char3 {...EXPERT} p={[-0.55, 0, 1.45]} ry={0.35} face="focus" pose={{ ra: 1.4, raz: 0.1 }} hold={<Magnifier />} sweat />
        </ShotScene>
      ),
    },
    { // 2 close: sweat + brush, smug guard behind
      cue: "Literally.", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [-0.95, 2.15, 2.1], to: [-0.7, 2.1, 1.8], look: [1.1, 1.85, -0.2], fov: 44 }}>
          <Studio art={paintArt(0.7)} />
          <Char3 {...HAN} p={HP} ry={-0.85} face="worried" sweat pose={{ la: 1.55, laz: 0.05, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />} />
          <Char3 {...GUARD_BIG} p={[2.7, 0, -1.4]} ry={-0.9} face="smug" hold={<Rifle />} pose={{ ra: 0.4, la: 0.6 }} />
        </ShotScene>
      ),
    },
    { // 3 the rival enjoying the "treasure"
      cue: "The Dutch", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [-2.8, 1.8, 5.2], to: [-1.3, 1.9, 4.3], look: [0.2, 1.9, -1.2], fov: 46 }}>
          <Hall />
          <Char3 {...OFFICER} p={[0.75, 0, -0.9]} ry={-0.45} face="laugh" pose={{ ra: 1.3, raz: 0.3, la: 0.4 }} hold={<Glass />} talk />
          <Char3 {...EXPERT} body="#1d1d22" body2="#c4161c" p={[-1.6, 0, -1.2]} ry={0.5} face="happy" pose={{ ra: 0.9, raz: 0.8 }} seed={9} />
        </ShotScene>
      ),
    },
    { // 4 newspaper slam
      cue: "The punishment?", flash: true, render: (dur) => {
        const np = newspaper("HET PAROOL", "VERRAAD!", "Painter sold a Vermeer|to Hermann Göring");
        return <ShotScene dur={dur} cam={{ from: [0, 0, 4.4], to: [0, 0, 3.9], look: [0, 0, 0], fov: 44 }}>
          <ambientLight intensity={2.2} />
          <mesh position={[0, 0, -2]}><planeGeometry args={[14, 14]} /><meshBasicMaterial map={rays("#1d2b55", "#2f4a8f")} /></mesh>
          <NewsSpin tex={np} dur={dur} />
        </ShotScene>;
      },
    },
    { // 5 death: red cell, shock
      cue: "Death.", flash: true, grade: "saturate(1.3)", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 2.0, 5.2], to: [0, 2.05, 4.3], look: [0, 1.75, 0], fov: 40, shake: 0.03 }}>
          <RedRoom />
          <Char3 {...HAN} p={[0, 0, 0]} face="shock" red pose={{ ra: 2.6, raz: 0.5, la: 2.6, laz: 0.5 }} />
        </ShotScene>
      ),
    },
    { // 6 sly turn to camera
      cue: "His only", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [1.7, 2.25, 2.9], to: [1.45, 2.2, 2.45], look: [0.85, 1.9, 0.2], fov: 40 }}>
          <Studio art={paintArt(1)} />
          <Char3 {...HAN} p={HP} ry={0.3} face="sly" pose={{ la: 1.2, laz: 0.2, ra: 0.9 }} holdL={<Brush />} hold={<Palette />} />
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

const NewsSpin: React.FC<{ tex: THREE.Texture; dur: number }> = ({ tex, dur }) => {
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
        <ShotScene dur={d} cam={{ from: [1.4, 2.05, 5.2], to: [1.25, 1.95, 4.7], look: [0.55, 1.35, -0.5], fov: 50 }}>
          <Studio art={masterpiece("emmaus", 1, "J. Vermeer")} />
          <Char3 {...HAN} p={HP} ry={0.2} face="smug" pose={{ la: 0.5, ra: 0.3 }} holdL={<Brush />} />
          <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="shock" pose={{ la: 2.4, ra: 2.4, laz: 0.4, raz: 0.4 }} />
          <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="shock" pose={{ ra: 2.5, la: 2.5 }} />
          <Char3 {...EXPERT} p={[-0.55, 0, 1.45]} ry={0.35} face="shock" pose={{ ra: 1.4 }} hold={<Magnifier />} sweat />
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
