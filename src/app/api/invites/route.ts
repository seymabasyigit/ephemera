import { randomId } from "@/lib/storage/ids";
import { BUCKET, db, fail, guard, hash, readForm } from "@/lib/server/server";
import { cleanTicket } from "@/lib/ticket/validate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const off = guard();
  if (off) return off;
  const form = await readForm(req);
  if (!form) return fail(400, "We couldn’t read that ticket. If it has a voice message, record it again.");

  const id = randomId(), token = randomId();
  const ticket = cleanTicket(form.ticket);
  let path: string | null = null;
  if (form.audio && ticket.voice) {
    path = `${id}/${randomId(10)}.${form.audio.ext}`;
    const up = await db().storage.from(BUCKET).upload(path, form.audio.bytes, { contentType: form.audio.mime });
    if (up.error) { console.error("voice upload", up.error); return fail(502, "The voice message didn’t upload. Try again."); }
  } else ticket.voice = null;

  const { error } = await db().from("invites").insert({ id, edit_hash: hash(token), ticket, audio_path: path });
  if (error) {
    console.error("insert", error);
    if (path) await db().storage.from(BUCKET).remove([path]);
    return fail(502, "Your ticket didn’t save. Try again.");
  }
  return Response.json({ id, token }, { status: 201 });
}
