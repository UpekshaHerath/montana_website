"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Stream } from "@/lib/site";
import { Box, Logo, Many, Tree, mat, paint, unitBox } from "./kit";
import { view } from "./Rig";

const ribs = [-1, 1].flatMap((side) =>
  Array.from({ length: 34 }, (_, i) => ({
    at: [side * (0.25 + i * 0.135), 7.15, 0.12] as [number, number, number],
    scale: [0.07, 1.9, 0.14] as [number, number, number],
  })),
);

const colors = ["#00235b", "#1f8a8c", "#c97a00", "#3c4a63", "#a63a28"];
const poster = (s: Stream, i: number) => {
  const map = paint(360, 500, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 360, 500);
    c.fillStyle = colors[i];
    c.fillRect(18, 18, 324, 250);
    c.fillStyle = "#fff";
    c.font = "800 46px sans-serif";
    s.name.split(" ").forEach((w, k) => c.fillText(w, 38, 90 + k * 54));
    c.fillStyle = "#26324a";
    c.font = "600 25px sans-serif";
    s.subjects.slice(0, 4).forEach((x, k) => c.fillText(x.name, 24, 320 + k * 42));
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
};

export default function Facade({ streams }: { streams: Stream[] }) {
  const posters = useMemo(() => streams.map(poster), [streams]);
  const doors = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const open = THREE.MathUtils.smoothstep(view.u, 0.2, 0.62) * 1.75;
    doors.current[0]!.position.x = -0.93 - open;
    doors.current[1]!.position.x = 0.93 + open;
  });

  return (
    <group position={[0, 0, 0.05]}>
      <Box size={[60, 0.2, 30]} at={[0, -0.1, 15]} m={mat.concrete} />
      {/* upper wall: dark panels, ribbed vents, concrete canopy */}
      <Box size={[24, 5, 0.3]} at={[0, 5.9, -0.15]} m={mat.panel} />
      {[-9.4, -5.3, 5.3, 9.4].map((x) => <Box key={x} size={[0.12, 5, 0.12]} at={[x, 5.9, 0.05]} m={mat.panelDark} />)}
      <Box size={[24, 0.14, 0.16]} at={[0, 6.05, 0.06]} m={mat.panelDark} />
      <Many geometry={unitBox} m={mat.rib} items={ribs} />
      <Box size={[26, 0.5, 6]} at={[0, 8.6, 2.6]} rot={[-0.1, 0, 0]} m={mat.concrete} />
      <Box size={[1.2, 9, 1.4]} at={[-11.2, 4.4, 1.2]} m={mat.concrete} />

      {/* sign */}
      <Box size={[9.6, 2.6, 0.4]} at={[0, 4.75, 0.3]} m={mat.panel} cast />
      <group position={[-2.75, 3.72, 0.54]}>
        <Logo part="mark" height={2.05} depth={0.16} navy={mat.steel} amber={mat.amberMetal} />
      </group>
      <group position={[1.35, 3.88, 0.54]}>
        <Logo part="word" height={1.7} depth={0.14} navy={mat.steel} amber={mat.amberMetal} />
      </group>

      {/* entrance */}
      {[-2, 2].map((x) => <Box key={x} size={[0.2, 3.4, 0.4]} at={[x, 1.7, 0]} m={mat.steel} cast />)}
      <mesh position={[0, 3.3, 0.12]} rotation={[0, 0, Math.PI / 2]} material={mat.steel}>
        <cylinderGeometry args={[0.2, 0.2, 3.9, 20]} />
      </mesh>
      {[0, 1].map((i) => (
        <group key={i} ref={(g) => { doors.current[i] = g; }} position={[i ? 0.93 : -0.93, 0, -0.1]}>
          <Box size={[1.8, 3, 0.03]} at={[0, 1.55, 0]} m={mat.glass} />
          <Box size={[1.84, 0.08, 0.07]} at={[0, 0.06, 0]} m={mat.steel} />
          <Box size={[0.05, 1, 0.1]} at={[i ? -0.7 : 0.7, 1.4, 0.07]} m={mat.steel} />
          <Box size={[0.05, 3, 0.07]} at={[i ? -0.9 : 0.9, 1.55, 0]} m={mat.steel} />
        </group>
      ))}

      {/* shopfront */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 7, 0, 0]}>
          <Box size={[9.8, 3, 0.04]} at={[0, 1.7, 0]} m={mat.glass} />
          <Box size={[9.8, 0.4, 0.3]} at={[0, 0.2, 0]} m={mat.navy} />
          {[-1.7, 1.7].map((x) => <Box key={x} size={[0.08, 3, 0.12]} at={[x, 1.8, 0]} m={mat.panelDark} />)}
          <Box size={[5.9, 3.4, 0.1]} at={[s * 2.1, 1.7, -1.6]} m={mat.wall} />
        </group>
      ))}
      {posters.map((m, i) => (
        <mesh key={i} position={[-8.6 + i * 1.05, 1.55, 0.06]} material={m}>
          <planeGeometry args={[0.86, 1.2]} />
        </mesh>
      ))}

      <Tree at={[-7.4, 0, 3.6]} scale={1.25} />
      <Tree at={[8.4, 0, 3.4]} scale={1.1} seed={8} />
    </group>
  );
}
