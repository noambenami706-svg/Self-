import React from "react";
import { Box, Char, Ground, Lights, ShotScene, useShot, ease } from "../kit";
import { Car, Closeup, Diamonds, Forest, HeatSensor, Highway, Keypad, Label3D, OfficeTower, PaperNote, Sandwich, SprayCan, SpyCam, TrashBag, VaultDoor, VaultRoom } from "../sets";
import type { Story } from "../Short";

const DAY: [string, string] = ["#4f95e8", "#d6ecff"];
const NIGHT: [string, string] = ["#070c1c", "#1d2a50"];

const Spot: React.FC<{ children?: React.ReactNode }> = ({ children }) => (<>
  <ambientLight intensity={0.6} />
  <spotLight position={[0, 6, 3]} angle={0.5} penumbra={0.7} intensity={260} castShadow color="#fff2d6" />
  <pointLight position={[-3, 2, 2]} intensity={12} color="#6aa8ff" />
  <Box p={[0, -0.05, 0]} s={[30, 0.1, 30]} c="#1a1c22" />
  {children}
</>);

const City: React.FC<{ night?: boolean; cut?: boolean; children?: React.ReactNode }> = ({ night, cut, children }) => (<>
  <Lights sun={[10, 16, 10]} intensity={night ? 1.8 : 2.6} ambient={night ? 1.0 : 1.1} color={night ? "#8fa0ff" : "#fff1d6"} area={30} />
  <Ground color={night ? "#1c2330" : "#8f9a86"} />
  <OfficeTower floors={5} cut={!!cut} />
  {[-12, 12, -22, 22].map((x, i) => <Box key={i} p={[x, 4 + (i % 2) * 2, -14]} s={[8, 8 + (i % 2) * 4, 6]} c={night ? "#2a3040" : ["#d8cfc0", "#c7d0d8"][i % 2]} />)}
  {children}
</>);

const story: Story = {
  id: "antwerp",
  shots: [
    { cue: "The biggest", render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.6, 5.5], to: [0, 1.4, 3.6], look: [0, 1, 0] }}><Spot><Diamonds center={[0, 0.05, -0.6]} n={90} spread={4} s={1.2} /><Float><Sandwich p={[0, 1.7, 0.4]} s={0.55} /></Float></Spot></ShotScene> },
    { cue: "You see, the", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [22, 20, 34], to: [14, 9, 24], look: [0, 5, 0], lookTo: [0, 3, 0], fov: 50 }}><City><Label3D p={[0, 15, 2]} text="ANTWERP" w={7} color="#ffffff" /></City></ShotScene> },
    { cue: "has ten", render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.6, 9], to: [0, 1.6, 6.5], look: [0, 2.4, 0] }}><VaultRoom><VaultDoor p={[0, 2.6, -5.5]} /></VaultRoom><Label3D p={[0, 5.4, -3]} text="10 LAYERS" w={6} /></ShotScene> },
    { cue: "Heat sensors", render: (d) => <ShotScene dur={d} cam={{ from: [0.5, 3.6, 1.6], to: [0.2, 3.9, 0.9], look: [0, 4.4, -1] }}><VaultRoom dark><HeatSensor p={[0, 4.5, -1]} /></VaultRoom></ShotScene> },
    { cue: "a magnetic", render: (d) => <ShotScene dur={d} cam={{ from: [-2.6, 2.6, -1.8], to: [-2.4, 2.6, -2.8], look: [-2.9, 2.6, -5.2] }}><VaultRoom><VaultDoor p={[0, 2.6, -5.5]} /><Magnet /></VaultRoom><Label3D p={[-2.9, 3.6, -4.6]} text="MAGNET" w={1.8} /></ShotScene> },
    { cue: "and a lock", render: (d) => <ShotScene dur={d} cam={{ from: [0.8, 2.4, 1.5], to: [0.4, 2.5, -0.5], look: [0, 2.6, -5] }}><VaultRoom><VaultDoor p={[0, 2.6, -5.5]} /></VaultRoom><Label3D p={[0, 4.6, -3.5]} text="100,000,000" w={3.4} /></ShotScene> },
    { cue: "So he rents", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [0, 6.4, 9.5], to: [0, 6.4, 7.5], look: [-0.1, 6.1, -1] }}><City cut><Desk y={5.2} /><Char role="thief" expr="smug" p={[0.5, 5.25, -0.5]} h={1.8} /></City></ShotScene> },
    { cue: "and spends", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [-0.6, 6.5, 6.5], to: [-0.3, 6.3, 5.2], look: [0, 6.1, -1] }}><City cut><Desk y={5.2} /><Char role="thief" expr="happy" p={[0.5, 5.25, -0.5]} h={1.8} /><YearCounter /></City></ShotScene> },
    { cue: "smiling at", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [0, 1.5, 8], to: [0, 1.5, 6.5], look: [0, 1.1, 0] }}><City cut><Char role="thief" expr="happy" arms="up" p={[-0.8, 0.05, 1]} h={1.8} walk={1} /><Char role="guard" expr="happy" p={[0.6, 0.05, 0.4]} h={1.9} /><Char role="guard" expr="neutral" p={[1.5, 0.05, -0.2]} h={1.9} /></City></ShotScene> },
    { cue: "Meanwhile", render: (d) => <ShotScene dur={d} cam={{ from: [2.6, 3.2, 3.2], to: [1.6, 3.6, 1.0], look: [0, 4.6, -4.9] }}><VaultRoom dark><VaultDoor p={[0, 2.6, -5.5]} /><SpyCam p={[0, 5.2, -4.9]} r={[0.6, 0.2, 0]} s={2.2} /></VaultRoom><Label3D p={[0.5, 6.2, -4.6]} text="HIDDEN CAMERA" w={2.1} color="#ff5a5a" /></ShotScene> },
    { cue: "films the", render: (d) => <ShotScene dur={d} cam={{ from: [-0.2, 3.4, -2.4], to: [-0.2, 3.1, -2.9], look: [2.2, 1.6, -4.6] }}><VaultRoom><VaultDoor p={[0, 2.6, -5.5]} /><Typing /></VaultRoom><Rec /></ShotScene> },
    { cue: "Then one", render: (d) => <ShotScene dur={d} sky={NIGHT} cam={{ from: [-20, 5, 30], to: [-12, 3.5, 22], look: [0, 3, 3], fov: 55 }}><City night><Drive x0={-25} x1={-2} z={6} /><Label3D p={[0, 8.6, 3]} text="SATURDAY" w={6} color="#ffffff" /></City></ShotScene> },
    { cue: "his crew", render: (d) => <ShotScene dur={d} cam={{ from: [-1, 3.8, 1.6], to: [-0.6, 4, 0.8], look: [0, 4.4, -1] }}><VaultRoom dark><SprayOn /></VaultRoom></ShotScene> },
    { cue: "so they", render: (d) => <ShotScene dur={d} cam={{ from: [4, 2.2, 5], to: [2.5, 2, 3], look: [0, 1.2, -2] }}><VaultRoom dark><HeatSensor p={[0, 4.5, -1]} sprayed={1} /><Sneak /></VaultRoom></ShotScene> },
    { cue: "They tape", render: (d) => <ShotScene dur={d} cam={{ from: [-1.4, 2.9, -0.8], to: [-1.9, 2.8, -2.2], look: [-2.9, 2.6, -5.2] }}><VaultRoom dark><VaultDoor p={[0, 2.6, -5.5]} /><Magnet plate /></VaultRoom><Label3D p={[-2.9, 3.4, -4.6]} text="MAGNET" w={1.6} /></ShotScene> },
    { cue: "so the", render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.7, 9], to: [0, 1.9, 5.5], look: [0, 2.4, -5] }}><VaultRoom><Opening /></VaultRoom></ShotScene> },
    { cue: "And they", render: (d) => <ShotScene dur={d} cam={{ from: [0, 2.4, 6], to: [0, 2, 4.2], look: [0, 1, 0], orbit: 0.4 }}><VaultRoom><Diamonds center={[0, 0.05, 0]} n={120} spread={5} s={1.1} /><Char role="thief" expr="laugh" arms="up" p={[-1.8, 0, 0.8]} h={1.8} /><Char role="thief" expr="smug" p={[1.8, 0, 0.6]} h={1.8} /></VaultRoom><Label3D p={[0, 4, 0]} text="$100,000,000" w={5} /></ShotScene> },
    { cue: "Nobody notices", render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.9, 5], to: [0, 1.9, 3.6], look: [0, 1.5, 0] }}><VaultRoom><VaultDoor p={[3.5, 2.6, -5.5]} open={1} /><Char role="guard" expr="shock" arms="up" p={[0, 0, 0]} h={1.9} /></VaultRoom><Label3D p={[0, 4.2, -1]} text="MONDAY" w={4} color="#ffffff" /></ShotScene> },
    { cue: "It's perfect", capTop: true, flash: true, render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.8, 7], to: [0, 1.8, 6], look: [0, 1.6, 0] }}><Closeup color="#c88a10" color2="#ffe58a" char={{ role: "thief", expr: "smug", arms: "cross" }} /></ShotScene> },
    { cue: "Except one", capTop: true, flash: true, render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.8, 7], to: [0, 1.8, 6], look: [0, 1.6, 0], shake: 0.04 }}><Closeup color="#1b2a6a" color2="#5a7aff" char={{ role: "thief", expr: "shock", arms: "up" }} /></ShotScene> },
    { cue: "and dumps", render: (d) => <ShotScene dur={d} sky={NIGHT} cam={{ from: [-3.2, 2.3, 4.5], to: [-2.2, 1.9, 3.2], look: [0, 0.6, -3.2] }}><NightRoad dump /></ShotScene> },
    { cue: "A farmer", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [0, 1.8, 6], to: [0, 1.6, 4.5], look: [0, 1, -1] }}><Woods><Char role="farmer" expr="shock" arms="up" p={[0.9, 0, 0]} h={1.9} /></Woods></ShotScene> },
    { cue: "Envelopes", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [0, 2.4, 2.2], to: [0, 1.9, 1.4], look: [0, 0.3, -0.6] }}><Woods><PaperNote p={[-0.3, 0.06, -0.4]} r={[-Math.PI / 2, 0, 0.2]} s={0.55} title="DIAMOND" lines={["CENTRE", "", "VAULT", "ENVELOPE", "No. 0172"]} color="#efe2c0" /></Woods></ShotScene> },
    { cue: "A receipt", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [0.4, 2.2, 2], to: [0.3, 1.7, 1.2], look: [0.3, 0.3, -0.6] }}><Woods><PaperNote p={[0.3, 0.07, -0.5]} r={[-Math.PI / 2, 0, -0.15]} s={0.5} title="RECEIPT" lines={["---------", "CUSTOMER:", "L. NOTARBARTOLO", "", "TOTAL  42.10"]} /></Woods></ShotScene> },
    { cue: "And a", render: (d) => <ShotScene dur={d} cam={{ from: [0.6, 2.4, 5.4], to: [0.4, 2.0, 4.0], look: [0, 1, 0] }}><Spot><Sandwich p={[0, 1, 0]} s={0.75} /><Label3D p={[0, 2.6, 0]} text="DNA" w={2} color="#7affb0" /></Spot></ShotScene> },
  ],
};
export default story;

// ---------------------------------------------------------------- helpers
const Float: React.FC<{ children: React.ReactNode }> = ({ children }) => { const { t } = useShot(); return <group position={[0, Math.sin(t * 2) * 0.08, 0]}>{children}</group>; };
const Desk: React.FC<{ y: number }> = ({ y }) => (<>
  <Box p={[-0.6, y + 0.75, -0.3]} s={[1.8, 0.08, 0.9]} c="#7a5236" />
  <Box p={[-0.6, y + 0.37, -0.3]} s={[1.6, 0.74, 0.7]} c="#6a4630" />
  <Box p={[-0.9, y + 0.95, -0.4]} s={[0.5, 0.3, 0.05]} c="#2a2e36" />
  <Box p={[-0.3, y + 0.82, -0.2]} s={[0.4, 0.05, 0.3]} c="#f0f0f0" />
</>);
const YearCounter: React.FC = () => { const { p } = useShot(); const days = Math.floor(ease(p) * 912); return <Label3D p={[-0.4, 7.4, -1.4]} text={`DAY ${days}`} w={3.2} color="#ffffff" />; };
const Magnet: React.FC<{ plate?: boolean }> = ({ plate }) => { const { p } = useShot(); const k = ease(Math.min(1, p * 1.6)); return (<>
  <Box p={[-2.75, 2.6, -5.1]} s={[0.25, 0.6, 0.25]} c="#c23a3a" /><Box p={[-3.05, 2.6, -5.1]} s={[0.25, 0.6, 0.25]} c="#3a5ac2" />
  {plate && <Box p={[-2.9, 2.6, -4.95 + (1 - k) * 0.9]} s={[0.8, 0.9, 0.04]} c="#9aa3ad" metal={0.4} rough={0.5} />}
</>); };
const Typing: React.FC = () => { const { t } = useShot(); return (<>
  <Keypad p={[2.4, 1.6, -5.3]} press={Math.floor(t * 4) % 12} />
  <Char role="guard" expr="neutral" p={[2.1, 0, -4.4]} h={1.9} />
</>); };
const Rec: React.FC = () => { const { t } = useShot(); return Math.sin(t * 6) > 0 ? <Label3D p={[-0.4, 3.6, -3.6]} text="● REC" w={0.7} color="#ff3030" /> : null; };
const Drive: React.FC<{ x0: number; x1: number; z: number }> = ({ x0, x1, z }) => { const { p } = useShot(); return <Car p={[x0 + (x1 - x0) * ease(p), 0, z]} c="#a8302a" lights />; };
const SprayOn: React.FC = () => { const { p } = useShot(); return (<>
  <HeatSensor p={[0, 4.5, -1]} sprayed={ease(p)} />
  <SprayCan p={[-1.05, 4.2, -0.8]} r={[0, 0, -0.5]} spraying />
</>); };
const Sneak: React.FC = () => { const { p } = useShot(); return <>{[0, 1, 2].map((i) => <Char key={i} role="thief" expr={i === 1 ? "smug" : "neutral"} p={[2.5 - p * 4 - i * 1.2, 0, -1.5 + i * 0.5]} h={1.8} walk={1} />)}</>; };
const Opening: React.FC = () => { const { p } = useShot(); return (<>
  <Box p={[0, 2.6, -6.02]} s={[4.2, 4.2, 0.05]} c="#e8f6ff" emissive="#bfe6ff" ei={2.5 * ease(Math.min(1, p * 1.5))} cast={false} />
  <VaultDoor p={[0, 2.6, -5.5]} open={0.9 * ease(Math.min(1, p * 1.3))} />
  <pointLight position={[0, 2.6, -4.5]} intensity={60 * ease(p)} color="#bfe6ff" distance={14} />
</>); };
const NightRoad: React.FC<{ speed?: boolean; dump?: boolean }> = ({ speed, dump }) => {
  const { p, t } = useShot();
  const off = speed ? (t * 30) % 4 : 0;
  return (<>
    <Lights sun={[-10, 14, 6]} intensity={2.4} ambient={1.6} color="#b0c0ff" ground="#384a60" skyc="#7090d0" />
    <Ground color="#141a16" />
    <group position={[-off, 0, 0]}><Highway /></group>
    <Forest n={70} zMin={-40} zMax={-6} c="#1f4a2a" />
    {speed && <Car p={[0, 0, 1.6]} c="#1c1f26" lights />}
    {speed && <Char role="thief" expr="shock" p={[0.2, 1.0, 1.6]} h={0.9} face />}
    {dump && <pointLight position={[-1, 4, -1.5]} intensity={45} color="#ffd9a0" distance={14} />}
    {dump && <>
      <Car p={[2 + ease(Math.max(0, p - 0.45) * 2) * 30, 0, 1.6]} c="#a8302a" lights />
      {[[-0.8, -3.6], [0.3, -4.2], [-0.1, -3.2]].map(([x, z], i) => { const k = ease(Math.min(1, p * 2.4 - i * 0.2)); return <TrashBag key={i} p={[x * k + 1.6 * (1 - k), 1.4 * Math.sin(Math.PI * k), z * k + 1.6 * (1 - k)]} r={i} s={0.8} />; })}
    </>}
  </>);
};
const Woods: React.FC<{ children?: React.ReactNode }> = ({ children }) => (<>
  <Lights sun={[6, 12, 8]} intensity={2.2} area={15} />
  <Ground color="#4f7a3a" />
  <Forest n={45} zMin={-30} zMax={-3} xr={25} seed={9} />
  <TrashBag p={[-1.3, 0, -1.2]} s={0.9} /><TrashBag p={[-0.5, 0, -1.9]} s={0.8} r={1} />
  {children}
</>);
