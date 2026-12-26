"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connected, requireAdmin, userClient } from "@/lib/supabase";
import { blockedFor, clearFailures, recordFailure } from "@/lib/throttle";
import type { Settings } from "@/lib/site";

export type Result = { error?: string; ok?: string } | null;

const text = (f: FormData, name: string, max: number) => String(f.get(name) ?? "").trim().slice(0, max);
const isId = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const isEmail = (s: string) => /^[^\s@<>()",;:?&]+@[^\s@<>()",;:?&/]+\.[a-z]{2,}$/i.test(s);
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** The visitor's address as Vercel reports it. */
async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function signIn(_: Result, form: FormData): Promise<Result> {
  if (!connected) return { error: "Supabase is not connected yet." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password || email.length > 254 || password.length > 256) return { error: "That email or password is not right." };

  const keys = [`ip:${await clientIp()}`, `email:${email}`];
  const wait = blockedFor(keys);
  if (wait) return { error: `Too many attempts. Try again in ${wait} minute${wait === 1 ? "" : "s"}.` };

  const db = await userClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    recordFailure(keys);
    await pause(400 + Math.random() * 400); // slows scripted guessing and hides timing differences
    if (error.status === 429) return { error: "Too many attempts. Try again in a few minutes." };
    return { error: error.status === 400 ? "That email or password is not right." : "Could not sign in. Try again in a minute." };
  }
  clearFailures(keys);
  redirect("/admin");
}

export async function signOut() {
  if (connected) await (await userClient()).auth.signOut();
  redirect("/admin/login");
}

type Db = Awaited<ReturnType<typeof requireAdmin>>;

/** Applies a form's PhotoField: uploads a new photo, or removes or keeps the old one. */
async function storePhoto(db: Db, form: FormData, old: string | null): Promise<{ photo: string | null; error?: string }> {
  const file = form.get("photo");
  if (!(file instanceof File && file.size)) return { photo: form.get("remove_photo") ? null : old };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length > 1_000_000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return { photo: old, error: "That photo could not be used. Choose another one." };
  const photo = `${crypto.randomUUID()}.jpg`;
  const { error } = await db.storage.from("teachers").upload(photo, bytes, { contentType: "image/jpeg", cacheControl: "31536000" });
  return error ? { photo: old, error: `The photo did not upload: ${error.message}` } : { photo };
}

/** After the save, deletes whichever file is no longer used. */
async function dropPhoto(db: Db, photo: string | null, old: string | null, saved: boolean) {
  const unused = saved ? old : photo;
  if (photo !== old && unused) await db.storage.from("teachers").remove([unused]);
}

export async function saveTeacher(_: Result, form: FormData): Promise<Result> {
  const db = await requireAdmin();
  const id = text(form, "id", 36) || null;
  if (id && !isId(id)) return { error: "That teacher no longer exists." };
  const name = text(form, "name", 80);
  const subjects = form.getAll("subjects").map(String).filter(isId);
  if (!name) return { error: "Enter the teacher's name." };
  if (!subjects.length) return { error: "Choose at least one subject." };

  let old: string | null = null;
  if (id) {
    const { data } = await db.from("teachers").select("photo").eq("id", id).maybeSingle();
    if (!data) return { error: "That teacher no longer exists." };
    old = data.photo;
  }

  const { photo, error: problem } = await storePhoto(db, form, old);
  if (problem) return { error: problem };

  const { error } = await db.rpc("save_teacher", {
    p_id: id, p_name: name, p_degree: text(form, "degree", 160), p_bio: text(form, "bio", 400), p_photo: photo, p_subjects: subjects,
  });
  await dropPhoto(db, photo, old, !error);
  if (error) return { error: `Not saved: ${error.message}` };
  updateTag("site");
  redirect("/admin");
}

export async function deleteTeacher(id: string) {
  const db = await requireAdmin();
  if (!isId(id)) throw new Error("Unknown teacher.");
  const { data } = await db.from("teachers").select("photo").eq("id", id).maybeSingle();
  const { error } = await db.rpc("delete_teacher", { p_id: id });
  if (error) throw new Error(error.message);
  if (data?.photo) await db.storage.from("teachers").remove([data.photo]);
  updateTag("site");
}

export async function moveTeacher(id: string, up: boolean) {
  const db = await requireAdmin();
  if (!isId(id)) throw new Error("Unknown teacher.");
  const { error } = await db.rpc("move_teacher", { p_id: id, p_up: up === true });
  if (error) throw new Error(error.message);
  updateTag("site");
}

export async function saveSettings(_: Result, form: FormData): Promise<Result> {
  const db = await requireAdmin();
  const about_heading = text(form, "about_heading", 60);
  if (!about_heading) return { error: "Enter a heading for About Us." };
  const email = text(form, "email", 120);
  if (email && !isEmail(email)) return { error: "Enter a valid email address, or leave it empty." };
  const phone = text(form, "phone", 30);
  if (phone && !/^[0-9+()\-\s]+$/.test(phone)) return { error: "The phone number can only have digits, spaces, +, - and brackets." };
  const { data: current, error: unread } = await db.from("settings").select("director_photo").single();
  if (unread) return { error: `Not saved: ${unread.message}` };
  const old: string | null = current.director_photo;
  const { photo, error: problem } = await storePhoto(db, form, old);
  if (problem) return { error: problem };
  const p: Settings = {
    about_heading,
    about_body: text(form, "about_body", 420),
    vision: text(form, "vision", 200),
    mission: text(form, "mission", 200),
    director_name: text(form, "director_name", 80),
    director_role: text(form, "director_role", 80),
    director_message: text(form, "director_message", 420),
    director_photo: photo,
    phone,
    whatsapp: text(form, "whatsapp", 30).replace(/\D/g, "").replace(/^0(?=\d{9}$)/, "94"),
    email,
    address: text(form, "address", 160),
  };
  const { error } = await db.rpc("save_settings", { p });
  await dropPhoto(db, photo, old, !error);
  if (error) return { error: `Not saved: ${error.message}` };
  updateTag("site");
  return { ok: "Saved. The site is updated." };
}

export async function saveStream(_: Result, form: FormData): Promise<Result> {
  const db = await requireAdmin();
  const name = text(form, "name", 40);
  const slug = text(form, "slug", 40);
  if (!/^[a-z0-9-]+$/.test(slug)) return { error: "Unknown stream." };
  const ids = form.getAll("subject_id").map(String);
  const subjects = form
    .getAll("subject_name")
    .map((n, i) => ({ id: isId(ids[i] ?? "") ? ids[i] : null, name: String(n).trim().slice(0, 60) }))
    .filter((s) => s.name);
  if (!name) return { error: "Enter a name for the stream." };
  if (!subjects.length) return { error: "A stream needs at least one subject." };
  if (subjects.length > 6) return { error: "A stream can show up to 6 subjects." };
  if (new Set(subjects.map((s) => s.name.toLowerCase())).size < subjects.length) return { error: "The same subject is listed twice." };
  const { error } = await db.rpc("save_stream", { p_slug: slug, p_name: name, p_line: text(form, "line", 160), p_subjects: subjects });
  if (error) return { error: error.code === "23505" ? "Another subject already has that name. Remove this one and add it by name instead." : `Not saved: ${error.message}` };
  updateTag("site");
  return { ok: "Saved. The site is updated." };
}
