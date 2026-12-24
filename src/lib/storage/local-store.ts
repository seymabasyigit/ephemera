"use client";
/** Prototype storage. Everything stays in this browser's IndexedDB; links do not work elsewhere. */
import { KEYS } from "@/lib/storage/keys";
import { randomId } from "@/lib/storage/ids";
import { StoreError, type Store } from "@/lib/storage/store";
import type { Reply, Ticket } from "@/lib/ticket/types";
import { cleanTicket } from "@/lib/ticket/validate";

interface Row { id: string; token: string; ticket: Ticket; audio: ArrayBuffer | null; type: string; reply: Reply | null }

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const fail = () => no(new StoreError("This browser is blocking storage, so the preview can’t save tickets. Try a normal (not private) window."));
    try {
      const r = indexedDB.open(KEYS.database, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("invites", { keyPath: "id" });
      r.onsuccess = () => ok(r.result);
      r.onerror = fail;
    } catch { fail(); }
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((ok, no) => {
    const r = run(db.transaction("invites", mode).objectStore("invites"));
    r.onsuccess = () => { ok(r.result); db.close(); };
    r.onerror = () => { no(new StoreError("That didn’t save. Try again.")); db.close(); };
  });
}
const read = (id: string) => tx<Row | undefined>("readonly", (s) => s.get(id));

export const localStore: Store = {
  mode: "local",
  async create(ticket, audio) {
    const row: Row = { id: randomId(), token: randomId(), ticket: cleanTicket(ticket), audio: audio ? await audio.arrayBuffer() : null, type: audio?.type ?? "", reply: null };
    await tx("readwrite", (s) => s.put(row));
    return { id: row.id, token: row.token };
  },
  async get(id) {
    const r = await read(id);
    if (!r) return null;
    return { id, ticket: cleanTicket(r.ticket), reply: r.reply, audioUrl: r.audio ? URL.createObjectURL(new Blob([r.audio], { type: r.type })) : null };
  },
  async update(id, token, ticket, audio) {
    const r = await read(id);
    if (!r || r.token !== token) throw new StoreError("This ticket can’t be edited from here.");
    r.ticket = cleanTicket(ticket);
    if (audio !== undefined) { r.audio = audio ? await audio.arrayBuffer() : null; r.type = audio?.type ?? ""; }
    await tx("readwrite", (s) => s.put(r));
  },
  async reply(id, reply) {
    const r = await read(id);
    if (r) { r.reply = reply; await tx("readwrite", (s) => s.put(r)); }
  },
};
