"use client";

import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";

type V3 = [number, number, number];
const std = (color: string, roughness = 0.8, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

/** Draw onto a canvas and use it as a texture. */
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Deterministic random numbers so the scene is identical on every visit. */
export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

const planks = paint(1024, 1024, (c) => {
  const r = seeded(11);
  for (let x = 0; x < 8; x++) {
    let y = -r() * 400;
    while (y < 1024) {
      const len = 340 + r() * 300;
      c.fillStyle = `hsl(${31 + r() * 5} ${32 + r() * 8}% ${62 + r() * 9}%)`;
      c.fillRect(x * 128, y, 127, len - 2);
      c.globalAlpha = 0.06;
      c.fillStyle = "#4a2c10";
      for (let k = 0; k < 9; k++) c.fillRect(x * 128 + r() * 126, y, 1 + r() * 2, len);
      c.globalAlpha = 1;
      y += len;
    }
  }
});
planks.wrapS = planks.wrapT = THREE.RepeatWrapping;
planks.repeat.set(5, 24);

const concrete = paint(512, 512, (c) => {
  const r = seeded(5);
  c.fillStyle = "#c9c5bb";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = r() > 0.5 ? "rgba(255,255,255,.13)" : "rgba(70,60,45,.1)";
    c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3);
  }
});
concrete.wrapS = concrete.wrapT = THREE.RepeatWrapping;
concrete.repeat.set(4, 4);

export const mat = {
  panel: std("#1d2637", 0.55, 0.25),
  panelDark: std("#131a28", 0.6, 0.3),
  rib: std("#5a5c5e", 0.5, 0.5),
  steel: std("#dfe3e8", 0.24, 0.95),
  navy: std("#00235b", 0.42, 0.1),
  amber: std("#ffa000", 0.4, 0.05),
  amberMetal: std("#ffad1f", 0.26, 0.75),
  white: std("#f6f7f9", 0.9),
  ceiling: std("#f6f7f9", 0.95, 0, { emissive: "#dfe6f0", emissiveIntensity: 0.42 }),
  wall: std("#f1f3f7", 0.95, 0, { emissive: "#dfe6f0", emissiveIntensity: 0.16 }),
  wood: std("#c69a66", 0.6),
  floor: std("#ffffff", 0.5, 0, { map: planks }),
  concrete: std("#ffffff", 0.95, 0, { map: concrete }),
  dark: std("#20242c", 0.7),
  green: std("#5f8f3e", 0.8, 0, { side: THREE.DoubleSide }),
  bark: std("#7a6550", 0.95),
  light: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
  daylight: new THREE.MeshBasicMaterial({ color: "#d9e8f7" }),
  glass: std("#bcd2e4", 0.04, 0.4, { transparent: true, opacity: 0.2, depthWrite: false }),
  teal: std("#1f8a8c", 0.45),
  red: std("#c8452f", 0.5),
};

type BoxProps = { size: V3; at: V3; m: THREE.Material; rot?: V3; cast?: boolean };
export function Box({ size, at, m, rot, cast = false }: BoxProps) {
  return (
    <mesh position={at} rotation={rot} material={m} castShadow={cast} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

/** Many copies of one geometry in a single draw call. */
type ManyProps = {
  geometry: THREE.BufferGeometry;
  m: THREE.Material;
  items: { at: V3; rot?: V3; scale?: V3 }[];
  cast?: boolean;
};
export function Many({ geometry, m, items, cast = false }: ManyProps) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.position.set(...it.at);
      o.rotation.set(...(it.rot ?? [0, 0, 0]));
      o.scale.set(...(it.scale ?? [1, 1, 1]));
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[geometry, m, items.length]} castShadow={cast} receiveShadow />;
}

export const unitBox = new THREE.BoxGeometry(1, 1, 1);

/** The institute logo, extruded from the same SVG files the header uses. Sits on y=0, centred on x. */
type LogoProps = { part: "mark" | "word"; height: number; depth: number; navy: THREE.Material; amber: THREE.Material };
export function Logo({ part, height, depth, navy, amber }: LogoProps) {
  const svg = useLoader(SVGLoader, `/logo-${part}.svg`);
  const { geos, box } = useMemo(() => {
    const geos = svg.paths.map((p, i) => ({
      key: i,
      isAmber: p.color.r > 0.5,
      geometry: new THREE.ExtrudeGeometry(p.toShapes(), {
        depth: 100,
        curveSegments: 5,
        bevelThickness: 5,
        bevelSize: 2.5,
        bevelSegments: 2,
      }),
    }));
    const box = new THREE.Box3();
    geos.forEach(({ geometry }) => {
      geometry.computeBoundingBox();
      box.union(geometry.boundingBox!);
    });
    return { geos, box };
  }, [svg]);
  const s = height / (box.max.y - box.min.y);
  return (
    <group scale={[s, -s, depth / 100]} position={[(-s * (box.max.x + box.min.x)) / 2, s * box.max.y, 0]}>
      {geos.map((g) => (
        <mesh key={g.key} geometry={g.geometry} material={g.isAmber ? amber : navy} castShadow receiveShadow />
      ))}
    </group>
  );
}

/** Draws its children only while the camera is between two z positions along the walk. */
export function Zone({ from, to, children }: { from: number; to: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    ref.current!.visible = camera.position.z <= from && camera.position.z >= to;
  });
  return <group ref={ref}>{children}</group>;
}

const leaf = new THREE.SphereGeometry(1, 5, 4);
export function Tree({ at, scale = 1, seed = 3 }: { at: V3; scale?: number; seed?: number }) {
  const leaves = useMemo(() => {
    const r = seeded(seed * 7919);
    return Array.from({ length: 420 }, () => {
      const a = r() * Math.PI * 2;
      const e = Math.acos(2 * r() - 1);
      const d = 0.55 + 0.45 * Math.sqrt(r());
      const s = 0.09 + r() * 0.09;
      return {
        at: [Math.cos(a) * Math.sin(e) * d * 1.35, 3.1 + Math.cos(e) * d * 1.25, Math.sin(a) * Math.sin(e) * d * 1.35] as V3,
        rot: [r() * 3, r() * 3, r() * 3] as V3,
        scale: [s * 1.9, s * 0.35, s] as V3,
      };
    });
  }, [seed]);
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, 1.3, 0]} material={mat.bark} castShadow>
        <cylinderGeometry args={[0.07, 0.13, 2.6, 8]} />
      </mesh>
      <Many geometry={leaf} m={mat.green} items={leaves} cast />
    </group>
  );
}
