import { KEYS } from "@/lib/storage/keys";
import type { Invite, Reply, Ticket } from "@/lib/ticket/types";

export type Mode = "live" | "local";

/** undefined keeps the stored recording, null removes it, a Blob replaces it. */
export type AudioChange = Blob | null | undefined;

export interface Store {
  mode: Mode;
  create(ticket: Ticket, audio: Blob | null): Promise<{ id: string; token: string }>;
  get(id: string): Promise<Invite | null>;
  update(id: string, token: string, ticket: Ticket, audio: AudioChange): Promise<void>;
  reply(id: string, reply: Reply): Promise<void>;
}

export class StoreError extends Error {}

/* The creator's private keys, kept in this browser so they can return to their tickets. */
const KEY = KEYS.mine;
export interface Mine { id: string; token: string; title: string }

export function mine(): Mine[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
export function remember(m: Mine) {
  try { localStorage.setItem(KEY, JSON.stringify([m, ...mine().filter((x) => x.id !== m.id)].slice(0, 30))); } catch { /* storage is optional */ }
}
/** Remembers, until the page is reloaded, that a ticket was made a moment ago, so its page can celebrate once. */
let fresh = "";
export const markFresh = (id: string) => { fresh = id; };
export const isFresh = (id: string) => fresh === id;

export const tokenFor = (id: string) => mine().find((m) => m.id === id)?.token ?? "";
