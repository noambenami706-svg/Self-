// Toon kit v2: cel-shaded meshes with ink outlines, real 3D round-head characters,
// painted textures (brick, planks, marble, clouds) - built to RULES.md 16-28.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useShot, V3, rng, ease } from "./kit";

// ---------------------------------------------------------------- materials
let grad: THREE.DataTexture | null = null;
const gradient = () => {
  if (grad) return grad;
  const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  grad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true; return grad;
};
const matCache: Record<string, THREE.Material> = {};
export const toonMat = (c: string, map?: THREE.Texture, emissive?: string, ei = 0) => {
  const k = c + (map ? map.uuid : "") + (emissive ?? "") + ei;
  if (!matCache[k]) matCache[k] = new THREE.MeshToonMaterial({ color: c, map: map ?? null, gradientMap: gradient(), emissive: emissive ?? "#000", emissiveIntensity: ei });
  return matCache[k];
};
const INK = new THREE.MeshBasicMaterial({ color: "#15131a", side: THREE.BackSide });

/** Mesh + ink outline (inverted hull). `geo` is a three geometry element. */
export const T: React.FC<{ p?: V3; r?: V3; s?: V3 | number; c: string; map?: THREE.Texture; line?: number; children: React.ReactElement; emissive?: string; ei?: number; noShadow?: boolean }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, c, map, line = 0.035, children, emissive, ei, noShadow }) => {
  const sc: V3 = typeof s === "number" ? [s, s, s] : s;
  return (
    <group position={p} rotation={r} scale={sc}>
      <mesh castShadow={!noShadow} receiveShadow material={toonMat(c, map, emissive, ei)}>{children}</mesh>
      {line > 0 && <mesh material={INK} scale={[1 + line / Math.max(0.05, sc[0] * 0.5), 1 + line / Math.max(0.05, sc[1] * 0.5), 1 + line / Math.max(0.05, sc[2] * 0.5)]}>{children}</mesh>}
    </group>
  );
};
export const TBox: React.FC<{ p: V3; s: V3; c: string; r?: V3; map?: THREE.Texture; line?: number }> = ({ p, s, c, r, map, line = 0.025 }) => (
  <group position={p} rotation={r ?? [0, 0, 0]}>
    <mesh castShadow receiveShadow material={toonMat(c, map)}><boxGeometry args={s} /></mesh>
    {line > 0 && <mesh material={INK}><boxGeometry args={[s[0] + line * 2, s[1] + line * 2, s[2] + line * 2]} /></mesh>}
  </group>
);
export const TCyl: React.FC<{ p: V3; rt: number; rb?: number; h: number; c: string; r?: V3; seg?: number; line?: number; map?: THREE.Texture }> = ({ p, rt, rb, h, c, r, seg = 18, line = 0.02, map }) => (
  <group position={p} rotation={r ?? [0, 0, 0]}>
    <mesh castShadow receiveShadow material={toonMat(c, map)}><cylinderGeometry args={[rt, rb ?? rt, h, seg]} /></mesh>
    {line > 0 && <mesh material={INK}><cylinderGeometry args={[rt + line, (rb ?? rt) + line, h + line * 2, seg]} /></mesh>}
  </group>
);
export const TBall: React.FC<{ p: V3; r: number; c: string; s?: V3; line?: number; emissive?: string; ei?: number }> = ({ p, r, c, s = [1, 1, 1], line = 0.02, emissive, ei }) => (
  <group position={p} scale={s}>
    <mesh castShadow receiveShadow material={toonMat(c, undefined, emissive, ei)}><sphereGeometry args={[r, 24, 16]} /></mesh>
    {line > 0 && <mesh material={INK}><sphereGeometry args={[r + line, 24, 16]} /></mesh>}
  </group>
);
/** ink stick between two points (limbs, bars, easel legs) */
export const Stick: React.FC<{ a: V3; b: V3; w?: number; c?: string }> = ({ a, b, w = 0.035, c = "#15131a" }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb); const mid = va.clone().add(vb).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return <mesh position={mid} quaternion={q} castShadow material={c === "#15131a" ? INKF : toonMat(c)}><cylinderGeometry args={[w, w, len, 8]} /></mesh>;
};
const INKF = new THREE.MeshBasicMaterial({ color: "#15131a" });

// ---------------------------------------------------------------- painted textures
const texCache: Record<string, THREE.CanvasTexture> = {};
export const paint = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat: [number, number] = [1, 1]) => {
  if (!texCache[key]) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!, w, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); texCache[key] = t;
  }
  return texCache[key];
};
const speckle = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number, seed = 1) => {
  const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`; const s = 1 + r() * 4; g.fillRect(r() * w, r() * h, s, s); }
};
export const brickTex = (base = "#c8643f", mortar = "#e9d6bd", rep: [number, number] = [3, 3]) => paint("brick" + base + rep, 512, 512, (g, w, h) => {
  g.fillStyle = mortar; g.fillRect(0, 0, w, h); const r = rng(5); const bh = 64, bw = 128;
  for (let y = 0; y < h; y += bh) for (let x = -bw; x < w; x += bw) {
    const ox = (y / bh) % 2 ? bw / 2 : 0; const c = new THREE.Color(base).offsetHSL(0, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12);
    g.fillStyle = "#" + c.getHexString(); g.fillRect(x + ox + 5, y + 5, bw - 10, bh - 10);
  }
  speckle(g, w, h, 4000, 0.18, 2);
}, rep);
export const plankTex = (base = "#b07a45", rep: [number, number] = [4, 4]) => paint("plank" + base + rep, 512, 512, (g, w, h) => {
  const r = rng(9); const pw = 64;
  for (let x = 0; x < w; x += pw) {
    const c = new THREE.Color(base).offsetHSL(0, 0, (r() - 0.5) * 0.1); g.fillStyle = "#" + c.getHexString(); g.fillRect(x, 0, pw, h);
    g.strokeStyle = "rgba(60,30,10,0.25)"; g.lineWidth = 2;
    for (let k = 0; k < 6; k++) { g.beginPath(); const xx = x + 6 + r() * (pw - 12); g.moveTo(xx, 0); g.bezierCurveTo(xx + 8, h * 0.3, xx - 8, h * 0.6, xx + 3, h); g.stroke(); }
    g.fillStyle = "rgba(40,20,5,0.7)"; g.fillRect(x, 0, 3, h); const cut = r() * h; g.fillRect(x, cut, pw, 3);
  }
  speckle(g, w, h, 2500, 0.12, 3);
}, rep);
export const marbleTex = (a = "#f1ece2", b = "#2a2a33", rep: [number, number] = [6, 6]) => paint("marble" + a + b + rep, 256, 256, (g, w, h) => {
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? b : a; g.fillRect(x * w / 2, y * h / 2, w / 2, h / 2); }
  g.strokeStyle = "rgba(128,128,140,0.35)"; g.lineWidth = 1.5; const r = rng(4);
  for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(r() * w, r() * h); for (let s = 0; s < 4; s++) g.lineTo(r() * w, r() * h); g.stroke(); }
}, rep);
export const wallpaperTex = (base = "#8e1f2b", pat = "#c99a3a", rep: [number, number] = [5, 3]) => paint("wp" + base + pat + rep, 256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = pat; g.globalAlpha = 0.5;
  for (const [x, y] of [[64, 64], [192, 192], [192, 64 - 64], [64, 192 + 0]] as [number, number][]) {
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const rr = i % 2 ? 14 : 32; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill();
  }
  g.globalAlpha = 1; g.fillStyle = "rgba(0,0,0,0.15)"; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
}, rep);
export const plasterTex = (base = "#e9dcc0", rep: [number, number] = [2, 2]) => paint("plaster" + base + rep, 256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, 3000, 0.1, 7);
  const r = rng(8); g.fillStyle = "rgba(120,90,50,0.08)"; for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(r() * w, r() * h, 10 + r() * 30, 0, 7); g.fill(); }
}, rep);

// ---------------------------------------------------------------- sky with painted clouds (never empty, never black)
export const CloudSky: React.FC<{ top?: string; bottom?: string; night?: boolean }> = ({ top = "#3f8fe8", bottom = "#cfe8ff", night }) => {
  const tex = useMemo(() => paint("sky" + top + bottom + night, 2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h * 0.55); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(night ? 31 : 12);
    if (night) { for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,240,${0.4 + r() * 0.6})`; g.beginPath(); g.arc(r() * w, r() * h * 0.45, r() * 2.2, 0, 7); g.fill(); }
      g.fillStyle = "#fff6d0"; g.shadowColor = "#fff6d0"; g.shadowBlur = 60; g.beginPath(); g.arc(w * 0.62, h * 0.18, 46, 0, 7); g.fill(); g.shadowBlur = 0; }
    for (let i = 0; i < 26; i++) {
      const cx = r() * w, cy = h * (0.12 + r() * 0.3), s = 40 + r() * 70;
      for (let k = 0; k < 7; k++) {
        const x = cx + (k - 3) * s * 0.55 + r() * 20, y = cy - Math.sin((k / 6) * Math.PI) * s * 0.5;
        g.fillStyle = night ? "rgba(90,110,170,0.55)" : "rgba(255,255,255,0.95)"; g.beginPath(); g.arc(x, y, s * (0.5 + r() * 0.35), 0, 7); g.fill();
        g.fillStyle = night ? "rgba(40,50,100,0.3)" : "rgba(170,195,230,0.45)"; g.beginPath(); g.ellipse(x, y + s * 0.35, s * 0.6, s * 0.18, 0, 0, 7); g.fill();
      }
    }
  }), [top, bottom, night]);
  const { cam } = useShot();
  return <mesh position={cam} renderOrder={-10}><sphereGeometry args={[500, 32, 16]} /><meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} /></mesh>;
};

export const ToonLights: React.FC<{ sun?: V3; sunC?: string; sunI?: number; amb?: number; skyC?: string; gnd?: string; area?: number }> = ({ sun = [6, 12, 8], sunC = "#fff3dc", sunI = 2.4, amb = 1.5, skyC = "#dff0ff", gnd = "#b49a78", area = 14 }) => (
  <>
    <hemisphereLight args={[skyC, gnd, amb]} />
    <directionalLight position={sun} intensity={sunI} color={sunC} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0008}
      shadow-camera-left={-area} shadow-camera-right={area} shadow-camera-top={area} shadow-camera-bottom={-area} shadow-camera-far={80} />
  </>
);

// ---------------------------------------------------------------- characters
export type Face = "neutral" | "smug" | "shock" | "angry" | "happy" | "laugh" | "worried" | "focus" | "sly" | "ko";
const faceTex = (expr: Face, talk: boolean, blink: boolean, stache: string | undefined, glasses: boolean, red: boolean) =>
  paint(`face-${expr}-${talk}-${blink}-${stache}-${glasses}-${red}`, 512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const cx = w / 2; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#15131a"; g.fillStyle = "#15131a";
    if (red) { const gr = g.createRadialGradient(cx, h * 0.5, 20, cx, h * 0.5, 240); gr.addColorStop(0, "rgba(230,40,40,0.7)"); gr.addColorStop(1, "rgba(230,40,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#15131a"; }
    const ex = 52, ey = h * 0.42;
    // brows
    g.lineWidth = 9;
    const brow = (s: number) => {
      g.beginPath();
      if (expr === "angry" || expr === "focus") { g.moveTo(cx + s * (ex + 26), ey - 40); g.lineTo(cx + s * (ex - 22), ey - 22); }
      else if (expr === "worried" || expr === "shock") { g.moveTo(cx + s * (ex + 24), ey - 30); g.lineTo(cx + s * (ex - 20), ey - 46); }
      else if (expr === "smug" || expr === "sly") { s > 0 ? (g.moveTo(cx + ex + 24, ey - 46), g.lineTo(cx + ex - 22, ey - 34)) : (g.moveTo(cx - ex - 24, ey - 30), g.lineTo(cx - ex + 22, ey - 30)); }
      else { g.moveTo(cx + s * (ex + 22), ey - 36); g.quadraticCurveTo(cx + s * ex, ey - 46, cx + s * (ex - 22), ey - 36); }
      g.stroke();
    };
    brow(-1); brow(1);
    // eyes
    const eye = (s: number) => {
      const x = cx + s * ex;
      if (expr === "ko") { g.lineWidth = 9; g.beginPath(); g.moveTo(x - 14, ey - 14); g.lineTo(x + 14, ey + 14); g.moveTo(x + 14, ey - 14); g.lineTo(x - 14, ey + 14); g.stroke(); return; }
      if (blink || expr === "laugh" || expr === "happy") { g.lineWidth = 8; g.beginPath(); g.arc(x, ey + 8, 14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); return; }
      if (expr === "shock") { g.fillStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.arc(x, ey, 22, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#15131a"; g.beginPath(); g.arc(x, ey, 8, 0, 7); g.fill(); return; }
      if (expr === "smug" || expr === "sly" || expr === "focus") { g.beginPath(); g.ellipse(x, ey + 2, 10, 9, 0, 0, 7); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(x - 18, ey - 6); g.lineTo(x + 18, ey - 6); g.stroke(); return; }
      g.beginPath(); g.ellipse(x, ey, 10, 13, 0, 0, 7); g.fill();
    };
    eye(-1); eye(1);
    // mouth
    const my = h * 0.74; g.lineWidth = 8;
    if (talk || expr === "shock" || expr === "laugh") {
      const ow = expr === "shock" ? 24 : expr === "laugh" ? 46 : 28, oh = expr === "shock" ? 30 : expr === "laugh" ? 30 : 16;
      g.fillStyle = "#3a1018"; g.beginPath();
      if (expr === "laugh") { g.moveTo(cx - ow, my - 8); g.quadraticCurveTo(cx, my + oh * 1.6, cx + ow, my - 8); g.closePath(); } else g.ellipse(cx, my, ow, oh, 0, 0, 7);
      g.fill(); g.stroke(); g.fillStyle = "#e8566a"; g.beginPath(); g.ellipse(cx, my + oh * 0.45, ow * 0.55, oh * 0.35, 0, 0, 7); g.fill();
    } else if (expr === "smug" || expr === "sly") { g.beginPath(); g.moveTo(cx - 34, my + 2); g.quadraticCurveTo(cx + 6, my + 12, cx + 38, my - 14); g.stroke(); }
    else if (expr === "happy") { g.beginPath(); g.arc(cx, my - 18, 34, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
    else if (expr === "ko") { g.beginPath(); g.moveTo(cx - 30, my); for (let i = 1; i <= 6; i++) g.lineTo(cx - 30 + i * 10, my + (i % 2 ? -7 : 7)); g.stroke(); }
    else if (expr === "angry" || expr === "worried") { g.beginPath(); g.arc(cx, my + 22, 28, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
    else { g.beginPath(); g.moveTo(cx - 22, my); g.lineTo(cx + 22, my); g.stroke(); }
    if (stache && stache.startsWith("sq")) { g.fillStyle = stache.slice(2); g.fillRect(cx - 17, my - 40, 34, 24); }
    else if (stache) { g.fillStyle = stache; g.beginPath(); g.moveTo(cx, my - 26); g.bezierCurveTo(cx - 30, my - 40, cx - 70, my - 24, cx - 78, my - 6); g.bezierCurveTo(cx - 50, my - 18, cx - 20, my - 10, cx, my - 18);
      g.bezierCurveTo(cx + 20, my - 10, cx + 50, my - 18, cx + 78, my - 6); g.bezierCurveTo(cx + 70, my - 24, cx + 30, my - 40, cx, my - 26); g.fill(); }
    if (glasses) { g.lineWidth = 6; g.strokeStyle = "#15131a"; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, 30, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - ex + 30, ey); g.lineTo(cx + ex - 30, ey); g.stroke(); }
  });

export type Hat = "none" | "beret" | "police" | "officer" | "helmet" | "bowler" | "judge" | "tophat" | "apron";
export type Pose = { la?: number; ra?: number; laz?: number; raz?: number; le?: number; re?: number }; // arm angles: forward / sideways / elbow bend
/** A keyframe, in shot-local frames. Values hold until the next key; numbers blend over `blend` frames with a little overshoot. */
export type Key = { f: number; pose?: Pose; face?: Face; ry?: number; head?: number; p?: V3; lean?: number; hop?: number; talk?: boolean; blend?: number };
export type CharSpec = {
  p: V3; ry?: number; s?: number; body?: string; body2?: string; hat?: Hat; hatC?: string; face?: Face; talk?: boolean; stache?: string;
  glasses?: boolean; red?: boolean; fat?: number; tall?: number; pose?: Pose; hold?: React.ReactNode; holdL?: React.ReactNode; walk?: number; sweat?: boolean; seed?: number; hair?: string;
  keys?: Key[]; stroke?: "l" | "r"; head?: number; lean?: number; fidget?: number;
  beard?: string; buttons?: string; tie?: string; badge?: boolean; medals?: boolean; epaulettes?: string; collar?: string; splats?: boolean; sash?: string;
};
const backOut = (x: number) => { x = Math.max(0, Math.min(1, x)); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
type St = { pose: Required<Pose>; ry: number; head: number; p: V3; lean: number; face: Face; talk: boolean };
const mix = (a: St, b: St, k: number): St => {
  const L = (x: number, y: number) => x + (y - x) * k;
  const pose = {} as Required<Pose>; for (const n of Object.keys(a.pose) as (keyof Pose)[]) pose[n] = L(a.pose[n], b.pose[n]);
  return { pose, ry: L(a.ry, b.ry), head: L(a.head, b.head), p: [L(a.p[0], b.p[0]), L(a.p[1], b.p[1]), L(a.p[2], b.p[2])], lean: L(a.lean, b.lean), face: k > 0.15 ? b.face : a.face, talk: b.talk };
};
const resolve = (base: St, keys: Key[] | undefined, f: number): { st: St; hop: number } => {
  if (!keys || !keys.length) return { st: base, hop: 0 };
  const ks = [...keys].sort((x, y) => x.f - y.f); let prev = base, cur = base, hop = 0;
  for (const k of ks) {
    if (k.f > f) break;
    prev = cur;
    cur = { pose: { ...cur.pose, ...(k.pose ?? {}) } as Required<Pose>, ry: k.ry ?? cur.ry, head: k.head ?? cur.head, p: k.p ?? cur.p, lean: k.lean ?? cur.lean, face: k.face ?? cur.face, talk: k.talk ?? cur.talk };
    const dt = f - k.f; const bl = k.blend ?? 6;
    if (dt < bl) cur = mix(prev, cur, backOut(dt / bl));
    if (k.hop) { const hk = dt / 9; if (hk < 1) hop = Math.sin(hk * Math.PI) * k.hop; }
  }
  return { st: cur, hop };
};

/** Rick-style character: white round head with drawn face, costume torso, thin ink limbs with elbows. ~2.1 units tall at s=1. */
export const Char3: React.FC<CharSpec> = ({ p, ry = 0, s = 1, body = "#2d3e75", body2, hat = "none", hatC = "#1d2340", face = "neutral", talk = false, stache, glasses, red, fat = 1, tall = 1, pose = {}, hold, holdL, walk = 0, sweat, seed = 0, hair, keys, stroke, head = 0, lean = 0, fidget = 1, beard, buttons, tie, badge, medals, epaulettes, collar, splats, sash }) => {
  const { t, f } = useShot();
  const base: St = { pose: { la: 0.15, ra: 0.15, laz: 0.18, raz: 0.18, le: 0.35, re: 0.35, ...pose }, ry, head, p, lean, face, talk };
  const { st, hop } = resolve(base, keys, f);
  const P = st.pose;
  const blink = (t * 1.0 + seed * 0.37) % 3.1 < 0.11;
  const mouthOpen = st.talk ? Math.sin(t * 22 + seed) > -0.1 : false;
  const ftex = faceTex(st.face, mouthOpen, blink, stache, !!glasses, !!red);
  const legL = 0.62 * tall, torsoH = 0.72 * tall, tw = 0.29 * fat;
  const hipY = legL, shY = legL + torsoH * 0.85, headY = legL + torsoH + 0.42;
  const sw = walk ? Math.sin(t * 9 + seed) * 0.5 : 0;
  const bob = walk ? Math.abs(Math.sin(t * 9 + seed)) * 0.05 : Math.sin(t * 2.5 + seed) * 0.012 * fidget;
  // idle life: arms sway, head drifts; a painting stroke on one arm
  const sway = (k: number) => Math.sin(t * 1.7 + seed * 2 + k) * 0.05 * fidget;
  const strokeA = Math.sin(t * 7 + seed) * 0.22, strokeZ = Math.cos(t * 7 + seed) * 0.12;
  const arm = (side: 1 | -1, a: number, az: number, el: number, item?: React.ReactNode) => {
    const len = 0.34 * tall; const sx = side * (tw + 0.03);
    const dir = new THREE.Vector3(side * Math.sin(az), -Math.cos(a) * Math.cos(az), Math.sin(a) * Math.cos(az)).normalize();
    const elbow = new THREE.Vector3(sx, shY, 0).addScaledVector(dir, len);
    const fore = dir.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), side * az * 0.5), -el).normalize();
    const hand = elbow.clone().addScaledVector(fore, len);
    const e: V3 = [elbow.x, elbow.y, elbow.z], h: V3 = [hand.x, hand.y, hand.z];
    return <group>
      <Stick a={[sx, shY, 0]} b={e} w={0.03} /><Stick a={e} b={h} w={0.03} />
      <mesh position={e} material={INKF}><sphereGeometry args={[0.03, 8, 6]} /></mesh>
      <mesh position={h} material={INKF}><sphereGeometry args={[0.055, 10, 8]} /></mesh>
      {item && <group position={h}>{item}</group>}
    </group>;
  };
  const sq = hop > 0 ? 1 + hop * 0.25 : 1;
  return (
    <group position={[st.p[0], st.p[1] + bob + hop, st.p[2]]} rotation={[0, st.ry, 0]} scale={[s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq)]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01 - bob - hop, 0]}><circleGeometry args={[0.45 * fat, 24]} /><meshBasicMaterial color="#000" transparent opacity={0.22} depthWrite={false} /></mesh>
      <Stick a={[-0.12 * fat, hipY, 0]} b={[-0.14 * fat, 0.04, sw * 0.25]} w={0.032} />
      <Stick a={[0.12 * fat, hipY, 0]} b={[0.14 * fat, 0.04, -sw * 0.25]} w={0.032} />
      <TBall p={[-0.15 * fat, 0.04, 0.05 + sw * 0.25]} r={0.07} c="#15131a" s={[1, 0.6, 1.6]} line={0} />
      <TBall p={[0.15 * fat, 0.04, 0.05 - sw * 0.25]} r={0.07} c="#15131a" s={[1, 0.6, 1.6]} line={0} />
      <group position={[0, hipY, 0]} rotation={[st.lean, 0, 0]}><group position={[0, -hipY, 0]}>
        <T p={[0, hipY + torsoH * 0.5, 0]} c={body} s={[tw / 0.29, 1, 0.8 * Math.sqrt(fat)]} line={0.022}>
          <capsuleGeometry args={[0.29, Math.max(0.01, torsoH - 0.5), 8, 18]} />
        </T>
        {body2 && <T p={[0, hipY + torsoH * 0.32, 0]} c={body2} s={[tw / 0.29 * 1.03, 0.4, 0.83 * Math.sqrt(fat)]} line={0.015}><capsuleGeometry args={[0.29, 0.05, 6, 18]} /></T>}
        {(() => { // costume details on the torso front
          const zf = 0.232 * Math.sqrt(fat) + 0.005, top = hipY + torsoH - 0.12, mid = hipY + torsoH * 0.5;
          return <group>
            {collar && <><T p={[-0.09, top + 0.02, zf - 0.03]} r={[0.3, 0, 0.6]} c={collar} s={[1, 1, 0.3]} line={0.01}><coneGeometry args={[0.09, 0.16, 3]} /></T>
              <T p={[0.09, top + 0.02, zf - 0.03]} r={[0.3, 0, -0.6]} c={collar} s={[1, 1, 0.3]} line={0.01}><coneGeometry args={[0.09, 0.16, 3]} /></T></>}
            {tie && <><TBox p={[0, top - 0.02, zf + 0.01]} s={[0.07, 0.06, 0.03]} c={tie} line={0.008} /><T p={[0, top - 0.2, zf + 0.01]} r={[0, 0, Math.PI]} c={tie} s={[1, 1, 0.25]} line={0.008}><coneGeometry args={[0.06, 0.3, 4]} /></T></>}
            {buttons && [0, 1, 2].map((k) => <TBall key={k} p={[0, top - 0.12 - k * 0.14, zf + 0.012 - Math.abs(k - 1) * 0.008]} r={0.025} c={buttons} s={[1, 1, 0.5]} line={0.006} />)}
            {badge && <group position={[-0.13 * fat, top - 0.12, zf - 0.01]}><T r={[Math.PI / 2, 0, 0]} c="#f3c43a" line={0.008}><cylinderGeometry args={[0.055, 0.055, 0.02, 6]} /></T></group>}
            {medals && ["#c4161c", "#2a4fa8", "#f3c43a"].map((c, k) => <group key={k}><TBox p={[0.1 * fat + k * 0.06 - 0.06, top - 0.06, zf - 0.01]} s={[0.05, 0.05, 0.02]} c={c} line={0.006} /><TBall p={[0.1 * fat + k * 0.06 - 0.06, top - 0.13, zf]} r={0.025} c="#e2b13a" s={[1, 1, 0.4]} line={0.006} /></group>)}
            {epaulettes && [-1, 1].map((sd) => <TBox key={sd} p={[sd * (tw - 0.05), hipY + torsoH - 0.02, 0]} s={[0.2, 0.05, 0.22]} c={epaulettes} line={0.01} />)}
            {sash && <TBox p={[0, mid + 0.05, zf - 0.02]} r={[0, 0, 0.75]} s={[0.1, torsoH * 1.1, 0.03]} c={sash} line={0.008} />}
            {splats && ["#2a4fa8", "#b8392f", "#e8c35a", "#3c7a3a", "#2a4fa8"].map((c, k) => <TBall key={k} p={[Math.sin(k * 2.3) * tw * 0.6, mid - 0.15 + ((k * 0.37) % 0.4), zf - 0.01]} r={0.03 + (k % 2) * 0.015} c={c} s={[1, 0.8, 0.3]} line={0} />)}
          </group>;
        })()}
        {arm(-1, P.la + sway(0) + (walk ? -sw * 0.6 : 0) + (stroke === "l" ? strokeA : 0), P.laz + (stroke === "l" ? strokeZ : 0), P.le, holdL)}
        {arm(1, P.ra + sway(1) + (walk ? sw * 0.6 : 0) + (stroke === "r" ? strokeA : 0), P.raz + (stroke === "r" ? strokeZ : 0), P.re, hold)}
        <group position={[0, headY, 0]} rotation={[Math.sin(t * 1.3 + seed) * 0.03 * fidget + (stroke ? Math.sin(t * 7 + seed) * 0.03 : 0), st.head + Math.sin(t * 0.9 + seed) * 0.06 * fidget, Math.sin(t * 1.1 + seed) * 0.03 * fidget]}>
          <TBall p={[0, 0, 0]} r={0.46} c="#fbfbf7" line={0.028} />
          <mesh renderOrder={2}>
            <sphereGeometry args={[0.462, 40, 20, Math.PI / 2 - Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.18, Math.PI * 0.52]} />
            <meshBasicMaterial map={ftex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          {hair && <TBall p={[0, 0.18, -0.06]} r={0.44} c={hair} s={[1.06, 0.72, 1.05]} line={0.02} />}
          {hat === "beret" && <T p={[0.06, 0.36, -0.02]} r={[0.05, 0, -0.22]} c={hatC} s={[1.15, 0.32, 1.1]}><sphereGeometry args={[0.42, 24, 14]} /></T>}
          {hat === "beret" && <TCyl p={[0.06, 0.5, 0]} rt={0.02} h={0.08} c={hatC} line={0.01} />}
          {(hat === "police" || hat === "officer") && <>
            <TCyl p={[0, 0.38, 0]} rt={0.4} rb={0.36} h={0.2} c={hatC} />
            <TCyl p={[0, 0.5, 0.02]} rt={hat === "officer" ? 0.56 : 0.47} rb={0.44} h={0.08} c={hatC} r={[hat === "officer" ? -0.12 : 0, 0, 0]} />
            <T p={[0, 0.3, 0.36]} r={[-0.35, 0, 0]} c="#15131a" s={[1, 0.18, 0.7]} line={0.01}><sphereGeometry args={[0.28, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></T>
            <TBall p={[0, 0.42, 0.42]} r={0.05} c="#f3c43a" line={0.01} emissive="#7a5a00" ei={0.4} />
            {hat === "officer" && <TCyl p={[0, 0.33, 0.01]} rt={0.405} h={0.05} c="#f3c43a" line={0} />}
          </>}
          {hat === "helmet" && <T p={[0, 0.12, 0]} c={hatC} s={[1.08, 0.9, 1.08]}><sphereGeometry args={[0.47, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /></T>}
          {hat === "bowler" && <><TBall p={[0, 0.34, 0]} r={0.3} c={hatC} s={[1, 0.8, 1]} /><TCyl p={[0, 0.3, 0]} rt={0.48} h={0.04} c={hatC} /></>}
          {hat === "tophat" && <><TCyl p={[0, 0.62, 0]} rt={0.27} rb={0.29} h={0.5} c={hatC} /><TCyl p={[0, 0.38, 0]} rt={0.45} h={0.04} c={hatC} /><TCyl p={[0, 0.44, 0]} rt={0.3} h={0.07} c="#8a1c2a" line={0} /></>}
          {beard && <T p={[0, -0.24, 0.24]} c={beard} s={[0.95, 0.8, 0.62]} line={0.02}><sphereGeometry args={[0.34, 20, 14, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65]} /></T>}
          {hat === "judge" && <TBall p={[0, 0.05, -0.08]} r={0.52} c="#f1f1ee" s={[1.08, 1.05, 1]} />}
          {sweat && [0, 1].map((k) => { const ph = ((t * 0.9 + k * 0.5) % 1); return <TBall key={k} p={[(k ? -0.36 : 0.38), 0.25 - ph * 0.45, 0.28]} r={0.055 * (1 - ph * 0.4)} c="#7fd0ff" s={[0.8, 1.35, 0.8]} line={0.012} />; })}
        </group>
      </group></group>
    </group>
  );
};

// ---------------------------------------------------------------- props
export const Easel: React.FC<{ p: V3; ry?: number; art: THREE.Texture; w?: number; h?: number }> = ({ p, ry = 0, art, w = 1.2, h = 1.4 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Stick a={[-0.45, 0, 0.2]} b={[-0.1, 2.4, 0]} w={0.04} c="#8a5a2b" />
    <Stick a={[0.45, 0, 0.2]} b={[0.1, 2.4, 0]} w={0.04} c="#8a5a2b" />
    <Stick a={[0, 0, -0.55]} b={[0, 2.2, 0]} w={0.04} c="#8a5a2b" />
    <TBox p={[0, 0.85, 0.16]} s={[1.3, 0.06, 0.18]} c="#8a5a2b" />
    <TBox p={[0, 0.88 + h / 2, 0.12]} s={[w + 0.08, h + 0.08, 0.06]} c="#e9dcc0" r={[-0.08, 0, 0]} />
    <mesh position={[0, 0.88 + h / 2, 0.157]} rotation={[-0.08, 0, 0]}><planeGeometry args={[w, h]} /><meshToonMaterial map={art} gradientMap={gradient()} /></mesh>
  </group>
);
export const Frame: React.FC<{ p: V3; ry?: number; art: THREE.Texture; w: number; h: number; gold?: string }> = ({ p, ry = 0, art, w, h, gold = "#d9a22e" }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <TBox p={[0, 0, 0]} s={[w + 0.36, h + 0.36, 0.1]} c={gold} />
    <TBox p={[0, 0, 0.04]} s={[w + 0.12, h + 0.12, 0.08]} c="#8a5a12" line={0} />
    <mesh position={[0, 0, 0.09]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={art} toneMapped={false} /></mesh>
  </group>
);
/** a painted "old master" canvas: dark background, glowing figures - the Vermeer look */
export const masterpiece = (key: string, progress = 1, sign = "") => paint("art-" + key + Math.round(progress * 10) + sign, 512, 600, (g, w, h) => {
  g.fillStyle = "#e9dcc0"; g.fillRect(0, 0, w, h);
  const pr = Math.max(0, Math.min(1, progress)); g.save(); g.beginPath(); g.rect(0, 0, w * Math.min(1, pr * 1.4), h); g.clip();
  const bg = g.createRadialGradient(w * 0.55, h * 0.35, 30, w * 0.5, h * 0.5, w); bg.addColorStop(0, "#5b4a2e"); bg.addColorStop(1, "#1a1410"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  // window light from the left, table with white cloth, three figures around it (Emmaus-like composition)
  const fig = (x: number, y: number, s: number, robe: string, hairC: string) => {
    g.fillStyle = robe; g.beginPath(); g.moveTo(x - 58 * s, y + 200 * s); g.quadraticCurveTo(x - 50 * s, y + 20 * s, x, y + 18 * s); g.quadraticCurveTo(x + 50 * s, y + 20 * s, x + 58 * s, y + 200 * s); g.fill();
    g.fillStyle = "rgba(255,255,255,0.12)"; g.beginPath(); g.moveTo(x - 40 * s, y + 200 * s); g.quadraticCurveTo(x - 30 * s, y + 40 * s, x - 6 * s, y + 30 * s); g.lineTo(x - 10 * s, y + 200 * s); g.fill();
    g.fillStyle = "#e9c9a0"; g.beginPath(); g.ellipse(x, y, 19 * s, 24 * s, 0, 0, 7); g.fill();
    g.fillStyle = hairC; g.beginPath(); g.ellipse(x, y - 9 * s, 21 * s, 17 * s, 0, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  };
  fig(w * 0.5, h * 0.36, 1.25, "#b8392f", "#3a2210");
  g.fillStyle = "rgba(255,230,160,0.25)"; g.beginPath(); g.arc(w * 0.5, h * 0.34, 46, 0, 7); g.fill();
  fig(w * 0.22, h * 0.46, 1.1, "#2a4fa8", "#2a1a10"); fig(w * 0.8, h * 0.45, 1.1, "#c9a23a", "#5a3a1a");
  g.fillStyle = "#f3eee0"; g.fillRect(w * 0.08, h * 0.66, w * 0.84, h * 0.2); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(w * 0.08, h * 0.84, w * 0.84, h * 0.04);
  g.fillStyle = "#7a5a32"; g.beginPath(); g.ellipse(w * 0.38, h * 0.68, 34, 14, 0, 0, 7); g.fill();
  g.fillStyle = "#5b6d7a"; g.fillRect(w * 0.62, h * 0.58, 30, 56); g.beginPath(); g.ellipse(w * 0.62 + 15, h * 0.58, 18, 6, 0, 0, 7); g.fill();
  g.fillStyle = "#c9b48a"; g.beginPath(); g.ellipse(w * 0.5, h * 0.7, 40, 9, 0, 0, 7); g.fill();
  const light = g.createRadialGradient(w * 0.1, h * 0.12, 10, w * 0.8, h * 0.15, w * 0.6); light.addColorStop(0, "rgba(255,240,200,0.35)"); light.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = light; g.fillRect(0, 0, w, h);
  g.restore();
  if (sign) { g.font = "italic bold 34px serif"; g.fillStyle = "#e6c98c"; g.fillText(sign, w - 190, h - 26); }
  g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 1; const r = rng(3); for (let i = 0; i < 120; i++) { g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 30); g.stroke(); }
});
export const newspaper = (title: string, head: string, sub: string, accent = "#c4161c") => paint("np" + head, 768, 1024, (g, w, h) => {
  g.fillStyle = "#f2ead6"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#15131a"; g.font = "bold 64px serif"; g.textAlign = "center"; g.fillText(title, w / 2, 90); g.fillRect(40, 112, w - 80, 6); g.fillRect(40, 124, w - 80, 2);
  g.fillStyle = accent; g.font = "900 150px Impact, sans-serif"; g.fillText(head, w / 2, 290);
  g.fillStyle = "#15131a"; g.font = "bold 44px serif"; sub.split("|").forEach((l, i) => g.fillText(l, w / 2, 370 + i * 54));
  g.fillStyle = "#bdb39c"; g.fillRect(60, 500, 300, 360); g.fillStyle = "#6d6656"; g.beginPath(); g.arc(210, 640, 70, 0, 7); g.fill(); g.fillRect(140, 720, 140, 140);
  g.fillStyle = "#8d8573"; for (let i = 0; i < 18; i++) g.fillRect(400, 510 + i * 20, 300 - (i % 3) * 30, 9);
  for (let i = 0; i < 6; i++) g.fillRect(60, 890 + i * 20, w - 120 - (i % 2) * 80, 9);
});
export { ease };
