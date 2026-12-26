"use client";

import { useEffect, useRef, useState } from "react";
import { streamTrack, useStep } from "@/lib/scroll";

export type Card = { id: string; name: string; degree: string; bio: string; photo: string | null };
type SubjectCards = { id: string; name: string; teachers: Card[] };
type Props = { index: number; slug: string; name: string; line: string; subjects: SubjectCards[] };

const initials = (name: string) =>
  name.replace(/^(mr|mrs|ms|miss|dr|prof|rev)\.?\s+/i, "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** Scrolling brings up one card at a time: each teacher of the first subject, then of the next, and so on. */
export default function StreamPanel({ index, slug, name, line, subjects }: Props) {
  const step = useStep(index);
  const root = useRef<HTMLElement>(null);
  const cards = subjects.flatMap((s, subject): { subject: number; at: number; teacher?: Card }[] =>
    s.teachers.length ? s.teachers.map((teacher, at) => ({ subject, at, teacher })) : [{ subject, at: 0 }],
  );
  const now = cards[step];

  // Photos load when this stream is within about a screen and a half, not all at once with the page: the sticky
  // layout keeps every card near the top, so the browser's own lazy loading would fetch them all straight away.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = root.current!;
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); seen.disconnect(); } }, { rootMargin: "150% 0px" });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const show = (subject: number) => {
    const t = streamTrack(root.current!);
    window.scrollTo({ top: t.first + t.each * (cards.findIndex((c) => c.subject === subject) + 0.5) });
  };

  return (
    <section
      ref={root}
      className={`panel stream ${index % 2 ? "right" : "left"}`}
      style={{ "--steps": cards.length } as React.CSSProperties}
      data-panel
      data-steps={cards.length}
    >
      <span id={slug} className="anchor" />
      <div className="pin" data-pin>
        <div className="copy">
          <h2>{name}</h2>
          <p>{line}</p>
          <ul className="subjects" aria-label={`${name} subjects`}>
            {subjects.map((s, k) => (
              <li key={s.id}>
                <button type="button" onClick={() => show(k)} aria-pressed={k === now?.subject}>
                  {s.name}
                  {k === now?.subject && s.teachers.length > 1 && <span>{now.at + 1} of {s.teachers.length}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="cards">
          {cards.map(({ subject, at, teacher: t }, i) => {
            // A teacher already shown waits behind the current one until the subject changes.
            const state = i > step ? "next" : i === step ? "on" : subject === now?.subject && i === step - 1 ? "behind" : "gone";
            const { id, name: teaches } = subjects[subject];
            return t ? (
              <article key={id + t.id} className="card" data-state={state}>
                <div className="face">
                  {t.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- resized on upload
                    near ? <img src={t.photo} alt={t.name} decoding="async" draggable={false} /> : <noscript><img src={t.photo} alt={t.name} /></noscript>
                  ) : <span aria-hidden="true">{initials(t.name)}</span>}
                </div>
                <div className="info">
                  <p className="teaches">{teaches}</p>
                  <h3>{t.name}</h3>
                  {t.degree && <p className="degree">{t.degree}</p>}
                  {t.bio && <p className="bio">{t.bio}</p>}
                </div>
              </article>
            ) : (
              <article key={id + at} className="card empty" data-state={state}>
                <h3>{teaches}</h3>
                <p>The teachers for this subject will be announced soon.</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
