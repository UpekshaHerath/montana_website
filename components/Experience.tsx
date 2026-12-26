"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import { scroll, setStep, streamTrack } from "@/lib/scroll";
import type { Stream } from "@/lib/site";

const World = dynamic(() => import("./scene/World"), { ssr: false });

/** WebGL can be missing or fail at runtime; the page must stay readable either way. */
class Guard extends Component<{ onFail: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Props = { streams: Stream[]; directorPhoto: string | null; children: React.ReactNode };

export default function Experience({ streams, directorPhoto, children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"" | "ready" | "flat">("");
  const onReady = useCallback(() => setState("ready"), []);
  const onFail = useCallback(() => setState("flat"), []);
  // The 3D scene is about 1 MB of script and seconds of main-thread work. Start it only once the page itself has
  // loaded and the browser is idle, so the text, header and links are painted and usable first. The doors cover
  // the stage until the scene has drawn, so this looks the same, just with a responsive page underneath.
  const [load3d, setLoad3d] = useState(false);
  useEffect(() => {
    let idle = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => setLoad3d(true);
    const whenIdle = () => {
      if ("requestIdleCallback" in window) idle = requestIdleCallback(go, { timeout: 1200 });
      else timer = setTimeout(go, 150);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
    return () => {
      window.removeEventListener("load", whenIdle);
      if (idle) cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const panels = [...root.current!.querySelectorAll<HTMLElement>("[data-panel]")];
    const pins = panels.map((p) => p.querySelector<HTMLElement>("[data-pin]")!);
    const bar = document.querySelector<HTMLElement>("[data-progress]");
    // Header links: each panel maps to the link for its section (every stream panel to "Streams", the hero to none).
    const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-nav]")];
    const navOf = panels.map((p) => (p.dataset.steps ? "streams" : p.querySelector(".anchor")?.id ?? ""));
    let current: string | undefined;
    /** After a header click, that link stays marked until the scroll it started has finished. */
    let target: string | null = null;
    let release: ReturnType<typeof setTimeout> | undefined;
    const mark = (key: string) => {
      if (key === current) return;
      current = key;
      links.forEach((a) => (a.dataset.nav === key ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
    };
    const onNavClick = (e: MouseEvent) => {
      const key = (e.currentTarget as HTMLElement).dataset.nav!;
      target = key;
      mark(key);
      clearTimeout(release);
      release = setTimeout(() => { target = null; update(); }, 1500); // in case "scrollend" never comes
    };
    const onScrollEnd = () => {
      if (!target) return;
      clearTimeout(release);
      target = null;
      update();
    };
    let vh = 1;
    let max = 1;
    // The camera rests from start to end; the text stays for another "hold" on both sides.
    let stops: { start: number; end: number; hold: number; first?: number; each?: number }[] = [];

    const update = () => {
      const y = window.scrollY;
      let i = 0;
      while (i < stops.length - 2 && y >= stops[i + 1].start) i++;
      const f = Math.min(1, Math.max(0, (y - stops[i].end) / (stops[i + 1].start - stops[i].end)));
      // Linger at each stop while its text is being read, travel in between.
      scroll.u = i + 0.3 * f + 0.7 * f * f * (3 - 2 * f);
      let stream = 0;
      stops.forEach((s, k) => {
        if (s.each && state !== "flat") setStep(stream++, Math.min(Math.round((s.end - s.first!) / s.each) - 1, Math.max(-1, Math.floor((y - s.first!) / s.each))));
        const over = Math.max(s.start - y, y - s.end) - s.hold;
        pins[k].style.opacity = String(Math.min(1, Math.max(0, 1 - over / (vh * 0.35))));
      });
      if (bar) bar.style.transform = `scaleX(${y / max})`;
      // The section in view is the stop the camera is nearest to.
      if (!target) mark(navOf[Math.min(panels.length - 1, Math.round(scroll.u))] ?? "");
    };
    const measure = () => {
      vh = window.innerHeight;
      max = Math.max(1, document.documentElement.scrollHeight - vh);
      stops = panels.map((p, k) => {
        if (p.dataset.steps) return { ...streamTrack(p), hold: vh * 0.45 };
        const travel = p.offsetHeight - vh;
        const last = k === panels.length - 1;
        const at = k === 0 ? 0 : last ? max : p.offsetTop + travel / 2;
        return { start: at, end: at, hold: k === 0 || last ? travel * 0.8 : travel / 2 };
      });
      update();
    };

    measure();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("scrollend", onScrollEnd);
    links.forEach((a) => a.addEventListener("click", onNavClick));
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scrollend", onScrollEnd);
      links.forEach((a) => a.removeEventListener("click", onNavClick));
      clearTimeout(release);
    };
  }, [state]);

  return (
    <div ref={root} className={state}>
      <div className="stage" aria-hidden="true">
        <Guard onFail={onFail}>
          {load3d && <World streams={streams} directorPhoto={directorPhoto} onReady={onReady} />}
        </Guard>
      </div>
      {/* Closed doors in front of the 3D stage until it has drawn. CSS only, so it moves before any script has loaded. */}
      <div className="loader">
        <i className="door" />
        <i className="door" />
        <div className="opening">
          <i className="mark" />
          <i className="track" />
          <p role="status">{state === "" && "Opening the doors"}</p>
        </div>
      </div>
      <main>{children}</main>
      <noscript>
        <style>{`.loader,.stage{display:none}.hero .pin{background:#00235b}`}</style>
      </noscript>
    </div>
  );
}
