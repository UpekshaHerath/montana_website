"use client";

import { Fragment, startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowDown, ArrowUp, CircleAlert, CircleCheck, ImageOff, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import type { Result } from "@/app/admin/actions";
import type { Subject } from "@/lib/site";
import { InputSkeleton, stickyBar } from "@/components/admin/skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

type Action = (prev: Result, form: FormData) => Promise<Result>;

/** What the form would send, as one comparable string. Chosen files count by name and size. */
function snapshot(form: HTMLFormElement) {
  return JSON.stringify(
    [...new FormData(form)].map(([k, v]) => [k, typeof v === "string" ? v : v.size ? `file:${v.name}:${v.size}` : ""]),
  );
}

/**
 * Submits without React's automatic reset, so nothing typed is lost when a save fails.
 * Compares the form with what was last saved, so undoing a change makes it clean again.
 * Warns before the tab is closed with unsaved changes, and saves on Ctrl+S (Cmd+S on a Mac).
 * `sticky` pins the save bar to the bottom of the window on long forms, and Ctrl+S then works from anywhere on the page.
 * `hideUntilChanged` shows the save bar only while there is something to save (and briefly after a save).
 * `wide` stretches the button.
 */
export function ActionForm({
  action,
  submit,
  wide,
  sticky,
  hideUntilChanged,
  children,
}: {
  action: Action;
  submit: string;
  wide?: boolean;
  sticky?: boolean;
  hideUntilChanged?: boolean;
  children: React.ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  /** The form as last saved (or as first shown). */
  const saved = useRef<string | null>(null);
  /** Differs from what was last saved. */
  const [dirty, setDirty] = useState(false);
  /** Changed since the last submit, so an old message no longer applies. */
  const [touched, setTouched] = useState(false);
  /** Keeps a hidden bar on screen for a moment after a save, to show "Saved". */
  const [justSaved, setJustSaved] = useState(false);
  /** Bumped by "Discard" to remount the fields, which puts every one (photo preview included) back as saved. */
  const [round, setRound] = useState(0);
  const [result, run, pending] = useActionState(async (prev: Result, data: FormData) => {
    const r = await action(prev, data);
    if (r?.ok) { setDirty(false); setJustSaved(true); }
    return r;
  }, null);

  useEffect(() => { if (form.current) saved.current = snapshot(form.current); }, []);
  // After a save the page re-renders with the stored values (a new photo, say); that is the new clean state.
  useEffect(() => { if (result?.ok && form.current) saved.current = snapshot(form.current); }, [result]);
  useEffect(() => {
    if (!justSaved) return;
    const t = setTimeout(() => setJustSaved(false), 2500);
    return () => clearTimeout(t);
  }, [justSaved]);

  /** Search boxes inside a form (data-no-dirty) only filter what is shown; they change nothing to save. */
  const change = (e: React.SyntheticEvent) => {
    if ((e.target as HTMLElement).closest("[data-no-dirty]")) return;
    setTouched(true);
    setJustSaved(false);
    // Wait a frame so clicks on ticks, arrows and "Remove" have re-rendered before comparing.
    requestAnimationFrame(() => { if (form.current) setDirty(snapshot(form.current) !== saved.current); });
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const canSave = !hideUntilChanged || dirty;
  useEffect(() => {
    if (!sticky) return;
    const save = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      if (canSave) form.current?.requestSubmit();
    };
    window.addEventListener("keydown", save);
    return () => window.removeEventListener("keydown", save);
  }, [sticky, canSave]);

  const failed = Boolean(result?.error && !touched && !pending);
  const message = !pending && !touched && (result?.error ?? result?.ok);
  const visible = !hideUntilChanged || dirty || pending || justSaved || failed;
  return (
    <form
      ref={form}
      className="grid gap-6"
      onChange={change}
      onClick={(e) => { if ((e.target as HTMLElement).closest("button[type=button], [role=checkbox]")) change(e); }}
      onKeyDown={(e) => {
        if (!sticky && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          if (canSave) e.currentTarget.requestSubmit();
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || !canSave) return;
        const data = new FormData(e.currentTarget);
        setTouched(false);
        startTransition(() => run(data));
      }}
    >
      <Fragment key={round}>{children}</Fragment>
      <div
        inert={!visible}
        aria-hidden={!visible}
        className={cn(
          "flex flex-wrap items-center gap-3",
          wide && "flex-col items-stretch",
          sticky && stickyBar,
          hideUntilChanged && "transition-[opacity,translate] duration-200",
          !visible && "pointer-events-none translate-y-3 opacity-0",
        )}
      >
        <div className={cn("flex items-center gap-3", wide && "contents")}>
          {sticky && (
            <span className="hidden items-center gap-1 text-xs text-muted-foreground lg:flex">
              <Kbd>Ctrl</Kbd><Kbd>S</Kbd>
            </span>
          )}
          {hideUntilChanged && dirty && !pending && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => { setRound((n) => n + 1); setDirty(false); setTouched(false); }}
              title="Put every field back as last saved"
            >
              Discard
            </Button>
          )}
          <Button disabled={pending || (hideUntilChanged && !dirty)} className={cn(wide && "w-full")}>
            {pending && <LoaderCircle className="animate-spin" />}
            {pending ? "Saving" : submit}
          </Button>
        </div>
        <p role="status" className={cn("flex items-center gap-1.5 text-sm font-medium", failed ? "text-destructive" : "text-success")}>
          {message ? (
            <>{result?.error ? <CircleAlert className="size-4" /> : <CircleCheck className="size-4" />}{message}</>
          ) : dirty && !pending && !wide ? (
            <span className="flex items-center gap-2 text-muted-foreground"><span className="size-2 rounded-full bg-amber-500" />Unsaved changes</span>
          ) : null}
        </p>
      </div>
    </form>
  );
}

/** Textarea with a live character count against its limit. */
export function CountedTextarea({ maxLength, defaultValue, className, ...props }: React.ComponentProps<"textarea"> & { maxLength: number }) {
  const [n, setN] = useState(String(defaultValue ?? "").length);
  return (
    <div className="relative">
      <Textarea
        {...props}
        maxLength={maxLength}
        defaultValue={defaultValue}
        onInput={(e) => setN(e.currentTarget.value.length)}
        className={cn("pb-6", (props.rows ?? 2) >= 4 ? "min-h-28" : "min-h-20", className)}
      />
      <span
        aria-hidden
        className={cn("pointer-events-none absolute right-2.5 bottom-1.5 text-xs text-muted-foreground tabular-nums", n >= maxLength * 0.9 && "text-amber-700")}
      >
        {n}/{maxLength}
      </span>
    </div>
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
    <div className="flex flex-wrap items-center gap-4">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- local preview or already-resized upload
        <img src={src} alt="Current photo" className="h-32 w-26 flex-none rounded-lg border object-cover object-[50%_20%]" />
      ) : (
        <span className="grid h-32 w-26 flex-none place-content-center justify-items-center gap-1 rounded-lg border border-dashed bg-muted text-xs text-muted-foreground">
          <ImageOff className="size-5" />No photo
        </span>
      )}
      <div className="grid min-w-0 flex-1 basis-48 gap-2">
        <Label htmlFor="photo">Photo</Label>
        <Input
          ref={input}
          id="photo"
          name="photo"
          type="file"
          accept="image/*"
          className="cursor-pointer"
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
        <p className="text-xs text-muted-foreground">A head and shoulders photo works best.</p>
        {problem && <p className="text-sm font-medium text-destructive" role="alert">{problem}</p>}
        {src && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit"
            onClick={() => { input.current!.value = ""; setSrc(null); setRemoved(true); }}
          >
            <X />Remove photo
          </Button>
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
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">Subjects, in the order they appear</legend>
      {rows.map((r, i) => (
        <div key={r.key} className="flex items-center gap-1.5">
          <span className="w-5 flex-none text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
          <input type="hidden" name="subject_id" value={r.id} />
          <Input name="subject_name" defaultValue={r.name} maxLength={60} aria-label={`Subject ${i + 1}`} className="ml-1.5" />
          <Button type="button" variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={`Move subject ${i + 1} up`}><ArrowUp /></Button>
          <Button type="button" variant="ghost" size="icon-sm" disabled={i === rows.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Move subject ${i + 1} down`}><ArrowDown /></Button>
          <Button type="button" variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" onClick={() => setRows(rows.filter((x) => x !== r))} aria-label={`Remove subject ${i + 1}`}><Trash2 /></Button>
        </div>
      ))}
      {rows.length < 6 && (
        <Button type="button" variant="outline" size="sm" className="mt-1 w-fit" onClick={() => setRows([...rows, { key: crypto.randomUUID(), id: "", name: "" }])}>
          <Plus />Add a subject
        </Button>
      )}
    </fieldset>
  );
}

/** Same layout as SubjectRows, with the names still loading. */
export function SubjectRowsSkeleton({ count }: { count: number }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">Subjects, in the order they appear</legend>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="w-5 flex-none text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
          <div className="ml-1.5 min-w-0 flex-1"><InputSkeleton className="w-1/2" /></div>
          <Button type="button" variant="ghost" size="icon-sm" disabled={i === 0}><ArrowUp /></Button>
          <Button type="button" variant="ghost" size="icon-sm" disabled={i === count - 1}><ArrowDown /></Button>
          <Button type="button" variant="ghost" size="icon-sm" className="text-muted-foreground"><Trash2 /></Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="mt-1 w-fit"><Plus />Add a subject</Button>
    </fieldset>
  );
}

function ConfirmDelete() {
  const { pending } = useFormStatus();
  return (
    <Button variant="destructive" disabled={pending}>
      {pending && <LoaderCircle className="animate-spin" />}
      {pending ? "Deleting" : "Yes, delete"}
    </Button>
  );
}

export function DeleteButton({ name, action }: { name: string; action: () => Promise<void> }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" aria-label={`Delete ${name}`}>
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
          <AlertDialogDescription>They disappear from the site at once. This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep</AlertDialogCancel>
          <form action={action}><ConfirmDelete /></form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
