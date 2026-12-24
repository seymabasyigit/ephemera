import { isId } from "@/lib/storage/ids";
import { BUCKET, db, fail, findInvite, guard } from "@/lib/server/server";

export const runtime = "nodejs";

/** The bucket is private: each play gets a short-lived signed URL, which also supports range requests on iOS. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const off = guard();
  if (off) return off;
  const { id } = await params;
  const row = isId(id) ? await findInvite(id) : null;
  if (!row?.audio_path) return fail(404, "Not found");
  const { data, error } = await db().storage.from(BUCKET).createSignedUrl(row.audio_path, 60 * 60);
  if (error || !data) return fail(502, "The voice message isn’t available right now.");
  return new Response(null, { status: 302, headers: { location: data.signedUrl, "cache-control": "private, no-store" } });
}
