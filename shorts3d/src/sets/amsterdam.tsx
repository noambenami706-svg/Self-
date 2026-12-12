// Amsterdam canal (1945): gabled canal houses, quay walls, water, trees, bikes, boats, passers-by.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useShot, V3, rng } from "../kit";
import { Env, Model, pbr } from "../assets";
import { Char3, Stick, TBall, TBox, paint } from "../toon";

const BRICKS = [["red_brick_03", "#ffffff"], ["dark_brick_wall", "#ffffff"], ["red_brick_03", "#e7b38f"], ["dark_brick_wall", "#d9c2a8"], ["red_brick_03", "#c98c6a"]] as const;
const TRIM = ["#f4f1e8", "#f4f1e8", "#2f5d3a", "#f4f1e8", "#1f3b5c"];

/** house outline (facade in x/y, extruded along -z) with a classic Amsterdam gable */
const gableShape = (w: number, h: number, kind: number) => {
  const s = new THREE.Shape(); const hw = w / 2; s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, h);
  if (kind === 0) { // step gable: symmetric staircase up to a little top block
    const steps = 3, sh = 0.75, sw = (hw * 0.7) / steps; const pts: [number, number][] = [];
    for (let i = 0; i < steps; i++) { const x = hw - i * sw; pts.push([x, h + (i + 1) * sh], [x - sw, h + (i + 1) * sh]); }
    const xt = hw - steps * sw; pts.push([xt, h + steps * sh + 0.8]);
    for (const [x, y] of pts) s.lineTo(x, y);
    for (const [x, y] of [...pts].reverse()) s.lineTo(-x, y);
    s.lineTo(-hw, h);
  } else if (kind === 1) { // bell gable
    s.quadraticCurveTo(hw, h + 0.8, hw * 0.45, h + 1.4); s.quadraticCurveTo(hw * 0.4, h + 2.6, 0, h + 2.8); s.quadraticCurveTo(-hw * 0.4, h + 2.6, -hw * 0.45, h + 1.4); s.quadraticCurveTo(-hw, h + 0.8, -hw, h);
  } else { // neck gable
    s.lineTo(hw * 0.4, h + 0.5); s.lineTo(hw * 0.4, h + 2.4); s.lineTo(0, h + 3.0); s.lineTo(-hw * 0.4, h + 2.4); s.lineTo(-hw * 0.4, h + 0.5); s.lineTo(-hw, h);
  }
  s.closePath(); return s;
};

const windowGlass = new THREE.MeshStandardMaterial({ color: "#2b3f5c", roughness: 0.08, metalness: 0.7, envMapIntensity: 1.6 });
const litGlass = new THREE.MeshStandardMaterial({ color: "#ffd99a", emissive: "#ffb85a", emissiveIntensity: 0.6, roughness: 0.3 });

const House: React.FC<{ p: V3; ry: number; w: number; h: number; d?: number; seed: number }> = ({ p, ry, w, h, d = 7, seed }) => {
  const r = rng(Math.abs(seed * 13 + 7) + 1); const kind = Math.floor(r() * 3); const [tex, tint] = BRICKS[Math.floor(r() * BRICKS.length)]; const trim = TRIM[Math.floor(r() * TRIM.length)];
  const geo = useMemo(() => { const g = new THREE.ExtrudeGeometry(gableShape(w, h, kind), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d); return g; }, [w, h, kind, d]);
  const mat = useMemo(() => { const m = pbr(tex as any, [1, 1], tint).clone(); for (const k of ["map", "normalMap", "roughnessMap"] as const) { const t = (m as any)[k]; if (t) { const c = t.clone(); c.repeat.set(0.45, 0.45); c.needsUpdate = true; (m as any)[k] = c; } } return m; }, [tex, tint]);
  const floors = Math.floor((h - 0.6) / 3.1); const cols = w > 4.4 ? 3 : 2; const lit = (fl: number, c: number) => ((seed * 7 + fl * 3 + c) % 5) === 0;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      {Array.from({ length: floors }).map((_, fl) => Array.from({ length: cols }).map((__, c) => {
        const x = (c - (cols - 1) / 2) * (w / cols) * 0.95, y = 1.9 + fl * 3.1 + (fl === 0 ? 0 : 0.2), ww = 0.95, wh = fl === 0 ? 2.0 : 1.75;
        if (fl === 0 && c === 0) return <group key={fl + "-" + c}>
          <TBox p={[x, 1.1, 0.06]} s={[1.0, 2.2, 0.1]} c={trim} line={0.015} /><TBox p={[x, 1.1, 0.1]} s={[0.8, 2.0, 0.06]} c="#5a2f1a" line={0.01} />
          <TBox p={[x, 0.12, 0.45]} s={[1.3, 0.24, 0.8]} c="#9a948a" line={0.01} /></group>;
        return <group key={fl + "-" + c} position={[x, y, 0]}>
          <mesh position={[0, 0, 0.02]} castShadow><boxGeometry args={[ww + 0.18, wh + 0.18, 0.12]} /><meshStandardMaterial color={trim} roughness={0.6} /></mesh>
          <mesh position={[0, 0, 0.09]} material={lit(fl, c) ? litGlass : windowGlass}><planeGeometry args={[ww, wh]} /></mesh>
          <mesh position={[0, 0, 0.1]}><boxGeometry args={[0.05, wh, 0.03]} /><meshStandardMaterial color={trim} /></mesh>
          <mesh position={[0, wh * 0.15, 0.1]}><boxGeometry args={[ww, 0.05, 0.03]} /><meshStandardMaterial color={trim} /></mesh>
          <mesh position={[0, -wh / 2 - 0.12, 0.12]} castShadow><boxGeometry args={[ww + 0.3, 0.08, 0.2]} /><meshStandardMaterial color="#d8d2c4" /></mesh>
        </group>;
      }))}
      {/* hoist beam under the gable - every Amsterdam canal house has one */}
      <TBox p={[0, h + 1.2, 0.5]} s={[0.12, 0.12, 1.0]} c="#3a2a1e" line={0.012} />
      <Stick a={[0, h + 1.15, 0.95]} b={[0, h - 0.2, 0.95]} w={0.012} c="#222" />
      <mesh position={[0, h + 0.5, 0.05]}><planeGeometry args={[0.7, 0.9]} /><meshStandardMaterial color={trim} /></mesh>
    </group>
  );
};

const LeafTree: React.FC<{ p: V3; s?: number; seed: number }> = ({ p, s = 1, seed }) => {
  const r = rng(Math.abs(seed * 31 + 3) + 1); const { t } = useShot();
  const blobs = useMemo(() => Array.from({ length: 9 }).map(() => ({ p: [(r() - 0.5) * 2.6, 4.2 + r() * 2.2, (r() - 0.5) * 2.6] as V3, s: 1.0 + r() * 0.8, c: ["#4f8a3a", "#5f9c40", "#3f7a33", "#6aa648"][Math.floor(r() * 4)] })), [seed]);
  return (
    <group position={p} scale={s} rotation={[0, 0, Math.sin(t * 0.8 + seed) * 0.01]}>
      <mesh position={[0, 2.2, 0]} castShadow><cylinderGeometry args={[0.18, 0.28, 4.4, 8]} /><meshStandardMaterial color="#5a4632" roughness={1} /></mesh>
      <Stick a={[0, 3.6, 0]} b={[0.9, 4.8, 0.3]} w={0.09} c="#5a4632" /><Stick a={[0, 3.4, 0]} b={[-0.8, 4.6, -0.4]} w={0.09} c="#5a4632" />
      {blobs.map((b, i) => <mesh key={i} position={b.p} scale={b.s} castShadow receiveShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={b.c} roughness={0.9} flatShading /></mesh>)}
    </group>
  );
};

const Bike: React.FC<{ p: V3; ry?: number; c?: string }> = ({ p, ry = 0, c = "#1d1d22" }) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[-0.55, 0.55].map((x) => <mesh key={x} position={[x, 0.36, 0]}><torusGeometry args={[0.34, 0.03, 6, 20]} /><meshStandardMaterial color="#111" /></mesh>)}
    <Stick a={[-0.55, 0.36, 0]} b={[0, 0.75, 0]} w={0.025} c={c} /><Stick a={[0.55, 0.36, 0]} b={[0.4, 0.95, 0]} w={0.025} c={c} /><Stick a={[0, 0.75, 0]} b={[0.4, 0.8, 0]} w={0.025} c={c} />
    <Stick a={[-0.55, 0.36, 0]} b={[0.05, 0.36, 0]} w={0.02} c={c} /><Stick a={[0.05, 0.36, 0]} b={[0, 0.75, 0]} w={0.02} c={c} />
    <TBox p={[-0.02, 0.86, 0]} s={[0.22, 0.05, 0.1]} c="#3a2a1e" line={0.008} /><Stick a={[0.4, 0.95, -0.22]} b={[0.4, 0.95, 0.22]} w={0.02} c={c} />
  </group>
);

const Boat: React.FC<{ p: V3; c: string; speed?: number; seed: number }> = ({ p, c, speed = 0.6, seed }) => {
  const { t } = useShot(); const z = p[2] - t * speed;
  return (
    <group position={[p[0], p[1] + Math.sin(t * 2 + seed) * 0.04, z]} rotation={[Math.sin(t * 1.6 + seed) * 0.02, 0, 0]}>
      <mesh scale={[1, 0.5, 3]} castShadow><sphereGeometry args={[0.8, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshStandardMaterial color={c} roughness={0.5} side={THREE.DoubleSide} /></mesh>
      <TBox p={[0, 0.05, 0]} s={[1.5, 0.1, 4.6]} c="#8a5a2b" line={0.015} />
      <TBox p={[0, 0.45, -0.6]} s={[0.9, 0.7, 1.2]} c="#f1ebd8" line={0.015} />
      <mesh position={[0, 0.02, 2.6 + 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.6, 2.4]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.25} /></mesh>
    </group>
  );
};

const waterNormal = (() => { let tx: THREE.Texture | null = null; return () => {
  if (tx) return tx; const cv = document.createElement("canvas"); cv.width = cv.height = 256; const g = cv.getContext("2d")!; const r = rng(5);
  g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { const x = r() * 256, y = r() * 256, rr = 4 + r() * 14; const gr = g.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 1, x, y, rr); gr.addColorStop(0, "rgb(160,160,255)"); gr.addColorStop(1, "rgba(100,100,255,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rr * 2, rr, 0, 0, 7); g.fill(); }
  tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(6, 30); return tx; }; })();

const dutchFlag = () => paint("nlflag", 96, 64, (g, w, h) => { g.fillStyle = "#ae1c28"; g.fillRect(0, 0, w, h / 3); g.fillStyle = "#ffffff"; g.fillRect(0, h / 3, w, h / 3); g.fillStyle = "#21468b"; g.fillRect(0, 2 * h / 3, w, h / 3); });
const Flags: React.FC<{ t: number }> = ({ t }) => {
  const tex = dutchFlag(); const cols = ["#ff7a00", "#ffffff", "#ff7a00", "#ae1c28", "#21468b"];
  return <>
    {[-1, 1].map((sd) => Array.from({ length: 9 }).map((_, i) => { const z = 14 - i * 8.5 + (sd > 0 ? 3 : 0), y = 5.2 + (i % 3) * 1.6;
      return <group key={sd + "f" + i} position={[sd * 11.4, y, z]} rotation={[0, 0, sd * 0.6]}>
        <Stick a={[0, 0, 0]} b={[-sd * 0.0, 2.0, 0]} w={0.04} c="#e8e2d0" />
        <mesh position={[0, 1.55, 0.6]} rotation={[0, Math.PI / 2 + Math.sin(t * 3 + i) * 0.15, Math.sin(t * 4 + i) * 0.05]}><planeGeometry args={[1.2, 0.8, 8, 1]} /><meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.8} /></mesh>
      </group>; }))}
    {Array.from({ length: 5 }).map((_, k) => { const z = 8 - k * 14; return <group key={"bn" + k}>
      {Array.from({ length: 22 }).map((__, j) => { const x = -10.5 + j * 1.0, sag = 7.2 - 1.6 * Math.sin((j / 21) * Math.PI);
        return <mesh key={j} position={[x, sag, z]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.28, 0.5, 3]} /><meshStandardMaterial color={cols[j % 5]} side={THREE.DoubleSide} /></mesh>; })}</group>; })}
  </>;
};

export const Canal: React.FC<{ walkers?: boolean; flags?: boolean }> = ({ walkers = true, flags = false }) => {
  const { t } = useShot();
  const nm = waterNormal(); nm.offset.set(t * 0.01, -t * 0.03);
  const houses = useMemo(() => { const out: { p: V3; ry: number; w: number; h: number; seed: number }[] = [];
    for (const side of [-1, 1]) { let z = 20; let k = 0; while (z > -90) { const r = rng(side * 100 + k + 209); const w = 3.8 + r() * 1.8; const h = 9 + Math.floor(r() * 3) * 3.1; out.push({ p: [side * 11.5, 0, z - w / 2], ry: -side * Math.PI / 2, w, h, seed: side * 50 + k }); z -= w + 0.05; k++; } }
    return out; }, []);
  return (
    <>
      <Env id="kloofendal_48d_partly_cloudy_puresky" background intensity={0.9} rot={1.2} />
      <directionalLight position={[30, 40, 20]} intensity={2.6} color="#fff1d6" castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096}
        shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-camera-far={140} shadow-bias={-0.0005} />
      <hemisphereLight args={["#cfe6ff", "#7a6a50", 0.5]} />
      <fog attach="fog" args={["#cfe0ef", 45, 140]} />
      {/* water + quay walls + streets */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.3, -35]} receiveShadow><planeGeometry args={[13, 160]} /><meshStandardMaterial color="#2d5560" roughness={0.12} metalness={0.35} normalMap={nm} normalScale={new THREE.Vector2(0.6, 0.6)} envMapIntensity={1.4} /></mesh>
      {[-1, 1].map((sd) => <group key={sd}>
        <mesh position={[sd * 6.5, -0.65, -35]} rotation={[0, sd * -Math.PI / 2, 0]} receiveShadow material={pbr("dark_brick_wall", [40, 0.6])}><planeGeometry args={[160, 1.3]} /></mesh>
        <TBox p={[sd * 6.65, 0.05, -35]} s={[0.4, 0.12, 160]} c="#bdb6a8" line={0} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[sd * 9.1, 0, -35]} receiveShadow material={pbr("cobblestone_floor_01", [2.5, 50])}><planeGeometry args={[5, 160]} /></mesh>
        {Array.from({ length: 12 }).map((_, i) => <LeafTree key={i} p={[sd * 7.6, 0, 16 - i * 9]} s={0.62 + ((i * 7) % 3) * 0.06} seed={i + (sd > 0 ? 40 : 0)} />)}
        {Array.from({ length: 8 }).map((_, i) => <group key={"l" + i} position={[sd * 7.0, 0, 12.5 - i * 14]}><Stick a={[0, 0, 0]} b={[0, 3.6, 0]} w={0.06} c="#22262a" /><TBall p={[0, 3.75, 0]} r={0.2} c="#fff1c8" s={[1, 1.3, 1]} line={0.015} /></group>)}
        {Array.from({ length: 6 }).map((_, i) => <Bike key={"b" + i} p={[sd * 7.0, 0, 9 - i * 13 + (sd > 0 ? 4 : 0)]} ry={Math.PI / 2 + (i % 2) * 0.3} c={["#1d1d22", "#7a1d1d", "#1d3a7a"][i % 3]} />)}
      </group>)}
      {houses.map((h, i) => <House key={i} {...h} />)}
      {flags && <Flags t={t} />}
      {/* bridge at the far end */}
      <group position={[0, 0, -62]}>
        <mesh castShadow receiveShadow material={pbr("red_brick_03", [6, 1])}><boxGeometry args={[14, 1.0, 5]} /></mesh>
        <mesh position={[0, -0.9, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[3.2, 3.2, 5.1, 24, 1, true, Math.PI / 2, Math.PI]} /><meshStandardMaterial color="#1a2a30" side={THREE.DoubleSide} /></mesh>
        <TBox p={[0, 0.9, 2.4]} s={[14, 0.8, 0.2]} c="#2b2b30" line={0.015} /><TBox p={[0, 0.9, -2.4]} s={[14, 0.8, 0.2]} c="#2b2b30" line={0.015} />
      </group>
      <Boat p={[-2.2, -1.2, 10]} c="#7a1d1d" seed={1} speed={0.9} />
      <Boat p={[2.5, -1.2, -25]} c="#1d4a7a" seed={2} speed={-0.5} />
      <Model id="painted_wooden_bench" p={[8.3, 0, -3]} r={[0, -Math.PI / 2, 0]} fit={1.7} />
      {walkers && <>
        <Char3 p={[8.6, 0, 6 - t * 1.6]} ry={Math.PI} walk={1} body="#7a4a2e" hat="bowler" hatC="#2a1e16" seed={11} buttons="#2a1e16" />
        <Char3 p={[9.4, 0, -12 + t * 1.4]} ry={0} walk={1} body="#a33b55" hair="#6b3a1e" seed={12} />
        <Char3 p={[-8.8, 0, 2 - t * 1.2]} ry={Math.PI} walk={1} body="#2b3f7a" hat="police" hatC="#1b2550" seed={13} buttons="#f3c43a" badge />
        <Char3 p={[-9.6, 0, -18 + t * 1.5]} ry={0} walk={1} body="#3c6b4a" hat="beret" hatC="#1d1d22" seed={14} />
        <Char3 p={[8.1, 0, -6]} ry={-Math.PI / 2} body="#d9cfb8" hat="bowler" hatC="#3a2a1e" face="happy" seed={15} talk />
      </>}
    </>
  );
};
