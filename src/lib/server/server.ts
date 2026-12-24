import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Ticket, Reply } from "@/lib/ticket/types";

export const configured = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

let client: SupabaseClient | null = null;
/** Service-role client. Only ever used on the server; the browser never talks to Supabase. */
export function db() {
  client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

export const BUCKET = "voices";
export interface Row { id: string; edit_hash: string; ticket: Ticket; audio_path: string | null; reply: Reply | null }

export const hash = (token: string) => createHash("sha256").update(token).digest("hex");
export function sameHash(token: string, stored: string) {
  const a = Buffer.from(hash(token)), b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function findInvite(id: string): Promise<Row | null> {
  const { data, error } = await db().from("invites").select("id,edit_hash,ticket,audio_path,reply").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Row | null;
}

// 60 s of 24 kHz 16-bit mono WAV is 2.9 MB; keeps requests under Vercel's 4.5 MB body limit.
export const MAX_AUDIO = 4 * 1024 * 1024;

/** Accepts only what the recorder produces, judged by the file's own header. */
export function audioType(b: Uint8Array): { mime: string; ext: string } | null {
  const s = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
  if (s(0, 4) === "RIFF" && s(8, 4) === "WAVE") return { mime: "audio/wav", ext: "wav" };
  if (s(4, 4) === "ftyp") return { mime: "audio/mp4", ext: "m4a" };
  return null;
}

export const fail = (status: number, error: string) => Response.json({ error }, { status });

export function guard() {
  return configured() ? null : fail(503, "Sharing isn’t set up on this server yet.");
}

export async function readForm(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_AUDIO + 100_000) return null;
  const f = await req.formData().catch(() => null);
  if (!f) return null;
  let ticket: unknown;
  try { ticket = JSON.parse(String(f.get("ticket"))); } catch { return null; }
  const file = f.get("audio");
  let audio: { bytes: Uint8Array; mime: string; ext: string } | null = null;
  if (file instanceof Blob && file.size) {
    if (file.size > MAX_AUDIO) return null;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = audioType(bytes);
    if (!type) return null;
    audio = { bytes, ...type };
  }
  return { ticket, audio, change: String(f.get("audioChange")) };
}
