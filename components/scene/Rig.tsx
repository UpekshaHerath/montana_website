"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { scroll, steps } from "@/lib/scroll";

/**
 * Camera path. u is the scroll stop (whole numbers match the Panels in app/page.tsx).
 * side pushes the subject away from the text: 1 = subject right, -1 = subject left, 0 = centred.
 */
type Key = { u: number; pos: [number, number, number]; look: [number, number, number]; side: number };
export const EXHIBIT_Z = [-17, -23.5, -30, -36.5, -43];
const KEYS: Key[] = [
  { u: 0, pos: [-3.4, 1.5, 11.2], look: [0, 3.7, 0], side: 0 },
  { u: 0.5, pos: [-0.2, 1.8, 7.2], look: [0, 2.4, -2], side: 0 },
  { u: 0.78, pos: [0, 1.8, 1.4], look: [-0.6, 1.8, -7], side: 0 },
  { u: 1, pos: [0.4, 1.75, -2.6], look: [-3.2, 1.55, -9], side: -1 },
  ...EXHIBIT_Z.map((z, i): Key => {
    const s = i % 2 ? -1 : 1;
    return { u: i + 2, pos: [-0.6 * s, 1.8, z + 5], look: [2.6 * s, 1.5, z], side: s };
  }),
  { u: 6.5, pos: [0.3, 1.9, -43.4], look: [0, 1.7, -55], side: 0 },
  { u: 7, pos: [2.4, 2.2, -49.4], look: [-1.4, 1.6, -61], side: -1 },
  { u: 7.55, pos: [4.2, 1.8, -58.8], look: [3.2, 1.6, -67], side: 0 },
  { u: 7.75, pos: [4.0, 1.65, -61.8], look: [1.2, 1.5, -67], side: 0 },
  { u: 8, pos: [0.9, 1.5, -63.5], look: [0.4, 1.35, -66.8], side: 1 },
  { u: 8.35, pos: [-2.6, 1.65, -64.6], look: [-3.4, 1.7, -72], side: 0 },
  { u: 8.65, pos: [-3.4, 1.8, -70.4], look: [-2, 2.6, -84], side: 0 },
  { u: 9, pos: [-0.8, 1.9, -74], look: [0, 3.6, -88], side: -1 },
];

/** Monotone cubic curve: smooth, but never overshoots a key, so the camera cannot swing through a wall. */
function curve(xs: number[], ys: number[]) {
  const n = xs.length;
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = xs.map((_, i) => {
    if (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0) return 0;
    return (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  return (x: number) => {
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = Math.min(1, Math.max(0, (x - xs[i]) / h));
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] +
      (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
    );
  };
}

const us = KEYS.map((k) => k.u);
const track = (get: (k: Key) => number) => curve(us, KEYS.map(get));
const path = {
  x: track((k) => k.pos[0]), y: track((k) => k.pos[1]), z: track((k) => k.pos[2]),
  lx: track((k) => k.look[0]), ly: track((k) => k.look[1]), lz: track((k) => k.look[2]),
  side: track((k) => k.side),
};

/** Smoothed scroll position, shared by anything in the scene that reacts to scrolling. */
export const view = { u: 0 };

const LIGHT = new THREE.Vector3(5, 13, 6);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Rig() {
  const sun = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const started = useRef(false);
  const lower = useRef(0);

  useFrame(({ camera, size, pointer }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const still = calm();
    if (!started.current || still) view.u = scroll.u;
    else view.u = THREE.MathUtils.damp(view.u, scroll.u, 5, Math.min(dt, 0.1));
    started.current = true;
    const u = view.u;

    const tall = size.width <= 760 || size.width < size.height;
    const drift = still || tall ? 0 : 0.12;
    cam.position.set(path.x(u) + pointer.x * drift, path.y(u) + pointer.y * drift * 0.5, path.z(u));
    cam.lookAt(path.lx(u), path.ly(u), path.lz(u));
    // Phones start wider so the whole sign fits, then narrow on the way in.
    cam.fov = tall ? 66 + 20 * Math.max(0, 1 - u * 1.6) : 45;
    const side = path.side(u);
    const { width: w, height: h } = size;
    // Slide the picture so the subject sits beside the text (desktop) or above it (phone).
    // On phones the plinth drops a little to make room for the teacher cards.
    const cards = (steps[Math.round(u) - 2] ?? -1) >= 0 ? 1 : 0;
    lower.current = still ? cards : THREE.MathUtils.damp(lower.current, cards, 4, Math.min(dt, 0.1));
    if (tall) cam.setViewOffset(w, h, 0, h * (0.2 - 0.09 * lower.current), w, h);
    else cam.setViewOffset(w, h, -side * w * 0.2, 0, w, h);
    cam.updateProjectionMatrix();

    target.position.set(0, 0, cam.position.z - 6);
    target.updateMatrixWorld();
    sun.current!.position.copy(target.position).add(LIGHT);
  });

  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={sun}
        target={target}
        intensity={2.1}
        color="#fff4e2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-13}
        shadow-camera-right={13}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-camera-far={34}
      />
      <hemisphereLight args={["#ffffff", "#c9b79c", 0.75]} />
    </>
  );
}
