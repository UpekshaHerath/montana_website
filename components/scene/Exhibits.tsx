"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Many, Zone, mat, unitBox } from "./kit";
import { steps } from "@/lib/scroll";
import { EXHIBIT_Z } from "./Rig";

type V3 = [number, number, number];
const ball = new THREE.SphereGeometry(1, 24, 16);
const rod = new THREE.CylinderGeometry(1, 1, 1, 10);
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Physical Science: Newton's cradle. */
function Cradle() {
  const balls = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const s = still() ? 0.6 : Math.sin(clock.elapsedTime * 2.6);
    balls.current.forEach((b, i) => {
      if (b) b.rotation.z = i === 0 ? Math.min(0, -s) * 0.75 : i === 4 ? Math.max(0, -s) * 0.75 : 0;
    });
  });
  const r = 0.17;
  return (
    <group position={[0, 0.02, 0]} rotation={[0, -0.35, 0]}>
      <mesh position={[0, 0.05, 0]} material={mat.wood} castShadow receiveShadow><boxGeometry args={[1.9, 0.1, 0.95]} /></mesh>
      {[-0.4, 0.4].map((z) => (
        <group key={z}>
          <mesh position={[0, 1.55, z]} rotation={[0, 0, Math.PI / 2]} scale={[0.028, 1.74, 0.028]} geometry={rod} material={mat.steel} castShadow />
          {[-0.86, 0.86].map((x) => (
            <mesh key={x} position={[x, 0.82, z]} scale={[0.028, 1.48, 0.028]} geometry={rod} material={mat.steel} castShadow />
          ))}
        </group>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} ref={(g) => { balls.current[i] = g; }} position={[(i - 2) * r * 2, 1.55, 0]}>
          <mesh position={[0, -1.05, 0]} scale={r} geometry={ball} material={i === 0 || i === 4 ? mat.amberMetal : mat.steel} castShadow />
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0, -0.5, s * 0.2]} rotation={[-s * 0.39, 0, 0]} scale={[0.006, 1.06, 0.006]} geometry={rod} material={mat.dark} />
          ))}
        </group>
      ))}
    </group>
  );
}

/** Biological Science: DNA double helix. */
function Helix() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (!still()) g.current!.rotation.y = clock.elapsedTime * 0.35; });
  const { a, b, rungsA, rungsB } = useMemo(() => {
    const a: { at: V3; scale: V3 }[] = [];
    const b: typeof a = [];
    const rungsA: { at: V3; rot: V3; scale: V3 }[] = [];
    const rungsB: typeof rungsA = [];
    for (let i = 0; i < 76; i++) {
      const t = i * 0.115;
      const y = 0.12 + i * 0.0265;
      const [x, z] = [Math.cos(t) * 0.48, Math.sin(t) * 0.48];
      a.push({ at: [x, y, z], scale: [0.068, 0.068, 0.068] });
      b.push({ at: [-x, y, -z], scale: [0.068, 0.068, 0.068] });
      if (i % 5 === 2) {
        rungsA.push({ at: [x / 2, y, z / 2], rot: [0, -t, Math.PI / 2], scale: [0.03, 0.46, 0.03] });
        rungsB.push({ at: [-x / 2, y, -z / 2], rot: [0, -t, Math.PI / 2], scale: [0.03, 0.46, 0.03] });
      }
    }
    return { a, b, rungsA, rungsB };
  }, []);
  return (
    <group ref={g} rotation={[0, 0.6, 0]}>
      <Many geometry={ball} m={mat.navy} items={a} cast />
      <Many geometry={ball} m={mat.teal} items={b} cast />
      <Many geometry={rod} m={mat.amber} items={rungsA} cast />
      <Many geometry={rod} m={mat.white} items={rungsB} cast />
    </group>
  );
}

/** Commerce: rising coin stacks. */
function Coins() {
  const items = useMemo(() => {
    const out: { at: V3; rot: V3 }[] = [];
    [4, 8, 13, 20].forEach((n, k) => {
      for (let i = 0; i < n; i++)
        out.push({ at: [-0.78 + k * 0.52, 0.045 + i * 0.086, 0.18 - k * 0.12 + Math.sin(i * 2.3 + k) * 0.012], rot: [0, i, 0] });
    });
    return out;
  }, []);
  const coin = useMemo(() => {
    const p = [[0, 0.03], [0.17, 0.03], [0.185, 0.04], [0.225, 0.04], [0.235, 0.028], [0.235, -0.028], [0.225, -0.04], [0, -0.04]];
    return new THREE.LatheGeometry(p.reverse().map(([x, y]) => new THREE.Vector2(x, y)), 36);
  }, []);
  return <group rotation={[0, 0.25, 0]}><Many geometry={coin} m={mat.amberMetal} items={items} cast /></group>;
}

function gear(teeth: number, r: number) {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    ([[0, r - 0.05], [0.22, r - 0.05], [0.32, r + 0.06], [0.68, r + 0.06], [0.78, r - 0.05]] as const).forEach(([f, d], k) => {
      const [x, y] = [Math.cos(a + (f - 0.5) * step) * d, Math.sin(a + (f - 0.5) * step) * d];
      if (i === 0 && k === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  const hole = (x: number, y: number, q: number) => s.holes.push(new THREE.Path().absarc(x, y, q, 0, Math.PI * 2, true));
  hole(0, 0, r * 0.16);
  for (let i = 0; i < 5; i++) hole(Math.cos(i * 1.2566) * r * 0.55, Math.sin(i * 1.2566) * r * 0.55, r * 0.19);
  return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2, curveSegments: 16 });
}
const GEARS = [
  { teeth: 20, r: 0.62, at: [-0.3, 0.76, 0] as V3, m: mat.navy, phase: 0 },
  { teeth: 12, r: 0.372, at: [0.56, 1.26, 0] as V3, m: mat.amberMetal, phase: 0 },
  { teeth: 10, r: 0.31, at: [0.555, 0.4, 0] as V3, m: mat.steel, phase: 0 },
].map((g, i, all) => {
  // Line a gap of each small gear up with a tooth of the big one.
  const a = Math.atan2(g.at[1] - all[0].at[1], g.at[0] - all[0].at[0]);
  const phase = i ? a + Math.PI + Math.PI / g.teeth + (all[0].teeth / g.teeth) * a : 0;
  return { ...g, phase, geometry: gear(g.teeth, g.r), ratio: i ? -all[0].teeth / g.teeth : 1 };
});

/** Technology: a meshing gear train. */
function Gears() {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = still() ? 0 : clock.elapsedTime * 0.3;
    GEARS.forEach((g, i) => { refs.current[i]!.rotation.z = g.phase + t * g.ratio; });
  });
  return (
    <group rotation={[0, 0.3, 0]}>
      {GEARS.map((g, i) => (
        <group key={i} position={g.at}>
          <mesh ref={(x) => { refs.current[i] = x; }} geometry={g.geometry} material={g.m} castShadow receiveShadow />
          <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[g.r * 0.15, 0.42, g.r * 0.15]} geometry={rod} material={mat.dark} castShadow />
        </group>
      ))}
      <mesh position={[0.1, 0.85, -0.17]} material={mat.white} castShadow receiveShadow><boxGeometry args={[1.95, 1.7, 0.06]} /></mesh>
    </group>
  );
}

function page(lift: number) {
  const g = new THREE.PlaneGeometry(0.86, 1.1, 18, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getX(i) + 0.43) / 0.86;
    const y = p.getY(i);
    p.setXYZ(i, t * 0.86 * Math.cos(lift * (1 - t * 0.35)), Math.sin(t * Math.PI * 0.85) * 0.13 + t * Math.sin(lift) * 0.8, -y);
  }
  g.computeVertexNormals();
  return g;
}
const PAGES = [0.04, 0.12, 0.24, 0.5, 0.85].map(page);
const paper = new THREE.MeshStandardMaterial({ color: "#fffaf0", roughness: 0.95, side: THREE.DoubleSide });
const COVERS = [mat.navy, mat.amber, mat.teal, mat.red];

/** Arts: an open book on a stack. */
function Books() {
  return (
    <group rotation={[0, -0.3, 0]}>
      {COVERS.map((m, i) => (
        <group key={i} position={[0, 0.12 + i * 0.22, 0]} rotation={[0, [0.1, -0.16, 0.22, -0.05][i], 0]}>
          <mesh geometry={unitBox} material={paper} scale={[1.22, 0.15, 0.86]} castShadow receiveShadow />
          {[-0.09, 0.09].map((y) => <mesh key={y} position={[0, y, 0]} geometry={unitBox} material={m} scale={[1.3, 0.03, 0.94]} castShadow receiveShadow />)}
          <mesh position={[0, 0, 0.45]} geometry={unitBox} material={m} scale={[1.3, 0.2, 0.04]} />
        </group>
      ))}
      <group position={[0, 1.1, 0]} rotation={[0.32, 0, 0]}>
        <mesh geometry={unitBox} material={mat.navy} scale={[1.8, 0.03, 1.18]} castShadow />
        {[1, -1].map((s) => (
          <group key={s} scale={[s, 1, 1]} position={[0, 0.03, 0]}>
            {PAGES.map((g, i) => <mesh key={i} geometry={g} material={paper} castShadow receiveShadow />)}
          </group>
        ))}
      </group>
    </group>
  );
}

/** The object sinks into its plinth while a subject's teachers are on show above it. */
function Turn({ stream, children }: { stream: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = ref.current!;
    const goal = (steps[stream] ?? -1) >= 0 ? 0 : 1;
    const s = still() ? goal : THREE.MathUtils.damp(g.scale.x, goal, 6, Math.min(dt, 0.1));
    g.visible = s > 0.01;
    g.scale.setScalar(Math.max(s, 0.001));
    g.rotation.y = (1 - s) * 2.5;
  });
  return <group ref={ref} position={[0, 0.72, 0]}>{children}</group>;
}

const ITEMS = [Cradle, Helix, Coins, Gears, Books];

export default function Exhibits() {
  return ITEMS.map((Item, i) => (
    <Zone key={i} from={99} to={EXHIBIT_Z[i] - 1}>
    <group position={[(i % 2 ? -1 : 1) * 2.6, 0, EXHIBIT_Z[i]]}>
      <mesh position={[0, 0.3, 0]} material={mat.navy} castShadow receiveShadow><cylinderGeometry args={[1.15, 1.2, 0.6, 64]} /></mesh>
      <mesh position={[0, 0.63, 0]} material={mat.amber} receiveShadow><cylinderGeometry args={[1.17, 1.17, 0.06, 64]} /></mesh>
      <mesh position={[0, 0.69, 0]} material={mat.white} receiveShadow><cylinderGeometry args={[1.1, 1.1, 0.06, 64]} /></mesh>
      <Turn stream={i}><Item /></Turn>
    </group>
    </Zone>
  ));
}
