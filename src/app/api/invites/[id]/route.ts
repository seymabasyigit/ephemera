import { isId, randomId } from "@/lib/storage/ids";
import { BUCKET, db, fail, findInvite, guard, readForm, sameHash } from "@/lib/server/server";
import type { Invite } from "@/lib/ticket/types";
import { cleanTicket } from "@/lib/ticket/validate";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const off = guard();
  if (off) return off;
  const { id } = await params;
  const row = isId(id) ? await findInvite(id) : null;
  if (!row) return fail(404, "Not found");
  // Never send edit_hash or the storage path to the browser.
  const invite: Invite = {
    id, ticket: cleanTicket(row.ticket), reply: row.reply,
    audioUrl: row.audio_path ? `/api/invites/${id}/audio?v=${row.audio_path.split("/")[1].slice(0, 6)}` : null,
  };
  return Response.json(invite, { headers: { "cache-control": "no-store" } });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const off = guard();
  if (off) return off;
  const { id } = await params;
  const row = isId(id) ? await findInvite(id) : null;
  // Same answer for a missing ticket and a wrong token.
  if (!row || !sameHash(req.headers.get("x-edit-token") ?? "", row.edit_hash)) return fail(404, "Not found");
  const form = await readForm(req);
  if (!form) return fail(400, "We couldn’t read that ticket. If it has a voice message, record it again.");

  const ticket = cleanTicket(form.ticket);
  let path = row.audio_path;
  if (form.change === "remove") path = null;
  if (form.change === "replace") {
    if (!form.audio || !ticket.voice) return fail(400, "That recording didn’t arrive. Record it again.");
    path = `${id}/${randomId(10)}.${form.audio.ext}`;
    const up = await db().storage.from(BUCKET).upload(path, form.audio.bytes, { contentType: form.audio.mime });
    if (up.error) { console.error("voice upload", up.error); return fail(502, "The voice message didn’t upload. Try again."); }
  }
  if (!path) ticket.voice = null;
  const { error } = await db().from("invites").update({ ticket, audio_path: path, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) {
    console.error("update", error);
    if (path && path !== row.audio_path) await db().storage.from(BUCKET).remove([path]);
    return fail(502, "Your changes didn’t save. Try again.");
  }
  if (row.audio_path && path !== row.audio_path) await db().storage.from(BUCKET).remove([row.audio_path]);
  return Response.json({ ok: true });
}
