"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import type { Result } from "@/app/admin/actions";
import type { Subject } from "@/lib/site";

type Action = (prev: Result, form: FormData) => Promise<Result>;

/** Submits without React's automatic reset, so nothing typed is lost when a save fails. */
export function ActionForm({ action, submit, children }: { action: Action; submit: string; children: React.ReactNode }) {
  const [result, run, pending] = useActionState(action, null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {children}
      <div className="form-end">
        <button className="btn" disabled={pending}>{pending ? "Saving" : submit}</button>
        <p role="status" className={result?.error ? "bad" : "good"}>{!pending && (result?.error ?? result?.ok)}</p>
      </div>
    </form>
  );
}

/** Shrinks the chosen photo in the browser, so phone photos of any size upload quickly. */
async function shrink(file: File) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const s = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  const el = document.createElement("canvas");
  el.width = Math.round(bmp.width * s);
  el.height = Math.round(bmp.height * s);
  const c = el.getContext("2d")!;
  c.fillStyle = "#fff";
  c.fillRect(0, 0, el.width, el.height);
  c.drawImage(bmp, 0, 0, el.width, el.height);
  const blob = await new Promise<Blob | null>((done) => el.toBlob(done, "image/jpeg", 0.86));
  return new File([blob!], "photo.jpg", { type: "image/jpeg" });
}

export function PhotoField({ current }: { current: string | null }) {
  const [src, setSrc] = useState(current);
  const [removed, setRemoved] = useState(false);
  const [problem, setProblem] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="photo-field">
      {/* eslint-disable-next-line @next/next/no-img-element -- local preview or already-resized upload */}
      {src ? <img src={src} alt="Current photo" /> : <span>No photo</span>}
      <div>
        <label htmlFor="photo">Photo</label>
        <input
          ref={input}
          id="photo"
          name="photo"
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const el = e.currentTarget;
            const file = el.files?.[0];
            setProblem("");
            if (!file) return setSrc(removed ? null : current);
            try {
              const small = await shrink(file);
              const box = new DataTransfer();
              box.items.add(small);
              el.files = box.files;
              setSrc(URL.createObjectURL(small));
              setRemoved(false);
            } catch {
              el.value = "";
              setSrc(removed ? null : current);
              setProblem("This browser cannot open that file. Choose a JPG or PNG photo.");
            }
          }}
        />
        <small>A head and shoulders photo works best.</small>
        {problem && <p className="bad" role="alert">{problem}</p>}
        {src && (
          <button type="button" className="link" onClick={() => { input.current!.value = ""; setSrc(null); setRemoved(true); }}>
            Remove photo
          </button>
        )}
        {removed && <input type="hidden" name="remove_photo" value="1" />}
      </div>
    </div>
  );
}

export function SubjectRows({ initial }: { initial: Subject[] }) {
  const [rows, setRows] = useState(initial.map((s) => ({ key: s.id, id: s.id, name: s.name })));
  const swap = (i: number, j: number) => setRows((r) => r.map((x, k) => (k === i ? r[j] : k === j ? r[i] : x)));
  return (
    <fieldset>
      <legend>Subjects, in the order they appear</legend>
      {rows.map((r, i) => (
        <div key={r.key} className="subject-row">
          <input type="hidden" name="subject_id" value={r.id} />
          <input name="subject_name" defaultValue={r.name} maxLength={60} aria-label={`Subject ${i + 1}`} />
          <button type="button" className="small" disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={`Move subject ${i + 1} up`}>↑</button>
          <button type="button" className="small" disabled={i === rows.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Move subject ${i + 1} down`}>↓</button>
          <button type="button" className="small" onClick={() => setRows(rows.filter((x) => x !== r))}>Remove</button>
        </div>
      ))}
      {rows.length < 6 && (
        <button type="button" className="link" onClick={() => setRows([...rows, { key: crypto.randomUUID(), id: "", name: "" }])}>
          Add a subject
        </button>
      )}
    </fieldset>
  );
}

export function DeleteButton({ name, action }: { name: string; action: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className="small" onClick={() => setAsking(true)}>Delete</button>;
  return (
    <form action={action} className="confirm">
      <span>Delete {name}?</span>
      <button className="small danger">Yes, delete</button>
      <button type="button" className="small" onClick={() => setAsking(false)}>Keep</button>
    </form>
  );
}
