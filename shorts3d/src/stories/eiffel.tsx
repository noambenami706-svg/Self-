import React from "react";
import { Box, Char, Ground, Lights, ShotScene, useShot, ease } from "../kit";
import { Closeup, Coins, EiffelTower, Label3D, Newspaper, PaperNote, ParisWorld, Paris, Suite, Suitcase, Tracks, Train } from "../sets";
import type { Story } from "../Short";

const GOLD: [string, string] = ["#5b7fd6", "#ffc58a"];
const DAY: [string, string] = ["#4f95e8", "#cfe7ff"];
const NIGHT: [string, string] = ["#0b1530", "#2a3a6a"];

const Dealers: React.FC<{ wifeExpr?: string; dealerExpr?: string; hideWife?: boolean }> = ({ wifeExpr = "neutral", dealerExpr = "neutral", hideWife }) => (
  <>
    {[-1.6, 0, 1.6].map((x, i) => <Char key={"b" + i} role="dealer" expr={i === 1 ? dealerExpr : "neutral"} p={[x, 0, -1.5]} h={1.8} />)}
    {[-1.6, 1.6].map((x, i) => <Char key={"f" + i} role="dealer" expr="neutral" p={[x, 0, 1.6]} h={1.8} />)}
    {!hideWife && <Char role="wife" expr={wifeExpr} arms={wifeExpr === "angry" ? "point" : "down"} red={wifeExpr === "angry"} p={[0.9, 0, -1.9]} h={1.65} />}
  </>
);

const TowerHook: React.FC = () => {
  const { p } = useShot();
  return <ParisWorld golden><Char role="conman" expr="smug" arms="point" p={[3.2, 0, 11]} h={2} /></ParisWorld>;
};

const story: Story = {
  id: "eiffel",
  shots: [
    { cue: "He sold", render: (d) => <ShotScene dur={d} sky={GOLD} cam={{ from: [5, 1.2, 15], to: [3.5, 2.2, 12.5], look: [1, 3, 6], lookTo: [0, 9, 0], fov: 50 }}><TowerHook /></ShotScene> },
    { cue: "You see", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [0, 1.6, 6], to: [0, 1.6, 4.6], look: [0, 1.6, 0] }}>
        <Lights /><Ground color="#9db08a" /><Spin><Newspaper p={[0, 1.6, 0]} headline="TOWER|RUSTING!" sub="Repairs to cost a fortune" /></Spin><Label3D p={[0, 4.1, 0.5]} text="1925" w={3} /></ShotScene> },
    { cue: "and the Paris", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [7, 4, 9], to: [5, 12, 7], look: [0, 6, 0], lookTo: [0, 16, 0], fov: 48 }}><ParisWorld rust={1} /></ShotScene> },
    { cue: "and fixing", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [0, 2.5, 12], to: [0, 3, 9], look: [0, 3, 0] }}><ParisWorld rust={1}><Coins center={[0, 0, 4]} n={40} /></ParisWorld><Label3D p={[0, 6.4, 3]} text="$$$$$" w={5} /></ShotScene> },
    { cue: "So he prints", render: (d) => <ShotScene dur={d} cam={{ from: [0, 3.2, 4.2], to: [0, 2.6, 3.1], look: [0, 1, 0] }}>
        <Suite><Box p={[0, 0.85, 0.6]} s={[2.4, 0.08, 1.2]} c="#6a3e24" /><PaperNote p={[0, 0.92, 0.7]} r={[-Math.PI / 2, 0, 0]} s={0.45} title="MINISTRY OF" lines={["POSTS & TELEGRAPHS", "", "OFFICIAL", "TENDER", "", "[ STAMP ]"]} />
        <Char role="conman" expr="smug" p={[0, 0, -0.4]} h={2} /></Suite></ShotScene> },
    { cue: "books a", render: (d) => <ShotScene dur={d} sky={GOLD} cam={{ from: [-20, 14, 30], to: [-8, 6, 18], look: [0, 3, 0], lookTo: [-4, 4, 6] }}><ParisWorld golden><Box p={[-4, 3, 6]} s={[6, 6, 4]} c="#f4ead6" /><Box p={[-4, 6.5, 6]} s={[5.6, 1.2, 3.6]} c="#4f5b70" /><Label3D p={[-4, 8.4, 8]} text="GRAND HOTEL" w={5} color="#ffffff" /></ParisWorld></ShotScene> },
    { cue: "and invites", render: (d) => <ShotScene dur={d} cam={{ from: [0, 5, 8], to: [0, 3.6, 6], look: [0, 1, 0], orbit: 0.5 }}><Suite><Dealers hideWife /><Char role="conman" expr="smug" arms="point" p={[-3, 0, 0]} h={2} /></Suite></ShotScene> },
    { cue: "Gentlemen", flash: true, render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.8, 7], to: [0, 1.8, 6], look: [0, 1.6, 0] }}><Closeup color="#5a2bb5" color2="#b98cff" char={{ role: "conman", expr: "smug", arms: "point" }} /></ShotScene>, capTop: true },
    { cue: "Seven thousand", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [24, 6, 30], to: [14, 9, 26], look: [0, 12, 0], orbit: 0.4, fov: 50 }}><ParisWorld /><Label3D p={[0, 17, 6]} text="7,000 TONS" w={12} /></ShotScene> },
    { cue: "Tell no", render: (d) => <ShotScene dur={d} cam={{ from: [-1, 2, 3.4], to: [-1, 2, 2.8], look: [-1, 1.8, 0] }}><Suite><Char role="conman" expr="smug" arms="cross" p={[-1, 0, 0]} h={2} /></Suite></ShotScene> },
    { cue: "But one", render: (d) => <ShotScene dur={d} cam={{ from: [0.9, 2.2, 3.6], to: [0.9, 2, 2.4], look: [0.5, 1.4, -1.8] }}><Suite><Dealers wifeExpr="neutral" /></Suite></ShotScene> },
    { cue: "Since when", flash: true, capTop: true, render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.8, 7], to: [0, 1.8, 6], look: [0, 1.6, 0], shake: 0.03 }}><Closeup color="#b52b2b" color2="#ff9a7a" char={{ role: "wife", expr: "angry", arms: "point", red: true }} /></ShotScene> },
    { cue: "So he does", render: (d) => <ShotScene dur={d} cam={{ from: [-6, 2.5, 6], to: [-4, 2, 3], look: [-3, 1.5, 0] }}><Suite><Dealers /><Char role="conman" expr="neutral" p={[-3, 0, 0]} h={2} /></Suite></ShotScene> },
    { cue: "He confesses", flash: true, capTop: true, render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.8, 7.5], to: [0, 1.8, 6], look: [0, 1.6, 0] }}><Closeup color="#d9a21b" color2="#ffe58a" char={{ role: "conman", expr: "shock", arms: "up" }} /></ShotScene> },
    { cue: "He leans", render: (d) => <ShotScene dur={d} cam={{ from: [0, 2, 4.5], to: [0, 2, 3.5], look: [0, 1.7, 0] }}><Suite><Char role="conman" expr="smug" p={[-0.6, 0, 0]} h={2} lean={-0.18} /><Char role="dealer" expr="shock" p={[0.7, 0, 0]} h={1.8} /></Suite></ShotScene> },
    { cue: "My salary", capTop: true, render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.8, 7], to: [0, 1.8, 6.2], look: [0, 1.6, 0] }}><Closeup color="#1f7a4a" color2="#7ae0a0" char={{ role: "conman", expr: "smug", arms: "shake" }} /></ShotScene> },
    { cue: "And the dealer relaxes", render: (d) => <ShotScene dur={d} cam={{ from: [0.7, 2, 3.6], to: [0.7, 2, 3], look: [0.7, 1.6, 0] }}><Suite><Char role="dealer" expr="laugh" p={[0.7, 0, 0]} h={1.8} /><Char role="conman" expr="smug" p={[-0.7, 0, 0]} h={2} /></Suite></ShotScene> },
    { cue: "Because a crooked", render: (d) => <ShotScene dur={d} cam={{ from: [-0.3, 2.4, 5.4], to: [-0.3, 2, 4.2], look: [-0.3, 1.2, 0] }}><Suite><Char role="conman" expr="happy" arms="point" p={[-0.8, 0, 0]} h={2} /><Box p={[0.3, 1.05, 0.4]} s={[0.5, 0.3, 0.3]} c="#5f9e5a" /></Suite></ShotScene> },
    { cue: "That's the most", render: (d) => <ShotScene dur={d} sky={GOLD} cam={{ from: [30, 18, 30], to: [22, 14, 24], look: [0, 8, 0], orbit: 0.6, fov: 50 }}><ParisWorld golden /></ShotScene> },
    { cue: "So he pays", render: (d) => <ShotScene dur={d} cam={{ from: [0, 3, 3.4], to: [0, 2.4, 2.4], look: [0, 0.9, 0] }}><Suite><Suitcase p={[0, 0.86, 0.1]} open={1} s={0.8} /></Suite></ShotScene> },
    { cue: "and by morning", render: (d) => <ShotScene dur={d} sky={NIGHT} cam={{ from: [6, 2, 12], to: [-4, 3, 12], look: [0, 1.5, 0], lookTo: [-6, 1.5, 0] }}><NightRide /></ShotScene> },
    { cue: "And the dealer never", render: (d) => <ShotScene dur={d} cam={{ from: [0, 2.2, 4.4], to: [0, 2, 3.2], look: [0, 1.5, 0] }}><Dark><Char role="dealer" expr="shock" p={[0, 0, 0]} h={1.9} /></Dark></ShotScene> },
    { cue: "He's too", capTop: true, flash: true, render: (d) => <ShotScene dur={d} cam={{ from: [0, 1.8, 7], to: [0, 1.8, 6], look: [0, 1.6, 0] }}><Closeup color="#8a1a2a" color2="#ff7a8a" char={{ role: "dealer", expr: "angry", red: true }} /></ShotScene> },
    { cue: "So a month", render: (d) => <ShotScene dur={d} sky={DAY} cam={{ from: [2, 1.6, 13], to: [6, 6, 26], look: [1.5, 2, 8], lookTo: [0, 10, 0], fov: 50 }}><ParisWorld><Char role="conman" expr="smug" arms="cross" p={[1.5, 0, 9]} h={2} /></ParisWorld></ShotScene> },
  ],
};
export default story;

const Spin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { p } = useShot(); const k = ease(Math.min(1, p * 2.2));
  return <group rotation={[0, (1 - k) * Math.PI * 3, (1 - k) * 0.6]} scale={0.2 + 0.8 * k}>{children}</group>;
};
const NightRide: React.FC = () => {
  const { p } = useShot();
  return (<>
    <Lights sun={[-10, 12, 8]} color="#b8c6ff" intensity={2.2} ambient={1.3} ground="#304060" skyc="#7090d0" />
    <Ground color="#2e4a3e" /><Tracks />
    <Train x={10 - p * 16} night />
    <mesh position={[-30, 30, -80]}><sphereGeometry args={[5, 24, 16]} /><meshBasicMaterial color="#fff6d8" /></mesh>
    <Label3D p={[-6, 5.2, 0]} text="→ VIENNA" w={6} color="#ffffff" />
  </>);
};
const Dark: React.FC<{ children: React.ReactNode }> = ({ children }) => (<>
  <ambientLight intensity={0.9} /><spotLight position={[0, 6, 3]} angle={0.5} penumbra={0.6} intensity={300} castShadow color="#ffe0b0" />
  <Box p={[0, -0.05, 0]} s={[20, 0.1, 20]} c="#3a2a24" /><Box p={[0, 3, -3]} s={[20, 6, 0.2]} c="#4a3a34" />{children}
</>);
