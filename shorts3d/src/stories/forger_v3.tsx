// FULL SHORT: Han van Meegeren - the forger who fooled Hitler's right-hand man (~70s).
import React from "react";
import * as THREE from "three";
import { ShotScene, V3, useShot, ease } from "../kit";
import { Story } from "../Short";
import { Env, Model, pbr } from "../assets";
import { Canal } from "../sets/amsterdam";
import { Char3, CharSpec, Easel, Frame, Stick, TBall, TBox, TCyl, masterpiece, newspaper, paint, wallpaperTex } from "../toon";
import {
  HAN, GUARD_BIG, GUARD_THIN, EXPERT, OFFICER, INTERRO, Brush, Palette, Glass, Magnifier, Rifle, Studio, Hall, RedRoom, Interrogation,
  paintArt, HP, rays, NewsSpin, Cigarette, SignBrush, SplitShot,
} from "./forger";

// ---------------------------------------------------------------- new cast
const CRITIC_FAT: Omit<CharSpec, "p"> = { body: "#1d1d22", body2: "#8a1c2a", hat: "tophat", hatC: "#15131a", glasses: true, fat: 1.5, collar: "#ffffff", tie: "#8a1c2a", buttons: "#d9a22e", seed: 21 };
const CRITIC_THIN: Omit<CharSpec, "p"> = { body: "#3a4a3a", hat: "bowler", hatC: "#2a2e2a", stache: "#3a2a1e", fat: 0.8, tall: 1.25, collar: "#ffffff", tie: "#c9a227", seed: 22 };
const BREDIUS: Omit<CharSpec, "p"> = { body: "#2a2a35", body2: "#15131a", beard: "#f4f4f0", glasses: true, collar: "#ffffff", tie: "#15131a", buttons: "#d9a22e", fat: 1.1, seed: 23 };
const PRESS: Omit<CharSpec, "p"> = { body: "#7a6a4a", hat: "bowler", hatC: "#4a3a2a", collar: "#ffffff", tie: "#2a4fa8", seed: 24 };

// ---------------------------------------------------------------- painted artworks
const hanArt = (k: number) => paint("hanart" + k, 400, 320, (g, w, h) => {
  const pal = [["#8a8a7a", "#5a5a4a", "#a0937a"], ["#7a6a5a", "#4a4a40", "#9a8a6a"], ["#6a7a7a", "#4a5050", "#8a9090"]][k % 3];
  g.fillStyle = pal[0]; g.fillRect(0, 0, w, h); g.fillStyle = pal[1]; g.fillRect(0, h * 0.62, w, h); g.fillStyle = pal[2];
  g.beginPath(); g.ellipse(w * (0.3 + k * 0.15), h * 0.55, 50, 70, 0, 0, 7); g.fill(); g.fillStyle = "#3a3a30"; g.font = "italic 22px serif"; g.fillText("HvM", w - 60, h - 14);
});
const pearlArt = () => paint("pearl", 400, 470, (g, w, h) => {
  g.fillStyle = "#14110d"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#3a2a1e"; g.beginPath(); g.moveTo(80, h); g.quadraticCurveTo(150, 300, 260, 330); g.lineTo(330, h); g.fill();
  g.fillStyle = "#c9a24a"; g.beginPath(); g.moveTo(110, h); g.quadraticCurveTo(170, 340, 270, 350); g.lineTo(300, h); g.fill();
  g.fillStyle = "#f0d2b0"; g.beginPath(); g.ellipse(215, 235, 78, 98, -0.15, 0, 7); g.fill();
  g.fillStyle = "#2b5aa8"; g.beginPath(); g.ellipse(195, 160, 95, 62, -0.2, 0, 7); g.fill();
  g.fillStyle = "#e8c35a"; g.beginPath(); g.moveTo(110, 150); g.quadraticCurveTo(60, 260, 120, 360); g.lineTo(150, 340); g.quadraticCurveTo(110, 250, 150, 175); g.fill();
  g.fillStyle = "#2a1a14"; g.beginPath(); g.ellipse(240, 225, 9, 6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(275, 230, 7, 5, 0, 0, 7); g.fill();
  g.fillStyle = "#b8473a"; g.beginPath(); g.ellipse(258, 285, 16, 7, 0, 0, 7); g.fill();
  g.fillStyle = "#f6f6f2"; g.beginPath(); g.arc(165, 290, 13, 0, 7); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(161, 286, 4, 0, 7); g.fill();
  const light = g.createRadialGradient(250, 200, 10, 250, 200, 260); light.addColorStop(0, "rgba(255,240,210,0.18)"); light.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = light; g.fillRect(0, 0, w, h);
});
const plaque = (txt: string, sub: string) => paint("plaque" + txt, 512, 200, (g, w, h) => {
  g.fillStyle = "#f3ead6"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b8963e"; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = "#15131a"; g.textAlign = "center"; g.font = "900 64px serif"; g.fillText(txt, w / 2, 92); g.font = "bold 34px serif"; g.fillText(sub, w / 2, 150);
});

// ---------------------------------------------------------------- new sets
/** 1920s gallery where critics trash Han's own paintings */
const Gallery: React.FC = () => {
  const wall = pbr("clay_plaster", [3, 1.5], "#f1e6d2");
  return (
    <>
      <Env id="brown_photostudio_02" intensity={0.8} />
      <hemisphereLight args={["#fff6e8", "#8a7050", 1.0]} />
      <directionalLight position={[3, 8, 7]} intensity={2.2} color="#fff0d8" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pbr("brown_planks_05", [5, 5], "#e8c8a0")}><planeGeometry args={[18, 18]} /></mesh>
      <mesh position={[0, 3.5, -3.2]} receiveShadow material={wall}><planeGeometry args={[18, 7]} /></mesh>
      <mesh position={[-5, 3.5, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={wall}><planeGeometry args={[12, 7]} /></mesh>
      <TBox p={[0, 0.2, -3.1]} s={[18, 0.4, 0.15]} c="#6b4a2e" />
      {[-3.2, 0, 3.2].map((x, i) => <group key={x}><Frame p={[x, 2.6, -3.05]} art={hanArt(i)} w={1.6} h={1.28} gold="#8a6a3a" />
        <mesh position={[x, 1.5, -3.08]}><planeGeometry args={[0.7, 0.27]} /><meshStandardMaterial map={plaque("H. van Meegeren", "1928")} /></mesh></group>)}
      <mesh position={[0, 5.4, -3.08]}><planeGeometry args={[4.4, 0.8]} /><meshBasicMaterial map={paint("expo", 512, 96, (g, w, h) => { g.fillStyle = "#15131a"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3c43a"; g.font = "900 54px serif"; g.textAlign = "center"; g.fillText("EXPOSITIE 1928", w / 2, 68); })} toneMapped={false} /></mesh>
      <Model id="painted_wooden_bench" p={[-1.2, 0, 0.8]} fit={1.6} />
      <Model id="ceramic_vase_01" p={[4.3, 0, -2.4]} fit={1.0} />
    </>
  );
};

/** museum room with the famous Vermeer under a spotlight */
const Museum: React.FC<{ children?: React.ReactNode; art?: THREE.Texture; easel?: boolean }> = ({ children, art, easel }) => {
  const wp = new THREE.MeshStandardMaterial({ map: wallpaperTex("#1f4d3a", "#c9a24a", [6, 3]), roughness: 0.8 });
  return (
    <>
      <Env id="brown_photostudio_02" intensity={0.6} />
      <hemisphereLight args={["#fff0d8", "#3a5a4a", 0.7]} />
      <spotLight position={[0, 6, 3]} target-position={[0, 2.6, -3]} angle={0.45} penumbra={0.5} intensity={80} color="#fff2d8" castShadow />
      <directionalLight position={[4, 8, 8]} intensity={1.0} color="#ffe8c8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={pbr("checkered_pavement_tiles", [5, 5], "#ffffff", 0.3)}><planeGeometry args={[18, 18]} /></mesh>
      <mesh position={[0, 3.5, -3.2]} receiveShadow material={wp}><planeGeometry args={[18, 7]} /></mesh>
      <mesh position={[-5, 3.5, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={wp}><planeGeometry args={[12, 7]} /></mesh>
      <TBox p={[0, 0.25, -3.1]} s={[18, 0.5, 0.2]} c="#3a2414" />
      {!easel && <Frame p={[0, 2.7, -3.0]} art={art ?? pearlArt()} w={1.5} h={1.76} />}
      {!easel && <mesh position={[0, 1.35, -3.05]}><planeGeometry args={[0.9, 0.35]} /><meshStandardMaterial map={plaque("J. VERMEER", "Delft, ca. 1665")} /></mesh>}
      {easel && <Easel p={[0, 0, -1.6]} art={art ?? masterpiece("emmaus", 1, "")} w={1.4} h={1.6} />}
      {[-2.4, 2.4].map((x) => <group key={x}><Stick a={[x, 0, -1.8]} b={[x, 0.95, -1.8]} w={0.03} c="#c9a227" /><TBall p={[x, 0.98, -1.8]} r={0.05} c="#c9a227" line={0.01} /></group>)}
      <mesh position={[0, 0.95, -1.8]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 4.8, 8]} /><meshStandardMaterial color="#8a1c2a" roughness={0.6} /></mesh>
      <Model id="Chandelier_01" p={[0, 4.6, 0.5]} fit={1.4} />
      {children}
    </>
  );
};

/** the whole world's supply: a wall of 35 Vermeers */
const WallOf35: React.FC = () => {
  const arts = [pearlArt(), masterpiece("emmaus", 1, ""), masterpiece("adulteress", 1, "")];
  const sign = paint("only35", 512, 220, (g, w, h) => { g.fillStyle = "#15131a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd21f"; g.font = "900 150px sans-serif"; g.textAlign = "center"; g.fillText("35", w / 2, 150); g.fillStyle = "#fff"; g.font = "bold 38px sans-serif"; g.fillText("IN THE WORLD", w / 2, 200); });
  return (
    <>
      <Env id="brown_photostudio_02" intensity={0.7} />
      <hemisphereLight args={["#fff0d8", "#4a3a2a", 0.9]} />
      <directionalLight position={[2, 6, 9]} intensity={1.8} color="#fff0d8" />
      <mesh position={[0, 4, -0.1]} material={new THREE.MeshStandardMaterial({ map: wallpaperTex("#5a1a24", "#c9a24a", [6, 6]), roughness: 0.8 })}><planeGeometry args={[16, 12]} /></mesh>
      {Array.from({ length: 35 }).map((_, i) => { const c = i % 5, r = Math.floor(i / 5); return <Frame key={i} p={[(c - 2) * 1.25, 0.9 + r * 1.12, 0]} art={arts[i % 3]} w={0.85} h={0.8} />; })}
      <mesh position={[0, 8.9, 0.1]}><planeGeometry args={[2.6, 1.1]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
    </>
  );
};

const Coins: React.FC<{ n?: number }> = ({ n = 60 }) => {
  const { t } = useShot();
  return <>{Array.from({ length: n }).map((_, i) => {
    const r1 = ((i * 9301 + 49297) % 233280) / 233280, r2 = ((i * 4271 + 77) % 997) / 997, sp = 2.2 + r2 * 1.5;
    const y = 5.5 - ((t * sp + r1 * 6) % 6.5);
    return <group key={i} position={[(r1 - 0.5) * 4, Math.max(0.03, y), (r2 - 0.5) * 2.5 + 0.5]} rotation={[t * 4 + i, 0, t * 3 + r1 * 5]}>
      <mesh castShadow><cylinderGeometry args={[0.16, 0.16, 0.035, 20]} /><meshStandardMaterial color="#f2c230" metalness={0.85} roughness={0.25} /></mesh></group>;
  })}</>;
};

const Oven: React.FC<{ p: V3 }> = ({ p }) => {
  const { t } = useShot(); const fl = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.06;
  const gauge = paint("gauge120", 256, 256, (g, w, h) => { g.fillStyle = "#f6f1e3"; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = "#15131a"; g.stroke(); g.fillStyle = "#c4161c"; g.font = "900 54px sans-serif"; g.textAlign = "center"; g.fillText("120°", 128, 200); g.strokeStyle = "#c4161c"; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(200, 70); g.stroke(); });
  return (
    <group position={p}>
      <TBox p={[0, 0.9, 0]} s={[1.6, 1.8, 1.2]} c="#2c2f36" />
      <TBox p={[0, 1.95, 0]} s={[1.7, 0.12, 1.3]} c="#3a3f47" />
      <mesh position={[0, 1.0, 0.61]}><planeGeometry args={[1.1, 0.9]} /><meshBasicMaterial color={new THREE.Color("#ff8a2a").multiplyScalar(fl)} toneMapped={false} /></mesh>
      <TBox p={[0, 0.5, 0.95]} s={[1.1, 0.06, 0.7]} r={[0, 0, 0]} c="#3a3f47" />
      <pointLight position={[0, 1.0, 1.2]} intensity={14 * fl} color="#ff9a3a" distance={6} />
      <Stick a={[0.5, 1.95, -0.3]} b={[0.5, 4.5, -0.3]} w={0.1} c="#2c2f36" />
      <mesh position={[0.55, 1.6, 0.62]}><circleGeometry args={[0.16, 24]} /><meshStandardMaterial map={gauge} /></mesh>
    </group>
  );
};

const Camera35: React.FC<{ flash: boolean }> = ({ flash }) => (
  <group rotation={[0, 0, 0]}><TBox p={[0, 0.05, 0.1]} s={[0.28, 0.22, 0.2]} c="#1d1d22" line={0.01} /><TCyl p={[0, 0.05, 0.24]} rt={0.06} h={0.1} c="#3a3f47" r={[Math.PI / 2, 0, 0]} line={0.008} />
    <TBall p={[0, 0.25, 0.1]} r={0.08} c={flash ? "#ffffff" : "#c9c9c9"} emissive={flash ? "#ffffff" : "#000000"} ei={flash ? 6 : 0} line={0.01} />
    {flash && <pointLight position={[0, 0.3, 0.3]} intensity={25} distance={5} color="#ffffff" />}</group>
);
const Crates137: React.FC<{ p: V3 }> = ({ p }) => {
  const label = paint("crate137", 256, 256, (g, w, h) => { g.fillStyle = "#b8864e"; g.fillRect(0, 0, w, h); g.strokeStyle = "#6b4a22"; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.stroke(); g.fillStyle = "#15131a"; g.font = "900 96px sans-serif"; g.textAlign = "center"; g.fillText("137", w / 2, 160); });
  const mat = new THREE.MeshStandardMaterial({ map: label, roughness: 0.9 });
  const pos: V3[] = [[0, 0.45, 0], [0.95, 0.45, 0.1], [-0.95, 0.45, -0.05], [0.45, 1.35, 0.05], [-0.5, 1.35, 0], [0, 2.25, 0]];
  return <group position={p}>{pos.map((q, i) => <mesh key={i} position={q} material={mat} castShadow receiveShadow><boxGeometry args={[0.9, 0.9, 0.9]} /></mesh>)}
    <Frame p={[1.0, 1.3, 0.3]} art={masterpiece("emmaus", 1, "")} w={0.5} h={0.6} /><Frame p={[-1.1, 1.25, 0.35]} art={pearlArt()} w={0.45} h={0.55} /></group>;
};
const Confetti: React.FC = () => {
  const { t } = useShot(); const cols = ["#ff8a1a", "#ffffff", "#2a4fa8", "#c4161c", "#ffd21f"];
  return <>{Array.from({ length: 90 }).map((_, i) => { const r1 = ((i * 9301 + 49297) % 233280) / 233280, r2 = ((i * 4271 + 77) % 997) / 997;
    const y = 6 - ((t * (0.9 + r2) + r1 * 6) % 6.2);
    return <mesh key={i} position={[(r1 - 0.5) * 6 + Math.sin(t * 2 + i) * 0.2, y, (r2 - 0.5) * 4]} rotation={[t * 3 + i, t * 2, i]}><planeGeometry args={[0.09, 0.14]} /><meshBasicMaterial color={cols[i % 5]} side={THREE.DoubleSide} /></mesh>; })}</>;
};
const Crowd: React.FC<{ center: V3; n?: number; cheer?: boolean }> = ({ center, n = 10, cheer = true }) => {
  const bodies = ["#7a4a2e", "#2b3f7a", "#a33b55", "#3c6b4a", "#d9cfb8", "#5e6670", "#c98a2a"]; const hats: CharSpec["hat"][] = ["bowler", "beret", "none", "none", "tophat", "police", "none"];
  return <>{Array.from({ length: n }).map((_, i) => { const u = n > 1 ? i / (n - 1) - 0.5 : 0;
    const p: V3 = [center[0] + u * 3.8 + (i % 2) * 0.25, 0, center[2] - 1.0 - (i % 2) * 0.9 - Math.cos(u * Math.PI) * 0.3];
    return <Char3 key={i} p={p} ry={-u * 0.5} body={bodies[i % 7]} hat={hats[i % 7]} hatC="#2a2420" face={cheer ? (i % 2 ? "laugh" : "happy") : "neutral"} talk={cheer && i % 3 === 0}
      seed={40 + i} fat={0.85 + (i % 4) * 0.15} hair={hats[i % 7] === "none" ? ["#6b3a1e", "#e0b04a", "#2a1a10"][i % 3] : undefined}
      pose={cheer ? { la: 2.6, ra: 2.6, laz: 0.4, raz: 0.4 } : undefined} keys={cheer ? Array.from({ length: 12 }).map((_, k) => ({ f: k * 8 + (i % 4) * 2, blend: 4, hop: k % 2 ? 0 : 0.12, pose: { la: k % 2 ? 2.2 : 2.8, ra: k % 2 ? 2.8 : 2.2 } })) : undefined} />; })}</>;
};

// ---------------------------------------------------------------- story
const SPLIT2 = 30;
const forgerV3: Story = {
  id: "forger-v3",
  tail: 2.6,
  music: 0.12,
  hl: /^(oven|Hitler|right-hand|fraud|terrible|dog|revenge|Vermeer|thirty-five|rich|plastic|pizza|masterpiece|137|fake|Nazis|Nazi|treasure|death|painted|experts|hero|evil)/i,
  shots: [
    { // 1 HOOK
      cue: "He bakes", amb: ["room", 0.25], sfx: [[2, "brush", 0.5], [60, "brush", 0.45], [110, "riser", 0.3]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [1.9, 2.7, 5.6], path: [[1.4, 2.3, 4.9], [1.0, 2.0, 4.3]], look: [0.3, 1.6, -0.8], lookPath: [[0.45, 1.45, -0.6], [0.55, 1.4, -0.5]], fov: 52, fovTo: 46 }}>
          <Studio art={paintArt(0.55)} />
          <Char3 {...HAN} p={HP} ry={-0.85} face="focus" stroke="l" lean={0.08} pose={{ la: 1.5, laz: 0.05, le: 0.5, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />} sweat
            keys={[{ f: 100, head: 0.9, face: "worried", blend: 5 }, { f: 125, head: 0, face: "focus" }]} />
          <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="smug" pose={{ la: 0.5, ra: 0.3 }} hold={<Rifle />} keys={[{ f: 40, face: "laugh", talk: true, pose: { la: 1.0, le: 1.6 } }, { f: 85, face: "smug", talk: false, pose: { la: 0.5, le: 0.35 } }]} />
          <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="worried" pose={{ ra: 0.2, la: 0.2 }} keys={[{ f: 25, head: 0.6 }, { f: 80, head: -0.4 }]} />
          <Char3 {...EXPERT} p={[-0.55, 0, 1.45]} ry={0.35} face="focus" pose={{ ra: 1.4, raz: 0.1, re: 0.7 }} hold={<Magnifier />} sweat keys={[{ f: 0, lean: 0.05 }, { f: 50, lean: 0.3, head: -0.3, blend: 25 }]} />
        </ShotScene>
      ),
    },
    { // DEATH
      cue: "And later,", flash: true, grade: "saturate(1.3)", noWhoosh: true, sfx: [[-5, "bars", 0.9], [17, "gong", 0.5]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 2.0, 4.6], to: [0, 2.05, 4.0], look: [0, 1.75, 0], fov: 40, shake: 0.06, ease: "out" }}>
          <RedRoom />
          <Char3 {...HAN} p={[0, 0, 0]} face="shock" red pose={{ ra: 0.3, la: 0.3 }} keys={[{ f: 2, hop: 0.35, pose: { ra: 2.7, raz: 0.5, la: 2.7, laz: 0.5, re: 0.1, le: 0.1 }, blend: 4 }]} />
        </ShotScene>
      ),
    },
    { // 2 the critics laugh at him ("Worthless!" / "Old-fashioned!")
      cue: "This is Han.", sfx: [], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [-1.2, 2.0, 6.2], path: [[0.2, 1.95, 5.2], [0.9, 1.9, 4.2]], look: [0, 1.9, -2.5], lookPath: [[0.2, 1.7, -1.5], [0.6, 1.6, -0.6]], fov: 48, fovTo: 44 }}>
          <Gallery />
          <Char3 {...CRITIC_FAT} p={[-0.9, 0, -1.4]} ry={0.1} face="smug" pose={{ ra: 1.4, raz: -0.2 }}
            keys={[{ f: 105, face: "laugh", talk: true, hop: 0.12, pose: { ra: 1.6, re: 0.1, raz: 0.1 }, ry: 0.6 }, { f: 160, talk: false }]} />
          <Char3 {...CRITIC_THIN} p={[0.6, 0, -1.6]} ry={-0.2} face="neutral" hold={<Glass />} pose={{ ra: 1.2, re: 1.3 }}
            keys={[{ f: 132, face: "laugh", talk: true, hop: 0.1, ry: -0.6, pose: { la: 1.0, le: 1.5 } }, { f: 175, talk: false }]} />
          <Char3 {...HAN} p={[1.9, 0, 0.3]} ry={-0.8} face="worried" s={0.95} pose={{ la: 0.2, ra: 0.2 }} keys={[{ f: 110, head: 0.4, face: "angry", blend: 8 }, { f: 145, lean: 0.12 }]} />
        </ShotScene>
      ),
    },
    { // critic close-up: "Han, my dog paints better than you!"
      cue: "Han, my dog", sfx: [[2, "boing", 0.25]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [-0.6, 2.1, 1.6], to: [-0.6, 2.05, 1.2], look: [-0.9, 2.0, -1.4], fov: 40 }}>
          <Gallery />
          <Char3 {...CRITIC_FAT} p={[-0.9, 0, -1.4]} ry={0.1} face="laugh" talk pose={{ ra: 1.6, re: 0.1, raz: 0.1 }} keys={[{ f: 0, hop: 0.1 }, { f: 14, hop: 0.1 }, { f: 28, hop: 0.1 }]} />
          <Char3 {...CRITIC_THIN} p={[0.6, 0, -1.6]} ry={-0.4} face="laugh" hold={<Glass />} pose={{ ra: 1.2, re: 1.3 }} />
        </ShotScene>
      ),
    },
    { // 3 revenge: sly close-up, red rim light
      cue: "So Han wants", sfx: [[0, "riser", 0.3]], grade: "contrast(1.1)", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.3, 2.15, 2.6], to: [0.15, 2.1, 1.9], look: [0, 2.0, 0], fov: 38 }}>
          <Studio art={paintArt(0.2)} night />
          <pointLight position={[-1.5, 2.5, -1]} intensity={12} color="#ff3a3a" distance={5} />
          <Char3 {...HAN} p={[0, 0, 0]} face="sly" pose={{ la: 1.2, ra: 1.2, laz: -0.5, raz: -0.5, le: 1.2, re: 1.2 }}
            keys={Array.from({ length: 10 }).map((_, k) => ({ f: k * 5, blend: 3, pose: { laz: k % 2 ? -0.35 : -0.6, raz: k % 2 ? -0.6 : -0.35 } }))} />
        </ShotScene>
      ),
    },
    { // 4 who is Vermeer: the Girl with a Pearl Earring
      cue: "He's gonna fake", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 2.2, 6.5], to: [0, 2.55, 2.4], look: [0, 2.5, -3], fov: 46, fovTo: 40 }}>
          <Museum>
            <Char3 {...HAN} p={[1.5, 0, -0.3]} ry={-2.6} face="focus" pose={{ ra: 1.0, re: 1.6, la: 0.3 }} keys={[{ f: 60, face: "sly", head: -0.3 }]} />
          </Museum>
        </ShotScene>
      ),
    },
    { // 5 only 35 exist
      cue: "There are only", sfx: [[4, "pop", 0.4], [14, "pop", 0.4], [24, "pop", 0.4]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 4.6, 3.0], to: [0, 4.9, 12.5], look: [0, 4.5, 0], lookTo: [0, 5.0, 0], fov: 50, ease: "out" }}>
          <WallOf35 />
        </ShotScene>
      ),
    },
    { // 6 a new one? worth millions
      cue: "Find a new", sfx: [[2, "clink", 0.4], [18, "clink", 0.3], [34, "clink", 0.3]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.2, 2.1, 3.6], to: [0.1, 2.0, 2.9], look: [0, 1.8, 0], fov: 44 }}>
          <Museum easel />
          <Coins />
          <Char3 {...HAN} p={[0.4, 0, 0.2]} ry={-0.2} face="laugh" talk pose={{ la: 2.6, ra: 2.6, laz: 0.4, raz: 0.4 }} keys={[{ f: 0, hop: 0.2 }, { f: 30, hop: 0.2 }]} />
        </ShotScene>
      ),
    },
    { // 7 baked in an oven to look 300 years old
      cue: "But there's a catch.", sfx: [[0, "knock", 0.4], [20, "riser", 0.2]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.6, 1.9, 3.4], to: [1.0, 1.75, 2.6], look: [3.3, 1.1, -1.2], fov: 46 }}>
          <Studio art={paintArt(1)} night>
            <Oven p={[2.6, 0, -1.6]} />
          </Studio>
          <Char3 {...HAN} p={[4.1, 0, -0.7]} ry={-1.9} face="focus" pose={{ la: 1.5, ra: 1.5, le: 0.4, re: 0.4, laz: 0.1, raz: 0.1 }} lean={0.15}
            holdL={<group position={[0.3, 0.05, 0.1]} rotation={[0, -0.6, 0]}><TBox p={[0, 0, 0]} s={[0.7, 0.04, 0.6]} c="#e9dcc0" line={0.01} /></group>}
            keys={[{ f: 40, p: [3.8, 0, -0.8], blend: 25 }, { f: 75, face: "sly", head: -0.5 }]} />
        </ShotScene>
      ),
    },
    { // 8 the world's top expert: "the masterpiece of Vermeer" - flashes, gasps
      cue: "Then he shows", sfx: [[60, "pop", 0.4], [95, "pop", 0.4], [120, "pop", 0.4]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [2.2, 2.0, 4.8], path: [[1.0, 1.9, 4.0], [0.3, 2.0, 3.1]], look: [0, 1.6, -1.6], lookPath: [[-0.3, 1.8, -1.0], [-0.6, 2.0, -0.6]], fov: 48, fovTo: 42 }}>
          <Museum easel art={masterpiece("emmaus", 1, "")}>
            <PressPack />
            <Char3 {...BREDIUS} p={[-0.6, 0, -0.6]} ry={0.5} face="focus" pose={{ ra: 1.4, re: 0.7 }} hold={<Magnifier />} lean={0.2}
              keys={[{ f: 85, face: "shock", hop: 0.15, lean: -0.1, pose: { ra: 2.4, la: 2.4, laz: 0.4, raz: 0.4 } }, { f: 105, face: "happy" }]} />
          </Museum>
        </ShotScene>
      ),
    },
    { // the expert: "The masterpiece of Vermeer!"
      cue: "The masterpiece of", sfx: [[0, "pop", 0.4], [10, "pop", 0.4], [18, "pop", 0.35]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.2, 2.15, 1.5], to: [0.0, 2.1, 1.0], look: [-0.6, 2.0, -0.6], fov: 40 }}>
          <Museum easel art={masterpiece("emmaus", 1, "")}>
            <PressPack2 />
            <Char3 {...BREDIUS} p={[-0.6, 0, -0.6]} ry={0.5} face="shock" talk hold={<Magnifier />} pose={{ ra: 2.4, la: 2.4, laz: 0.4, raz: 0.4 }} keys={[{ f: 0, hop: 0.15 }]} />
          </Museum>
        </ShotScene>
      ),
    },
    { // 9 Wait, what? - Han winks at us
      cue: "The masterpiece. From", noWhoosh: true, sfx: [[0, "scratch", 0.5], [6, "boing", 0.3]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.1, 2.0, 2.8], to: [0.05, 2.0, 2.4], look: [0, 1.85, 0], fov: 40 }}>
          <Museum easel art={masterpiece("emmaus", 1, "")} />
          <Char3 {...HAN} p={[0, 0, 0.2]} face="smug" pose={{ ra: 2.0, re: 1.2, raz: 0.2 }} keys={[{ f: 6, face: "sly", hop: 0.08 }]} />
        </ShotScene>
      ),
    },
    { // 10 sold to Goering, Hitler's right-hand man, for 137 real paintings - he laughs
      cue: "And it gets crazier.", sfx: [[200, "clink", 0.6], [110, "hit", 0.4]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [-2.9, 1.7, 5.6], path: [[-1.8, 1.9, 4.8], [-0.6, 2.0, 4.2]], look: [0.2, 2.2, -2.0], lookPath: [[0.4, 2.0, -1.4], [0.8, 1.8, -1.0]], fov: 50, fovTo: 44 }}>
          <Hall />
          <Crates137 p={[2.6, 0, -1.9]} />
          <Char3 {...OFFICER} p={[0.75, 0, -1.0]} ry={2.9} face="happy" pose={{ ra: 1.0, raz: 0.3, re: 1.2, la: 0.3 }} hold={<Glass />}
            keys={[{ f: 60, ry: -0.35, face: "laugh", hop: 0.12, blend: 9 }, { f: 165, talk: true }, { f: 195, pose: { ra: 2.3, re: 0.3 } }, { f: 225, talk: false, face: "smug" }]} />
          <Char3 {...HAN} p={[-1.4, 0, -0.6]} ry={0.6} face="sly" pose={{ la: 0.3, ra: 1.3, re: 1.4 }} />
        </ShotScene>
      ),
    },
    { // 13 selling a national treasure to the Nazis? - Goering hugs his "Vermeer"
      cue: "It's mine!", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.8, 2.3, 3.4], to: [0.5, 2.2, 2.7], look: [0, 2.2, -2.2], fov: 44 }}>
          <Hall />
          <Char3 {...OFFICER} p={[0, 0, -2.2]} ry={0} face="happy" pose={{ la: 1.4, ra: 1.4, laz: -0.4, raz: -0.4, le: 1.0, re: 1.0 }} lean={0.1}
            keys={Array.from({ length: 8 }).map((_, k) => ({ f: k * 10, blend: 8, ry: k % 2 ? 0.15 : -0.15 }))} />
        </ShotScene>
      ),
    },
    { // 11 the Nazis lose the war - liberation flags over the canals
      cue: "But then the Nazis", amb: ["water", 0.35], noWhoosh: true, sfx: [[0, "swoosh_down", 0.45], [12, "bell", 0.4]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 34, 36], path: [[0, 20, 22], [0.5, 9.5, 10]], look: [0, 0, -30], lookPath: [[0, 1, -28], [1.5, 3.5, -22]], fov: 52, fovTo: 50, ease: "out", hand: 0.05 }}>
          <Canal flags />
        </ShotScene>
      ),
    },
    { // 12 arrested
      cue: "The Dutch find", flash: true, sfx: [[2, "slam", 0.6], [3, "boing", 0.3]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [1.6, 2.1, 4.6], to: [1.4, 2.05, 4.1], look: [0.8, 1.5, -0.3], fov: 48, shake: 0.04 }}>
          <Studio art={paintArt(1)} />
          <Char3 {...HAN} p={HP} ry={0.4} face="shock" pose={{ la: 2.7, ra: 2.7, laz: 0.4, raz: 0.4 }} keys={[{ f: 0, hop: 0.25 }]} />
          <Char3 {...GUARD_BIG} p={[2.6, 0, 0.6]} ry={-1.4} face="angry" pose={{ la: 1.5, ra: 1.5 }} keys={[{ f: 0, p: [3.4, 0, 0.8] }, { f: 1, p: [2.1, 0, 0.5], blend: 8 }]} />
          <Char3 {...GUARD_THIN} p={[2.2, 0, -1.2]} ry={-1.2} face="angry" pose={{ ra: 1.6 }} keys={[{ f: 0, p: [3.2, 0, -1.4] }, { f: 1, p: [1.9, 0, -0.9], blend: 9 }]} />
        </ShotScene>
      ),
    },
    { // 17 his defense? - desk slam
      cue: "You sold a", sfx: [[10, "knock", 0.9]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [2.6, 2.5, 2.4], to: [2.2, 2.3, 2.0], look: [0, 1.4, 0], fov: 46 }}>
          <Interrogation />
          <Char3 {...INTERRO} p={[0, 0, -1.45]} ry={0} face="angry" pose={{ la: 0.6, ra: 0.6 }} keys={[{ f: 8, lean: 0.45, pose: { la: 1.25, ra: 1.25, le: 0.2, re: 0.2, laz: 0.3, raz: 0.3 }, blend: 3 }, { f: 10, hop: 0.04 }]} />
          <Char3 {...HAN} p={[0, 0.22, 1.2]} ry={Math.PI} face="worried" pose={{ la: 0.9, ra: 0.9, laz: 0.0, raz: 0.0, le: 0.6, re: 0.6 }} keys={[{ f: 10, hop: 0.1, face: "shock" }, { f: 26, face: "sly", head: -0.3 }]} />
        </ShotScene>
      ),
    },
    { // 16 DEATH
      cue: "is death.", flash: true, grade: "saturate(1.3)", noWhoosh: true, sfx: [[-5, "bars", 0.9], [17, "gong", 0.5]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0, 2.0, 4.6], to: [0, 2.05, 4.0], look: [0, 1.75, 0], fov: 40, shake: 0.06, ease: "out" }}>
          <RedRoom />
          <Char3 {...HAN} p={[0, 0, 0]} face="shock" red pose={{ ra: 0.3, la: 0.3 }} keys={[{ f: 2, hop: 0.35, pose: { ra: 2.7, raz: 0.5, la: 2.7, laz: 0.5, re: 0.1, le: 0.1 }, blend: 4 }]} />
        </ShotScene>
      ),
    },
    { // 15 the punishment?
      cue: "So Han has", sfx: [[0, "riser", 0.35]], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.0, 1.95, -2.9], to: [0.0, 1.9, -2.3], look: [0, 1.7, 1.15], fov: 40 }}>
          <Interrogation />
          <Char3 {...HAN} p={[0, 0.22, 1.2]} ry={Math.PI} face="worried" sweat pose={{ la: 0.9, ra: 0.9, laz: 0.0, raz: 0.0, le: 0.6, re: 0.6 }} keys={[{ f: 18, head: 0.35, blend: 3 }, { f: 28, head: -0.3, blend: 3 }]} />
        </ShotScene>
      ),
    },
    { // 18 "I didn't sell him a Vermeer."
      cue: "I didn't sell", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.35, 2.0, -2.4], to: [0.25, 1.95, -1.9], look: [0, 1.85, 1.0], fov: 40 }}>
          <Interrogation />
          <Char3 {...HAN} p={[0, 0.22, 1.2]} ry={Math.PI} face="sly" talk pose={{ la: 0.9, ra: 1.3, laz: 0.0, raz: 0.0, le: 0.6, re: 1.4 }} keys={[{ f: 4, lean: 0.25, blend: 12 }, { f: 20, pose: { ra: 1.9, re: 1.1, raz: 0.3 } }]} />
        </ShotScene>
      ),
    },
    { // 19 "I painted it!" - "You... what?"
      cue: "I painted it.", sfx: [[6, "pop", 0.5], [7, "boing", 0.35], ], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [0.1, 2.15, 1.4], to: [0.05, 2.1, 0.9], look: [0, 2.0, -1.45], fov: 42 }}>
          <Interrogation />
          <Char3 {...INTERRO} p={[0, 0, -1.45]} ry={0} face="angry" lean={0.2} pose={{ la: 1.2, ra: 1.2, laz: 0.3, raz: 0.3 }}
            keys={[{ f: 6, face: "shock", hop: 0.15, lean: -0.1, pose: { la: 2.5, ra: 2.5, laz: 0.4, raz: 0.4 } }, { f: 32, talk: true }, { f: 72, talk: false }]} />
          <Cigarette />
        </ShotScene>
      ),
    },
    { // 20 nobody believed him - guards laugh
      cue: "You? Your dog", render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [1.2, 2.0, 4.4], to: [1.0, 1.95, 4.0], look: [1.4, 1.5, -1.5], fov: 46 }}>
          <Studio art={paintArt(0.05)} />
          <Char3 {...GUARD_BIG} p={[2.0, 0, -1.4]} ry={-0.3} face="laugh" talk pose={{ la: 1.2, le: 1.6, ra: 1.4, raz: -0.3 }} keys={[{ f: 0, hop: 0.08 }, { f: 12, hop: 0.08 }]} />
          <Char3 {...GUARD_THIN} p={[0.9, 0, -1.9]} ry={0.2} face="laugh" pose={{ la: 1.2, le: 1.6, ra: 1.2, re: 1.6 }} keys={[{ f: 6, hop: 0.08 }, { f: 18, hop: 0.08 }]} />
          <Char3 {...HAN} p={[0.2, 0, 0.6]} ry={2.6} face="angry" pose={{ la: 0.2, ra: 0.2 }} />
        </ShotScene>
      ),
    },
    { // 21 so he painted one more - time-lapse
      cue: "So they lock", sfx: [[0, "brush", 0.6], [20, "brush", 0.6]], render: (dur) => <TimeLapse dur={dur} />,
    },
    { // 22 in front of the experts: signature - "WHAT?!"
      cue: "And he does.", capTop: true, sfx: [[2, "scribble", 0.5], [SPLIT2, "boom", 0.6], [SPLIT2 + 3, "boing", 0.35], ], render: (dur) => (
        <SplitShot dur={dur} split={SPLIT2}
          a={(d) => <ShotScene dur={d} cam={{ from: [1.05, 1.3, 0.75], to: [0.9, 1.22, 0.45], look: [0.22, 1.05, -0.6], fov: 42 }}><SigningStudio2 /><SignBrush /></ShotScene>}
          b={(d) => (
            <ShotScene dur={d} cam={{ from: [1.25, 1.95, 4.5], to: [1.45, 2.1, 5.3], look: [0.55, 1.4, -0.5], fov: 50, ease: "out" }}>
              <Studio art={masterpiece("emmaus", 1, "J. Vermeer")} />
              <Char3 {...HAN} p={HP} ry={0.2} face="smug" pose={{ la: 0.5, ra: 0.3 }} holdL={<Brush />} keys={[{ f: 6, pose: { la: 2.2, le: 0.2, laz: 0.4 }, blend: 8 }]} />
              <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="neutral" pose={{ la: 0.5, ra: 0.3 }} keys={[{ f: 5, face: "shock", hop: 0.3, pose: { la: 2.4, ra: 2.4, laz: 0.4, raz: 0.4 } }]} />
              <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="neutral" pose={{ ra: 0.2, la: 0.2 }} keys={[{ f: 8, face: "shock", hop: 0.3, pose: { ra: 2.5, la: 2.5 } }]} />
              <Char3 {...BREDIUS} p={[-0.55, 0, 1.45]} ry={0.35} face="focus" pose={{ ra: 1.4, re: 0.7 }} hold={<Magnifier />} keys={[{ f: 3, face: "shock", hop: 0.25, lean: -0.15, pose: { ra: 2.2, la: 1.6, le: 1.2 } }]} />
              <Char3 {...EXPERT} p={[-1.3, 0, -1.4]} ry={0.6} face="neutral" keys={[{ f: 6, face: "shock", hop: 0.25, pose: { la: 2.5, ra: 2.5 } }]} />
            </ShotScene>
          )} />
      ),
    },
    { // 23 the man who fooled the Nazis...
      cue: "The man who fooled", amb: ["water", 0.3], render: (dur) => (
        <ShotScene dur={dur} cam={{ from: [-9.7, 1.9, -1.2], to: [-9.3, 1.9, -3.2], look: [-9.0, 1.7, -8.6], fov: 46 }}>
          <Canal flags walkers={false} />
          <Char3 {...HAN} p={[-9.0, 0, -8.3]} ry={0} face="happy" pose={{ ra: 2.5, raz: 0.3 }} keys={Array.from({ length: 6 }).map((_, k) => ({ f: k * 12, blend: 6, pose: { raz: k % 2 ? 0.6 : 0.2 } }))} />
          <Crowd center={[-9.0, 0, -8.3]} n={9} cheer={false} />
        </ShotScene>
      ),
    },
    { // 24 ...became a national hero - crowd cheers, confetti; then cut back to frame 1 (loop)
      cue: "becomes a national", sfx: [[2, "cheer1.mp3", 0.5], [14, "cheer2.mp3", 0.4], [0, "boom", 0.3]], render: (dur) => (
        <SplitShot dur={dur} split={dur + 1}
          a={(d) => (
            <ShotScene dur={d} cam={{ from: [-9.3, 2.0, -3.6], path: [[-9.5, 2.9, -2.4], [-9.6, 4.0, -1.2]], look: [-9.0, 1.7, -8.6], lookPath: [[-9.0, 1.7, -8.6], [-9.0, 1.8, -8.6]], fov: 46, fovTo: 52 }}>
              <Canal flags walkers={false} />
              <Char3 {...HAN} p={[-9.0, 0, -8.3]} ry={0} face="laugh" talk pose={{ ra: 2.7, la: 2.7, raz: 0.4, laz: 0.4 }} keys={[{ f: 0, hop: 0.2 }, { f: 16, hop: 0.2 }, { f: 32, hop: 0.2 }]} />
              <Crowd center={[-9.0, 0, -8.3]} n={12} />
              <group position={[-9.0, 0, -8.3]}><Confetti /></group>
            </ShotScene>
          )}
          b={(d) => (
            <ShotScene dur={d} cam={{ from: [2.4, 3.8, 6.6], to: [2.35, 3.75, 6.5], look: [0.3, 1.6, -0.8], fov: 52 }}>
              <Studio art={paintArt(0.55)} />
              <Char3 {...HAN} p={HP} ry={-0.85} face="focus" stroke="l" lean={0.08} pose={{ la: 1.5, laz: 0.05, le: 0.5, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />} />
              <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="smug" pose={{ la: 0.5, ra: 0.3 }} hold={<Rifle />} />
              <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="worried" />
              <Char3 {...EXPERT} p={[-0.55, 0, 1.45]} ry={0.35} face="focus" pose={{ ra: 1.4, raz: 0.1, re: 0.7 }} hold={<Magnifier />} />
            </ShotScene>
          )} />
      ),
    },
    { // Goering learns it's fake - then cut back to frame 1 (loop)
      cue: "And Göring?", sfx: [[0, "riser", 0.3]], render: (dur) => (
        <SplitShot dur={dur} split={dur - 8}
          a={(d) => (
            <ShotScene dur={d} cam={{ from: [0.6, 2.3, 3.2], to: [0.3, 2.25, 2.3], look: [0, 2.2, -2.2], fov: 42 }}>
              <Hall />
              <Char3 {...OFFICER} p={[0, 0, -2.2]} ry={0} face="happy" pose={{ la: 1.4, ra: 1.4, laz: -0.4, raz: -0.4, le: 1.0, re: 1.0 }}
                keys={[{ f: Math.round(d * 0.45), face: "shock", hop: 0.2, pose: { la: 2.6, ra: 2.6, laz: 0.5, raz: 0.5, le: 0.2, re: 0.2 }, blend: 4 }]} />
            </ShotScene>
          )}
          b={(d) => (
            <ShotScene dur={d} cam={{ from: [1.9, 2.7, 5.6], to: [1.88, 2.69, 5.57], look: [0.3, 1.6, -0.8], fov: 52 }}>
              <Studio art={paintArt(0.55)} />
              <Char3 {...HAN} p={HP} ry={-0.85} face="focus" stroke="l" lean={0.08} pose={{ la: 1.5, laz: 0.05, le: 0.5, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />} />
              <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="smug" pose={{ la: 0.5, ra: 0.3 }} hold={<Rifle />} />
              <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="worried" />
              <Char3 {...EXPERT} p={[-0.55, 0, 1.45]} ry={0.35} face="focus" pose={{ ra: 1.4, raz: 0.1, re: 0.7 }} hold={<Magnifier />} />
            </ShotScene>
          )} />
      ),
    },
  ],
};

const PressPack2: React.FC = () => {
  const { f } = useShot(); const fl = (k: number) => [0, 10, 18].some((x) => f >= x + k && f < x + k + 3);
  return <>
    <Char3 {...PRESS} p={[1.6, 0, 0.4]} ry={-1.2} face="focus" pose={{ ra: 1.5, la: 1.5, re: 0.8, le: 0.8 }} hold={<Camera35 flash={fl(0)} />} seed={31} />
    <Char3 {...PRESS} body="#4a5a6a" p={[2.3, 0, -0.6]} ry={-1.4} face="shock" pose={{ ra: 1.5, la: 1.5, re: 0.8, le: 0.8 }} hold={<Camera35 flash={fl(1)} />} seed={32} />
  </>;
};
const PressPack: React.FC = () => {
  const { f } = useShot(); const fl = (k: number) => [60, 95, 120].some((x) => f >= x + k && f < x + k + 3);
  return <>
    <Char3 {...PRESS} p={[1.6, 0, 0.4]} ry={-1.2} face="focus" pose={{ ra: 1.5, la: 1.5, re: 0.8, le: 0.8 }} hold={<Camera35 flash={fl(0)} />} seed={31} />
    <Char3 {...PRESS} body="#4a5a6a" p={[2.3, 0, -0.6]} ry={-1.4} face="shock" pose={{ ra: 1.5, la: 1.5, re: 0.8, le: 0.8 }} hold={<Camera35 flash={fl(1)} />} seed={32} />
    <Char3 {...PRESS} body="#6a3a3a" hat="tophat" p={[-2.2, 0, 0.2]} ry={1.1} face="happy" pose={{ ra: 1.5, la: 1.5, re: 0.8, le: 0.8 }} hold={<Camera35 flash={fl(2)} />} seed={33} />
  </>;
};
const TimeLapse: React.FC<{ dur: number }> = ({ dur }) => {
  const Inner: React.FC = () => { const { p } = useShot(); return <Studio art={paintArt(0.1 + ease(p) * 0.9)} />; };
  return (
    <ShotScene dur={dur} cam={{ from: [1.6, 2.3, 5.4], to: [1.2, 2.05, 4.6], look: [0.55, 1.35, -0.5], fov: 50, orbit: 0.3 }}>
      <Inner />
      <Char3 {...HAN} p={HP} ry={-0.85} face="focus" stroke="l" pose={{ la: 1.5, laz: 0.05, le: 0.5, ra: 0.9, raz: 0.3 }} holdL={<Brush />} hold={<Palette />} sweat fidget={2} />
      <Char3 {...BREDIUS} p={[-0.55, 0, 1.45]} ry={0.35} face="focus" pose={{ ra: 1.4, re: 0.7 }} hold={<Magnifier />} lean={0.2} />
      <Char3 {...EXPERT} p={[-1.3, 0, -1.4]} ry={0.6} face="worried" pose={{ ra: 1.1, re: 1.5 }} />
      <Char3 {...GUARD_BIG} p={[2.35, 0, -2.2]} ry={-0.45} face="worried" pose={{ la: 0.5, ra: 0.3 }} hold={<Rifle />} />
      <Char3 {...GUARD_THIN} p={[1.35, 0, -3.0]} ry={-0.2} face="shock" />
    </ShotScene>
  );
};
const SigningStudio2: React.FC = () => { const { p } = useShot(); return <Studio art={masterpiece("emmaus", 1, "J. Ver" + "meer".slice(0, Math.floor(ease(p * 1.3) * 4)))} />; };

export default forgerV3;
