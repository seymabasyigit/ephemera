import type { Invite, Reply } from "@/lib/ticket/types";
import { KEYS } from "./keys";
import { unpackInvite } from "./share-link";
import type { Store } from "./store";

/* Answers given to other people's tickets, remembered on the device that gave them. */
const answers = (): Record<string, Reply> => { try { return JSON.parse(localStorage.getItem(KEYS.answers) ?? "{}"); } catch { return {}; } };
export function keepAnswer(id: string, r: Reply) {
  try { localStorage.setItem(KEYS.answers, JSON.stringify({ ...answers(), [id]: r })); } catch { /* optional */ }
}

/** The ticket inside a link. In the browser that made it, the saved one opens instead, with its recording. */
export async function openLink(code: string, store: Store): Promise<Invite | null> {
  const p = unpackInvite(code);
  if (!p) return null;
  const own = await store.get(p.id).catch(() => null);
  return own ?? { id: p.id, ticket: p.ticket, audioUrl: null, reply: answers()[p.id] ?? null, away: { hadVoice: p.hadVoice } };
}
