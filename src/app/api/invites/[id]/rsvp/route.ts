import { isId } from "@/lib/storage/ids";
import { db, fail, guard } from "@/lib/server/server";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const off = guard();
  if (off) return off;
  const { id } = await params;
  const { reply } = (await req.json().catch(() => ({}))) as { reply?: string };
  if (!isId(id) || !["love", "in", "another"].includes(reply ?? "")) return fail(400, "Pick one of the replies.");
  const { data, error } = await db().from("invites").update({ reply, replied_at: new Date().toISOString() }).eq("id", id).select("id");
  if (error) return fail(502, "Your reply didn’t send. Try again.");
  if (!data?.length) return fail(404, "Not found");
  return Response.json({ ok: true });
}
