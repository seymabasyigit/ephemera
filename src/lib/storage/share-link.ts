/**
 * A ticket small enough to travel inside its own link. Everything printed on it fits; the
 * recording does not, so the link only says that there is one. The part after # is never sent
 * to a server, but anyone who has the link can read it.
 */
import type { Invite, Ticket } from "@/lib/ticket/types";
import { cleanTicket } from "@/lib/ticket/validate";
import { isId } from "./ids";

const VERSION = 1;
const FIELDS = ["serial", "template", "title", "recipient", "sender", "date", "time", "location", "note", "paper", "face", "edge", "perf", "stamp", "posted"] as const satisfies (keyof Ticket)[];

export function packInvite({ id, ticket }: Invite) {
  const bytes = new TextEncoder().encode(JSON.stringify([VERSION, id, ticket.voice ? 1 : 0, ...FIELDS.map((f) => ticket[f])]));
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** null when the link was cut short or changed. */
export function unpackInvite(code: string): { id: string; ticket: Ticket; hadVoice: boolean } | null {
  try {
    const raw = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const a = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    if (!Array.isArray(a) || a[0] !== VERSION || !isId(a[1]) || a.length !== FIELDS.length + 3) return null;
    return { id: a[1], hadVoice: a[2] === 1, ticket: cleanTicket({ ...Object.fromEntries(FIELDS.map((f, i) => [f, a[i + 3]])), voice: null }) };
  } catch { return null; }
}
