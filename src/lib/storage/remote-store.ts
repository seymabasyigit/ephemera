"use client";
import { StoreError, type AudioChange, type Store } from "@/lib/storage/store";
import type { Ticket } from "@/lib/ticket/types";

async function call(path: string, init?: RequestInit) {
  let res: Response;
  try { res = await fetch(path, { cache: "no-store", ...init }); }
  catch { throw new StoreError("You seem to be offline. Check your connection and try again."); }
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new StoreError(body?.error ?? "That didn’t save. Try again in a moment.");
  }
  return res.json();
}

function form(ticket: Ticket, audio: AudioChange) {
  const f = new FormData();
  f.set("ticket", JSON.stringify(ticket));
  f.set("audioChange", audio === undefined ? "keep" : audio ? "replace" : "remove");
  if (audio) f.set("audio", audio, "voice");
  return f;
}

export const remoteStore: Store = {
  mode: "live",
  create: (t, a) => call("/api/invites", { method: "POST", body: form(t, a) }),
  get: (id) => call(`/api/invites/${encodeURIComponent(id)}`),
  async update(id, token, t, a) {
    const r = await call(`/api/invites/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "x-edit-token": token }, body: form(t, a) });
    if (!r) throw new StoreError("This ticket can’t be edited from here. Open the private edit link you saved.");
  },
  async reply(id, reply) {
    await call(`/api/invites/${encodeURIComponent(id)}/rsvp`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reply }) });
  },
};
