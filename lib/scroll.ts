import { useSyncExternalStore } from "react";

/** Scroll position in "sections": 0 = hero, 1 = about, ... Written by Experience, read every frame by the scene. */
export const scroll = { u: 0 };

/* Inside a stream section, scrolling also steps through its teacher cards. -1 = none yet, the 3D object is showing. */
export const steps: Record<number, number> = {};
const listeners = new Set<() => void>();

export function setStep(stream: number, step: number) {
  if ((steps[stream] ?? -1) === step) return;
  steps[stream] = step;
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const useStep = (stream: number) => useSyncExternalStore(subscribe, () => steps[stream] ?? -1, () => -1);

/** Where a stream section holds the camera, and how its cards divide that distance. Heights match .stream in globals.css. */
export function streamTrack(panel: HTMLElement) {
  const vh = window.innerHeight;
  const start = panel.offsetTop + vh * 0.65;
  const end = panel.offsetTop + panel.offsetHeight - vh * 1.4;
  const first = start + vh * 0.35;
  return { start, end, first, each: (end - first) / Number(panel.dataset.steps) };
}
