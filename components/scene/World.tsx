"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Stream } from "@/lib/site";
import Exhibits from "./Exhibits";
import Facade from "./Facade";
import { Zone, paint } from "./kit";
import Rig from "./Rig";
import Rooms from "./Rooms";

const skyMap = paint(4, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#5f9bd8");
  g.addColorStop(0.36, "#a9cdee");
  g.addColorStop(0.5, "#eef4f9");
  g.addColorStop(1, "#eef4f9");
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 512);
});

function Sky() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => { ref.current!.position.copy(camera.position); });
  return (
    <mesh ref={ref} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[90, 32, 24]} />
      <meshBasicMaterial map={skyMap} side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * Mounts only once every texture and logo in the Suspense boundary has loaded, then waits for two drawn frames:
 * the first one compiles the shaders and can take a while, so the doors must stay closed until it is done.
 */
function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => { if (++frames.current === 3) onReady(); });
  return null;
}

/**
 * Compiles every shader in the scene before the first frame draws it. With the browser's parallel shader compile
 * (most GPUs), this happens off the main thread instead of freezing the page for the first frame. The doors stay
 * closed until <Ready> sees drawn frames, so nothing is visible meanwhile.
 */
function Precompile() {
  const { gl, scene, camera, setFrameloop } = useThree();
  useLayoutEffect(() => {
    let live = true;
    setFrameloop("never");
    gl.compileAsync(scene, camera)
      .catch(() => {}) // drawing compiles anything left over, as before
      .finally(() => { if (live) setFrameloop("always"); });
    return () => { live = false; setFrameloop("always"); };
  }, [gl, scene, camera, setFrameloop]);
  return null;
}

type Props = { streams: Stream[]; directorPhoto: string | null; onReady: () => void };

export default function World({ streams, directorPhoto, onReady }: Props) {
  // Slower phones and laptops drop resolution instead of dropping frames.
  const [dpr, setDpr] = useState(1.5);
  return (
    <Canvas
      shadows="percentage"
      dpr={dpr}
      camera={{ fov: 45, near: 0.1, far: 120, position: [-3.4, 1.5, 11.2] }}
      gl={{ toneMapping: THREE.NeutralToneMapping, powerPreference: "high-performance" }}
      eventSource={typeof document === "undefined" ? undefined : document.body}
      eventPrefix="client"
    >
      <fog attach="fog" args={["#e8eef5", 14, 62]} />
      <PerformanceMonitor onChange={({ factor }) => setDpr(Math.round((0.7 + factor * 0.8) * 10) / 10)} />
      <Rig />
      <Suspense fallback={null}>
        <Environment resolution={128} frames={1} environmentIntensity={0.55}>
          <color attach="background" args={["#b9c6d6"]} />
          <Lightformer form="rect" intensity={3} position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 14, 1]} />
          <Lightformer form="rect" intensity={2.4} position={[-8, 3, 5]} rotation={[0, Math.PI / 2, 0]} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={1.6} position={[4, 2, 9]} rotation={[0, Math.PI, 0]} scale={[7, 1.2, 1]} />
          <Lightformer form="rect" color="#1c2536" intensity={1} position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[20, 20, 1]} />
        </Environment>
        <Sky />
        <Zone from={99} to={-1}><Facade streams={streams} /></Zone>
        <Rooms directorPhoto={directorPhoto} />
        <Exhibits />
        <Precompile />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
