import React, { useMemo } from "react";
import * as THREE from "three";
import { Ball, Bar, Box, Char, CharProps, Cyl, Ground, Lights, Panel, Sparkles, Tree, V3, ease, rng, useCanvasTex, useShot } from "./kit";

// ================================================================ shared
/** Flat-color radial close-up (the "meme reaction" shot) with a big character */
export const Closeup: React.FC<{ color: string; color2: string; char: Omit<CharProps, "p" | "h"> }> = ({ color, color2, char }) => {
  const { t } = useShot();
  const tex = useCanvasTex(1024, 1024, (g) => {
    const gr = g.createRadialGradient(512, 512, 50, 512, 512, 720); gr.addColorStop(0, color2); gr.addColorStop(1, color);
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 70; i++) { const a = (i / 70) * Math.PI * 2; g.lineWidth = 4 + (i % 4) * 5; g.beginPath(); g.moveTo(512 + Math.cos(a) * 300, 512 + Math.sin(a) * 300); g.lineTo(512 + Math.cos(a) * 900, 512 + Math.sin(a) * 900); g.stroke(); }
  }, color + color2);
  return (
    <>
      <ambientLight intensity={2} />
      <mesh position={[0, 1.6, -3]} rotation={[0, 0, t * 0.15]}><planeGeometry args={[14, 14]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <Char {...char} p={[0, -1.5, 0]} h={4.0} face={false} />
    </>
  );
};

export const Coins: React.FC<{ center: V3; n?: number; fall?: boolean }> = ({ center, n = 24, fall = true }) => {
  const { t } = useShot(); const r = rng(7);
  return <>{Array.from({ length: n }).map((_, i) => {
    const x = center[0] + (r() - 0.5) * 4, z = center[2] + (r() - 0.5) * 2, sp = 2 + r() * 2;
    const y = fall ? center[1] + 6 - ((t * sp + r() * 6) % 7) : center[1] + r();
    return <Cyl key={i} p={[x, y, z]} rt={0.22} h={0.05} c="#f2c230" metal={0.7} rough={0.3} r={[t * 3 + i, 0, t * 2]} seg={20} />;
  })}</>;
};

export const Cash: React.FC<{ p: V3; n?: number; s?: number }> = ({ p, n = 14, s = 1 }) => {
  const r = rng(11);
  return <group position={p} scale={s}>{Array.from({ length: n }).map((_, i) => (
    <Box key={i} p={[(i % 4) * 0.36 - 0.55, Math.floor(i / 8) * 0.09 + 0.05, (Math.floor(i / 4) % 2) * 0.2 - 0.1]} s={[0.34, 0.08, 0.17]} c="#5f9e5a" r={[0, (r() - 0.5) * 0.2, 0]} />
  ))}</group>;
};

// ================================================================ PARIS / EIFFEL
export const EiffelTower: React.FC<{ p?: V3; s?: number; rust?: number }> = ({ p = [0, 0, 0], s = 1, rust = 0 }) => {
  const c = rust ? "#a8552a" : "#8b5e3c";
  const bars = useMemo(() => {
    const w = (y: number) => 0.25 + 5.25 * Math.exp(-y / 6.5);
    const ys = [0, 1.4, 2.8, 4.2, 5.7, 7.1, 8.6, 10, 11.5, 14, 16.5, 19, 21.5, 24, 26.5];
    const corners = (y: number): V3[] => { const k = w(y); return [[k, y, k], [-k, y, k], [-k, y, -k], [k, y, -k]]; };
    const out: [V3, V3, number][] = [];
    for (let i = 0; i < ys.length - 1; i++) {
      const A = corners(ys[i]), B = corners(ys[i + 1]); const th = i < 4 ? 0.34 : i < 8 ? 0.22 : 0.14;
      for (let k = 0; k < 4; k++) {
        out.push([A[k], B[k], th]);
        out.push([B[k], B[(k + 1) % 4], th * 0.6]);
        out.push([A[k], B[(k + 1) % 4], th * 0.4]);
        out.push([A[(k + 1) % 4], B[k], th * 0.4]);
      }
    }
    return out;
  }, []);
  return (
    <group position={p} scale={s}>
      {bars.map(([a, b, w], i) => <Bar key={i} a={a} b={b} w={w} c={c} />)}
      <Box p={[0, 5.7, 0]} s={[5.6, 0.45, 5.6]} c={c} />
      <Box p={[0, 11.5, 0]} s={[3, 0.35, 3]} c={c} />
      <Box p={[0, 24, 0]} s={[1.2, 0.5, 1.2]} c={c} />
      <Cyl p={[0, 27.6, 0]} rt={0.05} rb={0.18} h={2.4} c={c} />
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[0, 2.2, 0]} rotation={[0, (k * Math.PI) / 2, 0]}>
          <torusGeometry args={[3.9, 0.18, 6, 24, Math.PI]} /><meshStandardMaterial color={c} />
        </mesh>
      ))}
    </group>
  );
};

export const Paris: React.FC<{ seed?: number; count?: number; radius?: number; clear?: number }> = ({ seed = 3, count = 70, radius = 60, clear = 9 }) => {
  const items = useMemo(() => {
    const r = rng(seed); const out: { p: V3; s: V3; c: string }[] = [];
    while (out.length < count) {
      const x = (r() - 0.5) * radius * 2, z = (r() - 0.5) * radius * 2 - radius * 0.3;
      if (Math.hypot(x, z) < clear) continue;
      out.push({ p: [Math.round(x / 4) * 4, 0, Math.round(z / 4) * 4], s: [3.4, 2.5 + r() * 2.5, 3.4], c: ["#efe3c8", "#e7d6b5", "#f3ead7", "#dccaa6"][Math.floor(r() * 4)] });
    }
    return out;
  }, [seed, count, radius, clear]);
  return <>{items.map((b, i) => (
    <group key={i} position={b.p}>
      <Box p={[0, b.s[1] / 2, 0]} s={b.s} c={b.c} />
      <Box p={[0, b.s[1] + 0.45, 0]} s={[b.s[0] * 0.92, 0.9, b.s[2] * 0.92]} c="#5d6a80" />
      <Box p={[0.8, b.s[1] + 1.1, 0.6]} s={[0.35, 0.7, 0.35]} c="#b2654a" />
      {[0.25, 0.55].map((yy, j) => <Box key={j} p={[0, b.s[1] * yy + 0.5, b.s[2] / 2 + 0.01]} s={[2.4, 0.45, 0.02]} c="#3b4a66" cast={false} />)}
    </group>
  ))}</>;
};

export const ParisWorld: React.FC<{ golden?: boolean; night?: boolean; children?: React.ReactNode; tower?: boolean; rust?: number }> = ({ golden, night, children, tower = true, rust = 0 }) => (
  <>
    <Lights sun={golden ? [-20, 8, 10] : [12, 20, 10]} color={golden ? "#ffb070" : night ? "#9fb4ff" : "#fff1d6"} intensity={night ? 1.0 : golden ? 3.2 : 2.6} ambient={night ? 0.5 : 1.1} area={40} />
    <Ground color={night ? "#2c3a4a" : "#9db08a"} />
    <Box p={[0, 0.02, 0]} s={[22, 0.04, 22]} c={night ? "#3a4656" : "#c9b98f"} cast={false} />
    {tower && <EiffelTower rust={rust} />}
    <Paris />
    {children}
  </>
);

export const Newspaper: React.FC<{ p: V3; headline: string; sub?: string; r?: V3; s?: number }> = ({ p, headline, sub = "", r = [0, 0, 0], s = 1 }) => {
  const tex = useCanvasTex(768, 1024, (g) => {
    g.fillStyle = "#f3ecd8"; g.fillRect(0, 0, 768, 1024); g.fillStyle = "#1a1a1a"; g.font = "bold 74px Georgia"; g.textAlign = "center";
    g.fillText("LE PETIT PARISIEN", 384, 100); g.fillRect(40, 125, 688, 6); g.font = "900 92px Georgia";
    headline.split("|").forEach((l, i) => g.fillText(l, 384, 250 + i * 100));
    g.font = "36px Georgia"; g.fillText(sub, 384, 520);
    g.fillStyle = "#999"; for (let i = 0; i < 12; i++) g.fillRect(60 + (i % 2) * 340, 580 + Math.floor(i / 2) * 60, 300, 18);
    g.fillStyle = "#5a4a3a"; g.fillRect(220, 650, 320, 300);
  }, headline + sub);
  return <Panel p={p} w={3 * s} h={4 * s} tex={tex} r={r} />;
};

export const Suite: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { t } = useShot();
  return (
    <>
      <hemisphereLight args={["#ffe9c7", "#5a2a20", 1.1]} />
      <pointLight position={[0, 4.2, 0]} intensity={60} color="#ffd38a" castShadow distance={30} />
      <directionalLight position={[-6, 6, 8]} intensity={1.2} color="#ffd7a0" />
      <Box p={[0, -0.05, 0]} s={[16, 0.1, 16]} c="#8e1f2a" />
      <Box p={[0, 2.5, -6]} s={[16, 5, 0.2]} c="#efe0c0" />
      <Box p={[-8, 2.5, 0]} s={[0.2, 5, 16]} c="#e6d3ad" />
      <Box p={[8, 2.5, 0]} s={[0.2, 5, 16]} c="#e6d3ad" />
      {[-4, 0, 4].map((x) => <Box key={x} p={[x, 2.6, -5.85]} s={[1.8, 3, 0.05]} c="#ffcf7a" emissive="#ffb54a" ei={0.9} />)}
      <Box p={[0, 4.4, -5.85]} s={[16, 0.18, 0.1]} c="#d6a840" metal={0.8} rough={0.3} />
      <group position={[0, 4.1 + Math.sin(t * 1.5) * 0.02, 0]}>
        <Cyl p={[0, 0.4, 0]} rt={0.03} h={0.8} c="#d6a840" />
        {Array.from({ length: 8 }).map((_, i) => <Ball key={i} p={[Math.cos(i * 0.785) * 0.6, 0, Math.sin(i * 0.785) * 0.6]} r={0.09} c="#fff2c0" emissive="#ffd27a" ei={3} />)}
      </group>
      <Box p={[0, 0.8, 0]} s={[4.6, 0.12, 1.8]} c="#5a3420" />
      {[[-2.1, -0.75], [2.1, -0.75], [-2.1, 0.75], [2.1, 0.75]].map(([x, z], i) => <Box key={i} p={[x, 0.4, z]} s={[0.12, 0.8, 0.12]} c="#4a2a18" />)}
      {children}
    </>
  );
};

export const Train: React.FC<{ x: number; night?: boolean }> = ({ x, night }) => {
  const { t } = useShot();
  return (
    <group position={[x, 0, 0]}>
      <Cyl p={[0, 1.3, 0]} rt={0.75} h={3.2} c="#1d2330" r={[0, 0, Math.PI / 2]} metal={0.4} />
      <Box p={[-2.1, 1.5, 0]} s={[1.4, 2.2, 1.7]} c="#7a1d22" />
      <Cyl p={[1.1, 2.5, 0]} rt={0.25} rb={0.18} h={1} c="#1d2330" />
      <Ball p={[1.65, 1.3, 0]} r={0.28} c="#ffe9a0" emissive="#ffd060" ei={night ? 4 : 1} />
      {[-1.2, 0, 1.1].map((wx) => [0.8, -0.8].map((wz) => <Cyl key={wx + "" + wz} p={[wx, 0.45, wz]} rt={0.45} h={0.15} c="#222" r={[Math.PI / 2, 0, 0]} />))}
      {[1, 2, 3].map((k) => (
        <group key={k} position={[-3.2 - k * 4.1, 0, 0]}>
          <Box p={[0, 1.5, 0]} s={[3.8, 2.1, 1.8]} c={k % 2 ? "#2f5b3a" : "#7a1d22"} />
          {[-1.2, 0, 1.2].map((wx) => <Box key={wx} p={[wx, 1.8, 0.91]} s={[0.7, 0.6, 0.02]} c="#ffe4a0" emissive="#ffc860" ei={night ? 2.5 : 0.3} cast={false} />)}
        </group>
      ))}
      {Array.from({ length: 7 }).map((_, i) => {
        const k = (t * 1.2 + i / 7) % 1; return <Ball key={i} p={[1.1 - k * 6, 3 + k * 2.5, 0]} r={0.35 + k * 0.9} c="#d8d8d8" opacity={0.85 * (1 - k)} />;
      })}
    </group>
  );
};

export const Tracks: React.FC<{ len?: number }> = ({ len = 200 }) => (
  <>
    <Box p={[0, 0.06, 0.55]} s={[len, 0.08, 0.08]} c="#8a8f99" metal={0.8} rough={0.3} />
    <Box p={[0, 0.06, -0.55]} s={[len, 0.08, 0.08]} c="#8a8f99" metal={0.8} rough={0.3} />
    {Array.from({ length: Math.floor(len / 1.2) }).map((_, i) => <Box key={i} p={[-len / 2 + i * 1.2, 0.02, 0]} s={[0.3, 0.05, 1.6]} c="#5a4130" cast={false} />)}
  </>
);

export const Suitcase: React.FC<{ p: V3; open?: number; s?: number }> = ({ p, open = 1, s = 1 }) => (
  <group position={p} scale={s}>
    <Box p={[0, 0.2, 0]} s={[2, 0.4, 1.3]} c="#6b3f22" />
    <group position={[0, 0.4, -0.65]} rotation={[-open * 1.6, 0, 0]}><Box p={[0, 0.0, 0.65]} s={[2, 0.12, 1.3]} c="#7a4a28" /></group>
    <Cash p={[0.1, 0.35, 0]} n={24} s={1.3} />
    <Box p={[0, 0.5, 0.7]} s={[0.4, 0.1, 0.1]} c="#d6a840" metal={0.8} />
  </group>
);

// ================================================================ ANTWERP / VAULT
export const VaultRoom: React.FC<{ children?: React.ReactNode; dark?: boolean }> = ({ children, dark }) => {
  const boxes = useMemo(() => { const out: V3[] = []; for (let x = -7; x <= 7; x++) for (let y = 0; y < 9; y++) out.push([x * 0.62, 0.4 + y * 0.5, -5.9]); return out; }, []);
  return (
    <>
      <hemisphereLight args={["#9fb8ff", "#20242c", dark ? 0.9 : 1.1]} />
      <pointLight position={[0, 4.5, 1]} intensity={dark ? 30 : 45} color={dark ? "#9fc0ff" : "#e8f0ff"} castShadow distance={25} />
      <pointLight position={[-3, 3, 3]} intensity={dark ? 14 : 10} color="#ffcf8a" distance={14} />
      <Box p={[0, -0.05, 0]} s={[14, 0.1, 14]} c="#3c4048" metal={0.3} />
      <Box p={[0, 2.7, -6.1]} s={[14, 5.6, 0.2]} c="#5a606b" metal={0.5} />
      <Box p={[-6, 2.7, 0]} s={[0.2, 5.6, 14]} c="#4d535d" metal={0.4} />
      <Box p={[6, 2.7, 0]} s={[0.2, 5.6, 14]} c="#4d535d" metal={0.4} />
      {boxes.map((b, i) => (
        <group key={i} position={b}>
          <Box p={[0, 0, 0]} s={[0.58, 0.46, 0.1]} c="#b9bfc8" metal={0.85} rough={0.35} />
          <Box p={[0.18, 0, 0.06]} s={[0.06, 0.06, 0.04]} c="#d6a840" metal={0.9} cast={false} />
        </group>
      ))}
      {children}
    </>
  );
};

export const VaultDoor: React.FC<{ p: V3; open?: number; s?: number }> = ({ p, open = 0, s = 1 }) => {
  const { t } = useShot();
  return (
    <group position={p} scale={s}>
      <Box p={[0, 0, -0.3]} s={[5.4, 5.4, 0.5]} c="#4a4f58" metal={0.6} />
      <group position={[-2.1, 0, 0]} rotation={[0, open * 1.5, 0]}>
        <group position={[2.1, 0, 0]}>
          <Cyl p={[0, 0, 0.1]} rt={2.1} h={0.8} c="#9aa2ad" metal={0.55} rough={0.45} r={[Math.PI / 2, 0, 0]} seg={48} />
          <Cyl p={[0, 0, 0.55]} rt={1.5} h={0.12} c="#b8c0ca" metal={0.6} rough={0.4} r={[Math.PI / 2, 0, 0]} seg={48} />
          <group rotation={[0, 0, t * 0.6]} position={[0, 0, 0.7]}>
            {[0, 1, 2, 3, 4, 5].map((k) => <Box key={k} p={[Math.cos(k * 1.047) * 0.55, Math.sin(k * 1.047) * 0.55, 0]} s={[0.9, 0.12, 0.12]} r={[0, 0, k * 1.047]} c="#d6a840" metal={0.9} rough={0.2} />)}
            <Cyl p={[0, 0, 0]} rt={0.25} h={0.2} c="#d6a840" r={[Math.PI / 2, 0, 0]} metal={0.9} />
          </group>
          {Array.from({ length: 14 }).map((_, k) => <Cyl key={k} p={[Math.cos(k * 0.449) * 1.85, Math.sin(k * 0.449) * 1.85, 0.52]} rt={0.09} h={0.1} c="#6a717c" r={[Math.PI / 2, 0, 0]} metal={0.9} />)}
        </group>
      </group>
    </group>
  );
};

export const Diamonds: React.FC<{ center: V3; n?: number; spread?: number; s?: number }> = ({ center, n = 60, spread = 3, s = 1 }) => {
  const { t } = useShot(); const r = rng(5);
  return <>{Array.from({ length: n }).map((_, i) => {
    const x = center[0] + (r() - 0.5) * spread, z = center[2] + (r() - 0.5) * spread * 0.6, y = center[1] + r() * 0.4 * s;
    return <mesh key={i} position={[x, y, z]} rotation={[r() * 3, t * (0.5 + r()), r()]} scale={s * (0.12 + r() * 0.1)} castShadow>
      <octahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#bfe8ff" emissive="#4fb0ff" emissiveIntensity={0.9} metalness={0.1} roughness={0.05} flatShading />
    </mesh>;
  })}<Box p={[center[0], center[1] - 0.06, center[2]]} s={[spread * 1.1, 0.1, spread * 0.75]} c="#5a1020" rough={1} /><Sparkles center={[center[0], center[1] + 0.3, center[2]]} spread={spread} n={24} /></>;
};

export const Keypad: React.FC<{ p: V3; press?: number }> = ({ p, press = -1 }) => (
  <group position={p}>
    <Box p={[0, 0, 0]} s={[0.9, 1.2, 0.12]} c="#2a2e36" metal={0.5} />
    <Box p={[0, 0.4, 0.07]} s={[0.7, 0.22, 0.02]} c="#3cff9a" emissive="#20ff80" ei={1.2} cast={false} />
    {Array.from({ length: 12 }).map((_, i) => <Box key={i} p={[(i % 3 - 1) * 0.22, 0.1 - Math.floor(i / 3) * 0.18, i === press ? 0.06 : 0.08]} s={[0.17, 0.13, 0.05]} c={i === press ? "#ffe23a" : "#cfd4dc"} cast={false} />)}
  </group>
);

export const SpyCam: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => {
  const { t } = useShot();
  return (
    <group position={p} rotation={r} scale={s}>
      <Box p={[0, 0, 0]} s={[0.5, 0.3, 0.3]} c="#1b1d22" />
      <Cyl p={[0, 0, 0.22]} rt={0.1} h={0.18} c="#0c0d10" r={[Math.PI / 2, 0, 0]} metal={0.8} />
      <Ball p={[0, 0, 0.32]} r={0.07} c="#4aa0ff" emissive="#2a80ff" ei={1.5} />
      <Ball p={[0.18, 0.1, 0.16]} r={0.03} c="#ff2a2a" emissive="#ff0000" ei={Math.sin(t * 8) > 0 ? 6 : 0} />
    </group>
  );
};

export const HeatSensor: React.FC<{ p: V3; sprayed?: number }> = ({ p, sprayed = 0 }) => (
  <group position={p}>
    <Box p={[0, 0, 0]} s={[0.7, 0.4, 0.3]} c="#3a3f48" metal={0.4} />
    <Box p={[0, 0.26, -0.1]} s={[0.2, 0.2, 0.1]} c="#2a2e36" />
    <Ball p={[0, -0.04, 0.16]} r={0.08} c="#ff3030" emissive="#ff1010" ei={4 * (1 - sprayed)} />
    {[-0.2, 0.2].map((x) => <Ball key={x} p={[x, -0.04, 0.16]} r={0.03} c="#20ff80" emissive="#20ff80" ei={2} />)}
    {sprayed > 0 && <Ball p={[0, -0.05, 0.18]} r={0.22} c="#ffffff" opacity={0.55 * sprayed} s={[1.4, 1, 0.6]} />}
  </group>
);

export const SprayCan: React.FC<{ p: V3; spraying?: boolean; r?: V3 }> = ({ p, spraying, r = [0, 0, 0] }) => {
  const { t } = useShot(); const rr = rng(3);
  return (
    <group position={p} rotation={r}>
      <Cyl p={[0, 0, 0]} rt={0.16} h={0.7} c="#d14a8a" metal={0.6} rough={0.3} />
      <Cyl p={[0, 0.42, 0]} rt={0.12} h={0.14} c="#f0f0f0" />
      {spraying && Array.from({ length: 16 }).map((_, i) => { const k = (t * 2 + rr()) % 1; return <Ball key={i} p={[0.1 + k * 1.4, 0.42 + (rr() - 0.5) * k * 0.6, (rr() - 0.5) * k * 0.6]} r={0.05 + k * 0.15} c="#ffffff" opacity={0.6 * (1 - k)} />; })}
    </group>
  );
};

export const OfficeTower: React.FC<{ floors?: number; cut?: boolean; fh?: number }> = ({ floors = 6, cut = true, fh = 2.6 }) => (
  <group>
    {Array.from({ length: floors }).map((_, i) => (
      <group key={i} position={[0, i * fh, 0]}>
        <Box p={[0, 0.05, 0]} s={[8, 0.12, 4]} c="#c9ccd2" />
        <Box p={[0, fh / 2, -2]} s={[8, fh, 0.1]} c={i === 0 ? "#2f343c" : "#e7e1d4"} />
        {!cut && <Box p={[0, fh / 2, 2]} s={[8, fh, 0.1]} c="#d9d3c6" />}
        {!cut && <Box p={[0, fh * 0.55, 2.06]} s={[7.2, fh * 0.5, 0.04]} c="#5a86b8" metal={0.6} rough={0.2} cast={false} />}
      </group>
    ))}
    <Box p={[0, -0.85, 0]} s={[8, 1.6, 4]} c="#3a3f48" />
  </group>
);

export const Car: React.FC<{ p: V3; c?: string; ry?: number; lights?: boolean }> = ({ p, c = "#3a5a8c", ry = 0, lights }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Box p={[0, 0.55, 0]} s={[3.6, 0.7, 1.6]} c={c} metal={0.5} rough={0.35} />
    <Box p={[-0.3, 1.15, 0]} s={[2, 0.6, 1.45]} c="#9fc4e8" metal={0.6} rough={0.1} />
    {[[1.2, 0.8], [-1.2, 0.8], [1.2, -0.8], [-1.2, -0.8]].map(([x, z], i) => <Cyl key={i} p={[x, 0.32, z]} rt={0.34} h={0.25} c="#151515" r={[Math.PI / 2, 0, 0]} />)}
    {lights && [0.5, -0.5].map((z) => <Ball key={z} p={[1.82, 0.6, z]} r={0.13} c="#fff6c8" emissive="#fff0a0" ei={6} />)}
    {lights && [0.55, -0.55].map((z) => <Ball key={"r" + z} p={[-1.82, 0.6, z]} r={0.1} c="#ff3030" emissive="#ff0000" ei={4} />)}
  </group>
);

export const Highway: React.FC<{ len?: number }> = ({ len = 300 }) => (
  <>
    <Box p={[0, 0.02, 0]} s={[len, 0.04, 7]} c="#2b2d33" cast={false} />
    {Array.from({ length: Math.floor(len / 4) }).map((_, i) => <Box key={i} p={[-len / 2 + i * 4, 0.05, 0]} s={[2, 0.02, 0.15]} c="#f2d04a" cast={false} />)}
  </>
);

export const Forest: React.FC<{ seed?: number; n?: number; zMin?: number; zMax?: number; xr?: number; c?: string }> = ({ seed = 2, n = 60, zMin = -40, zMax = -5, xr = 60, c = "#2f6f35" }) => {
  const items = useMemo(() => { const r = rng(seed); return Array.from({ length: n }).map(() => ({ p: [(r() - 0.5) * xr * 2, 0, zMin + r() * (zMax - zMin)] as V3, s: 0.8 + r() * 1.2 })); }, [seed, n, zMin, zMax, xr]);
  return <>{items.map((it, i) => <Tree key={i} p={it.p} s={it.s} c={c} />)}</>;
};

export const TrashBag: React.FC<{ p: V3; s?: number; r?: number }> = ({ p, s = 1, r = 0 }) => (
  <group position={p} scale={s} rotation={[0, r, 0]}>
    <Ball p={[0, 0.45, 0]} r={0.55} c="#1e2a22" s={[1, 0.85, 1]} />
    <Cyl p={[0, 0.95, 0]} rt={0.05} rb={0.15} h={0.25} c="#1e2a22" />
  </group>
);

export const Sandwich: React.FC<{ p: V3; s?: number; spin?: boolean }> = ({ p, s = 1, spin = true }) => {
  const { t } = useShot();
  return (
    <group position={p} scale={s} rotation={[0.25, spin ? -0.5 + Math.sin(t * 0.8) * 0.5 : -0.4, 0]}>
      <Box p={[0, 0.1, 0]} s={[2.6, 0.26, 1.3]} c="#e0aa5e" rough={1} />
      <Box p={[0, 0.25, 0]} s={[2.7, 0.04, 1.4]} c="#7ccb4a" />
      {[-1.0, -0.45, 0.1, 0.65, 1.1].map((x, i) => <Cyl key={i} p={[x, 0.31 + i * 0.005, 0.18]} rt={0.42} h={0.07} c="#c4303a" rough={0.5} r={[0, 0, 0.06]} seg={24} />)}
      {[-0.8, -0.2, 0.4, 0.9].map((x) => <Cyl key={"w" + x} p={[x, 0.36, 0.35]} rt={0.06} h={0.02} c="#f6d8cc" />)}
      <Box p={[-0.6, 0.52, -0.05]} s={[1.5, 0.3, 1.3]} c="#d79f55" rough={1} />
      <Ball p={[0.15, 0.52, 0.25]} r={0.28} c="#f3d9a8" s={[0.5, 0.9, 1]} />
      <Ball p={[0.15, 0.52, -0.25]} r={0.28} c="#f3d9a8" s={[0.5, 0.9, 1]} />
    </group>
  );
};

export const PaperNote: React.FC<{ p: V3; lines: string[]; r?: V3; s?: number; title?: string; color?: string }> = ({ p, lines, r = [0, 0, 0], s = 1, title = "", color = "#fbfaf4" }) => {
  const tex = useCanvasTex(512, 768, (g) => {
    g.fillStyle = color; g.fillRect(0, 0, 512, 768); g.fillStyle = "#222"; g.textAlign = "center"; g.font = "bold 46px monospace";
    g.fillText(title, 256, 90); g.font = "34px monospace"; lines.forEach((l, i) => g.fillText(l, 256, 180 + i * 60));
  }, title + lines.join());
  return <Panel p={p} w={1.6 * s} h={2.4 * s} tex={tex} r={r} />;
};

export const Label3D: React.FC<{ p: V3; text: string; w?: number; color?: string; bg?: string; r?: V3 }> = ({ p, text, w = 4, color = "#ffe23a", bg = "rgba(0,0,0,0)", r = [0, 0, 0] }) => {
  const tex = useCanvasTex(1024, 256, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 256); g.font = "900 150px InterBlack, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 26; g.strokeStyle = "#14141a"; g.strokeText(text, 512, 135); g.fillStyle = color; g.fillText(text, 512, 135);
  }, text + color);
  return <mesh position={p} rotation={r}><planeGeometry args={[w, w / 4]} /><meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} /></mesh>;
};
