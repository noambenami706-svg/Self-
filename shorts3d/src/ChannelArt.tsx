import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Char, ShotScene } from "./kit";
import { Closeup, Diamonds, VaultDoor, VaultRoom } from "./sets";
import { useFont, useSpritesReady } from "./Short";

export type ArtProps = { title: string; tagline: string };

const Canvas3D: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} shadows camera={{ fov: 42, position: [0, 2, 10] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15, preserveDrawingBuffer: true }}>
      {children}
    </ThreeCanvas>
  );
};

/** 800x800 avatar: the smug thief on a gold burst with a few diamonds. Reads at 48px (no text). */
export const Profile: React.FC<ArtProps> = () => {
  useFont(); const ready = useSpritesReady();
  if (!ready) return <AbsoluteFill style={{ background: "#000" }} />;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Canvas3D>
        <ShotScene dur={1} cam={{ from: [0, 2.0, 4.4], look: [0, 1.75, 0], fov: 40 }}>
          <Closeup color="#b8740a" color2="#ffe58a" char={{ role: "thief", expr: "smug", arms: "cross" }} />
          <pointLight position={[0, 1, 3]} intensity={20} color="#ffffff" />
          <Diamonds center={[0, 0.25, 1.7]} n={22} spread={2.6} s={0.75} />
        </ShotScene>
      </Canvas3D>
    </AbsoluteFill>
  );
};

/** 2560x1440 banner: open vault + diamonds + thief (left) and shocked guard (right); title inside the
 *  1546x423 safe area that every device shows. */
export const Banner: React.FC<ArtProps> = ({ title, tagline }) => {
  useFont(); const ready = useSpritesReady();
  if (!ready) return <AbsoluteFill style={{ background: "#000" }} />;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Canvas3D>
        <ShotScene dur={1} cam={{ from: [0, 2.3, 8.4], look: [0, 2.3, -2], fov: 44 }}>
          <VaultRoom>
            <VaultDoor p={[0, 2.6, -5.5]} open={0} />
            <pointLight position={[0, 2.6, -4.6]} intensity={40} color="#ffd36a" distance={8} />
            <Diamonds center={[0, 0.05, 0.6]} n={110} spread={6} s={1.1} />
            <Char role="thief" expr="laugh" arms="up" p={[-4.3, 0, 1.4]} h={2.6} />
            <Char role="guard" expr="shock" arms="up" p={[4.3, 0, 1.4]} h={2.7} flip />
          </VaultRoom>
        </ShotScene>
      </Canvas3D>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", fontFamily: "InterBlack" }}>
        <div style={{ fontSize: 165, color: "#fff", letterSpacing: 2, WebkitTextStroke: "14px #111", paintOrder: "stroke fill",
          textShadow: "0 14px 0 #111", lineHeight: 1 }}>{title.toUpperCase()}</div>
        <div style={{ marginTop: 34, fontSize: 60, color: "#ffe23a", WebkitTextStroke: "8px #111", paintOrder: "stroke fill" }}>{tagline}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
