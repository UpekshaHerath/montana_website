"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Box, Logo, Many, Tree, Zone, mat, paint, seeded, unitBox } from "./kit";

type V3 = [number, number, number];
type Item = { at: V3; rot?: V3; scale: V3 };
const H = 4.6;

/* ---------- shell shared by lobby, hall, classroom and director's room (z 0 to -70) ---------- */

const lights: Item[] = [];
for (let z = -3; z > -69; z -= 3.25) for (const x of [-3.4, 0, 3.4]) lights.push({ at: [x, H - 0.01, z], scale: [1.1, 0.03, 0.34] });

const windows: Item[] = [];
const mullions: Item[] = [];
for (let z = -13.75; z > -46; z -= 3.25) {
  for (const x of [-5.97, 5.97]) {
    windows.push({ at: [x, 2.45, z], scale: [0.04, 2.5, 2.1] });
    mullions.push({ at: [x, 2.45, z], scale: [0.1, 2.5, 0.06] }, { at: [x, 1.18, z], scale: [0.24, 0.06, 2.3] });
  }
}
const portals: Item[] = [-13, -20.25, -26.75, -33.25, -39.75, -46.5].flatMap((z): Item[] => [
  { at: [-5.8, H / 2, z], scale: [0.4, H, 0.4] },
  { at: [5.8, H / 2, z], scale: [0.4, H, 0.4] },
  { at: [0, H - 0.2, z], scale: [11.2, 0.4, 0.4] },
]);

function Shell() {
  return (
    <group>
      <Box size={[12, 0.2, 70]} at={[0, -0.1, -35]} m={mat.floor} />
      <Box size={[12, 0.2, 70]} at={[0, H + 0.1, -35]} m={mat.ceiling} />
      <Box size={[0.2, H, 70]} at={[-6.1, H / 2, -35]} m={mat.wall} />
      <Box size={[0.2, H, 70]} at={[6.1, H / 2, -35]} m={mat.wall} />
      {[-5.98, 5.98].map((x) => <Box key={x} size={[0.06, 0.16, 70]} at={[x, 0.08, -35]} m={mat.navy} />)}
      <Many geometry={unitBox} m={mat.light} items={lights} />
      <Many geometry={unitBox} m={mat.daylight} items={windows} />
      <Many geometry={unitBox} m={mat.white} items={mullions} />
      <Many geometry={unitBox} m={mat.navy} items={portals} />
    </group>
  );
}

/* ---------- lobby ---------- */

function Plant({ at, scale = 1 }: { at: V3; scale?: number }) {
  const leaves = useMemo(() => {
    const r = seeded(77);
    return Array.from({ length: 26 }, (_, i): Item => {
      const a = i * 2.4;
      const tilt = 0.25 + r() * 0.75;
      const len = 0.55 + r() * 0.5;
      return {
        at: [Math.sin(a) * Math.sin(tilt) * len * 0.8, 0.5 + Math.cos(tilt) * len * 0.8, Math.cos(a) * Math.sin(tilt) * len * 0.8],
        rot: [tilt * Math.cos(a), 0, -tilt * Math.sin(a)],
        scale: [0.09, len * 0.8, 0.09],
      };
    });
  }, []);
  const g = useMemo(() => new THREE.SphereGeometry(1, 8, 8).scale(1, 0.75, 0.35), []);
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, 0.25, 0]} material={mat.white} castShadow receiveShadow><cylinderGeometry args={[0.26, 0.19, 0.5, 28]} /></mesh>
      <Many geometry={g} m={mat.green} items={leaves} cast />
    </group>
  );
}

function Lobby() {
  return (
    <group position={[-3.2, 0, -9]}>
      <Box size={[4.4, 3.5, 0.2]} at={[-0.4, 1.75, -1.1]} m={mat.navy} cast />
      <group position={[-0.4, 1.35, -0.98]}><Logo part="mark" height={1.75} depth={0.1} navy={mat.steel} amber={mat.amberMetal} /></group>
      <Box size={[3, 1.02, 0.7]} at={[0, 0.51, 0.3]} m={mat.wood} cast />
      <Box size={[3.2, 0.07, 0.9]} at={[0, 1.06, 0.3]} m={mat.white} cast />
      <Box size={[3, 0.05, 0.02]} at={[0, 0.2, 0.66]} m={mat.amber} />
      <Box size={[0.62, 0.4, 0.03]} at={[0.75, 1.36, 0.25]} rot={[0, 0.25, 0]} m={mat.dark} cast />
      <Box size={[0.08, 0.12, 0.08]} at={[0.75, 1.14, 0.22]} m={mat.dark} />
      <Box size={[0.34, 0.05, 0.25]} at={[-0.8, 1.12, 0.4]} rot={[0, 0.2, 0]} m={mat.amber} />
      <Box size={[0.32, 0.05, 0.24]} at={[-0.8, 1.17, 0.4]} rot={[0, -0.1, 0]} m={mat.teal} />
      <Plant at={[-2.1, 0, 0.8]} scale={1.25} />
    </group>
  );
}

/* ---------- classroom ---------- */

const tops: Item[] = [];
const legs: Item[] = [];
const seats: Item[] = [];
const books: Item[] = [];
[-51.6, -53.6, -55.6, -57.6].forEach((z, r) =>
  [-4.3, -2.1, 0.1].forEach((x, c) => {
    tops.push({ at: [x, 0.76, z], scale: [1.6, 0.05, 0.6] });
    seats.push({ at: [x - 0.4, 0.46, z + 0.62], scale: [0.44, 0.05, 0.42] }, { at: [x + 0.4, 0.46, z + 0.62], scale: [0.44, 0.05, 0.42] });
    seats.push({ at: [x - 0.4, 0.78, z + 0.82], scale: [0.42, 0.3, 0.04] }, { at: [x + 0.4, 0.78, z + 0.82], scale: [0.42, 0.3, 0.04] });
    for (const dx of [-0.74, 0.74]) legs.push({ at: [x + dx, 0.37, z], scale: [0.04, 0.74, 0.5] });
    for (const dx of [-0.58, -0.22, 0.22, 0.58]) legs.push({ at: [x + dx, 0.4, z + 0.8], scale: [0.03, 0.8, 0.03] }, { at: [x + dx, 0.22, z + 0.45], scale: [0.03, 0.44, 0.03] });
    if ((r + c) % 2 === 0) books.push({ at: [x - 0.36, 0.8, z], rot: [0, 0.2, 0], scale: [0.3, 0.035, 0.22] });
    else books.push({ at: [x + 0.4, 0.8, z + 0.03], rot: [0, -0.15, 0], scale: [0.42, 0.012, 0.3] });
  }),
);

const boardMaterial = new THREE.MeshStandardMaterial({
  roughness: 0.6,
  map: paint(1400, 660, (c) => {
    c.fillStyle = "#12352f";
    c.fillRect(0, 0, 1400, 660);
    c.strokeStyle = c.fillStyle = "#f3f1e6";
    c.lineWidth = 5;
    c.lineCap = "round";
    const line = (pts: number[][]) => {
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    };
    // y = 4x - x^2, with the area from 0 to 4 shaded
    const X = (x: number) => 130 + x * 105;
    const Y = (y: number) => 520 - y * 92;
    line([[90, 520], [640, 520]]);
    line([[130, 90], [130, 560]]);
    const curve = Array.from({ length: 41 }, (_, i) => [X(i / 10), Y(4 * (i / 10) - (i / 10) ** 2)]);
    c.globalAlpha = 0.28;
    c.fillStyle = "#ffb52e";
    c.beginPath();
    curve.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = "#ffb52e";
    line(curve);
    c.fillStyle = "#f3f1e6";
    c.font = "italic 44px Georgia, serif";
    c.fillText("y = 4x − x²", 360, 130);
    c.fillText("4", X(4) - 12, 572);
    c.fillText("0", 88, 572);
    c.font = "italic 62px Georgia, serif";
    c.fillText("A = ∫ (4x − x²) dx", 740, 200);
    c.font = "30px Georgia, serif";
    c.fillText("4", 868, 142);
    c.fillText("0", 850, 232);
    c.font = "italic 62px Georgia, serif";
    c.fillText("= 32 − 64/3", 795, 330);
    c.fillText("= 32/3", 795, 450);
    c.strokeStyle = "#ffb52e";
    line([[790, 482], [990, 482]]);
  }),
});

function Classroom() {
  return (
    <group>
      {/* entrance wall, opening from x -2.6 to 3.8 */}
      <Box size={[3.4, H, 0.2]} at={[-4.3, H / 2, -47]} m={mat.wall} />
      <Box size={[2.2, H, 0.2]} at={[4.9, H / 2, -47]} m={mat.wall} />
      <Box size={[6.4, 1.2, 0.2]} at={[0.6, H - 0.6, -47]} m={mat.wall} />
      {/* front wall, doorway from x 3.3 to 5.1 */}
      <Box size={[9.3, H, 0.2]} at={[-1.35, H / 2, -61]} m={mat.wall} />
      <Box size={[0.9, H, 0.2]} at={[5.55, H / 2, -61]} m={mat.wall} />
      <Box size={[1.8, 1.7, 0.2]} at={[4.2, H - 0.85, -61]} m={mat.wall} />
      {[3.26, 5.14].map((x) => <Box key={x} size={[0.1, 2.95, 0.3]} at={[x, 1.47, -61]} m={mat.navy} />)}
      <Box size={[1.98, 0.1, 0.3]} at={[4.2, 2.93, -61]} m={mat.navy} />

      <Box size={[5.8, 2.8, 0.08]} at={[-1.6, 2.15, -60.86]} m={mat.wood} />
      <mesh position={[-1.6, 2.15, -60.81]} material={boardMaterial} receiveShadow><planeGeometry args={[5.6, 2.64]} /></mesh>
      <Box size={[5.6, 0.05, 0.16]} at={[-1.6, 0.76, -60.76]} m={mat.wood} />
      <Many geometry={unitBox} m={mat.wood} items={tops} cast />
      <Many geometry={unitBox} m={mat.dark} items={legs} cast />
      <Many geometry={unitBox} m={mat.navy} items={seats} cast />
      <Many geometry={unitBox} m={mat.amber} items={books} cast />
    </group>
  );
}

/* ---------- director's room ---------- */

const FRAME = [0.98, 1.2] as const;

/** Framed portrait on the desk: the photo uploaded in /admin/site, or a simple avatar until there is one. */
function Portrait({ photo }: { photo: string | null }) {
  const ref = useRef<THREE.Group>(null);
  const [map, setMap] = useState<THREE.Texture | null>(null);
  // Loaded on the side, so a missing photo leaves the avatar in place instead of stopping the scene.
  useEffect(() => {
    if (!photo) return;
    let gone = false;
    const texture = new THREE.TextureLoader().load(photo, (t) => {
      if (gone) return;
      const fit = (t.image.width / t.image.height) / (FRAME[0] / FRAME[1]);
      t.repeat.set(Math.min(1, 1 / fit), Math.min(1, fit));
      t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) * 0.8); // tall photos keep the head
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      setMap(t);
    });
    return () => {
      gone = true;
      texture.dispose();
    };
  }, [photo]);
  useFrame(({ camera }) => {
    const a = Math.atan2(camera.position.x - 0.36, camera.position.z + 66.75);
    ref.current!.rotation.y = THREE.MathUtils.clamp(a * 0.6, -0.45, 0.45);
  });
  const [w, h] = FRAME;
  return (
    <group ref={ref} position={[0.36, 0.835 + h / 2 + 0.05, -66.75]}>
      <Box size={[w + 0.1, h + 0.1, 0.05]} at={[0, 0, -0.03]} m={mat.navy} cast />
      {[-1, 1].map((s) => <Box key={s} size={[0.05, h + 0.1, 0.1]} at={[s * (w / 2 + 0.025), 0, 0]} m={mat.amber} cast />)}
      {[-1, 1].map((s) => <Box key={s} size={[w, 0.05, 0.1]} at={[0, s * (h / 2 + 0.025), 0]} m={mat.amber} cast />)}
      {map ? (
        // Unlit and not tone mapped, so the photo keeps its true colours.
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={map} toneMapped={false} />
        </mesh>
      ) : (
        <>
          <mesh position={[0, 0.16, 0]} scale={[1, 1.12, 0.45]} material={mat.white} castShadow><sphereGeometry args={[0.2, 40, 28]} /></mesh>
          <mesh position={[0, -h / 2, 0]} scale={[0.38, 0.46, 0.09]} material={mat.white} castShadow>
            <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </>
      )}
    </group>
  );
}

const shelfBooks: { m: THREE.Material; items: Item[] }[] = [mat.navy, mat.amber, mat.teal, mat.white, mat.red].map((m) => ({ m, items: [] }));
{
  const r = seeded(21);
  for (let row = 0; row < 5; row++) {
    let x = -1.35;
    while (x < 4.95) {
      const w = 0.05 + r() * 0.06;
      const h = 0.3 + r() * 0.16;
      if (r() > 0.14) shelfBooks[Math.floor(r() * 5)].items.push({ at: [x, 0.36 + row * 0.62 + h / 2, -69.55], scale: [w * 0.92, h, 0.26] });
      x += w;
    }
  }
}

function DirectorRoom({ photo }: { photo: string | null }) {
  return (
    <group>
      {/* back wall, garden door from x -4.6 to -2.2 */}
      <Box size={[8.2, H, 0.2]} at={[1.9, H / 2, -70]} m={mat.wall} />
      <Box size={[1.4, H, 0.2]} at={[-5.3, H / 2, -70]} m={mat.wall} />
      <Box size={[2.4, 1.5, 0.2]} at={[-3.4, H - 0.75, -70]} m={mat.wall} />
      {[-4.65, -2.15].map((x) => <Box key={x} size={[0.16, 3.15, 0.3]} at={[x, 1.57, -70]} m={mat.navy} />)}
      <Box size={[2.6, 0.1, 0.3]} at={[-3.4, 3.12, -70]} m={mat.navy} />

      {[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} size={[6.5, 0.05, 0.36]} at={[1.8, 0.33 + i * 0.62, -69.65]} m={mat.wood} cast />)}
      {[-1.45, 1.8, 5.05].map((x) => <Box key={x} size={[0.06, 3.2, 0.38]} at={[x, 1.85, -69.65]} m={mat.wood} />)}
      {shelfBooks.map(({ m, items }, i) => <Many key={i} geometry={unitBox} m={m} items={items} />)}

      <Portrait photo={photo} />
      <Box size={[2.6, 0.07, 1]} at={[0.4, 0.8, -66.5]} m={mat.wood} cast />
      <Box size={[2.4, 0.76, 0.06]} at={[0.4, 0.39, -66.15]} m={mat.navy} cast />
      {[-0.82, 1.62].map((x) => <Box key={x} size={[0.06, 0.76, 0.9]} at={[x, 0.39, -66.5]} m={mat.navy} cast />)}
      {/* desk items */}
      {[mat.navy, mat.amber, mat.white, mat.teal, mat.navy].map((m, i) => (
        <Box key={i} size={[0.42, 0.075, 0.3]} at={[1.1, 0.875 + i * 0.077, -66.48]} rot={[0, [0.08, -0.12, 0.05, 0.16, -0.06][i], 0]} m={m} cast />
      ))}
      <Box size={[0.5, 0.012, 0.36]} at={[0.1, 0.842, -66.25]} rot={[0, 0.12, 0]} m={mat.white} />
      <group position={[-0.62, 0.835, -66.4]}><Logo part="mark" height={0.3} depth={0.05} navy={mat.navy} amber={mat.amber} /></group>
      <Plant at={[3.3, 0, -68.2]} />
    </group>
  );
}

/* ---------- garden with the giant logo ---------- */

const hedge: Item[] = [-1, 1].map((s) => ({ at: [s * 9, 0.4, -84], scale: [1, 0.8, 22] }));

function Garden() {
  return (
    <group>
      <mesh position={[0, -0.12, -100]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 60]} />
        <meshStandardMaterial color="#8fb565" roughness={1} />
      </mesh>
      <Box size={[16, 0.2, 30]} at={[0, -0.1, -85]} m={mat.concrete} />
      {[0, 1, 2].map((i) => <Box key={i} size={[9.5 - i * 1.1, 0.3, 5.2 - i]} at={[0, 0.15 + i * 0.3, -88]} m={i === 2 ? mat.navy : mat.white} cast />)}
      <group position={[0, 0.88, -88.4]}><Logo part="mark" height={5.6} depth={0.8} navy={mat.navy} amber={mat.amber} /></group>
      <Many geometry={unitBox} m={mat.green} items={hedge} cast />
      {[-1, 1].flatMap((s) => [-80, -86, -92].map((z, i) => <Tree key={`${s}${z}`} at={[s * (7 + i * 0.4), 0, z]} scale={1.1 + i * 0.15} seed={i + (s > 0 ? 4 : 11)} />))}
    </group>
  );
}

export default function Rooms({ directorPhoto }: { directorPhoto: string | null }) {
  return (
    <>
      <Shell />
      <Zone from={99} to={-9}><Lobby /></Zone>
      <Zone from={99} to={-62}><Classroom /></Zone>
      <Zone from={-20} to={-72}><DirectorRoom photo={directorPhoto} /></Zone>
      <Zone from={-44} to={-99}><Garden /></Zone>
    </>
  );
}
