import { EDGES, FACES, PAPERS, PERFS, RETIRED } from "@/lib/ticket/papers";
import { STAMPS } from "@/lib/ticket/stamps";
import { LIMITS, MAX_SECONDS, PEAKS, type Ticket } from "@/lib/ticket/types";

const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e]+/g, " ").trim().slice(0, max) : "";
const pick = <T extends string>(v: unknown, from: Record<T, unknown>, or: T): T =>
  typeof v === "string" && Object.hasOwn(from, v) ? (v as T) : or;

/** Rebuilds a ticket from untrusted input: only known fields, known options, bounded lengths. */
export function cleanTicket(raw: unknown): Ticket {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const v = r.voice as { duration?: unknown; peaks?: unknown } | null | undefined;
  const voice = v && Array.isArray(v.peaks) && Number.isFinite(v.duration)
    ? {
        duration: Math.min(MAX_SECONDS, Math.max(0, Number(v.duration))),
        peaks: Array.from({ length: PEAKS }, (_, i) => {
          const p = Number((v.peaks as unknown[])[i]);
          return Number.isFinite(p) ? Math.round(Math.min(1, Math.max(0, p)) * 100) / 100 : 0;
        }),
      }
    : null;
  return {
    serial: /^\d{6}$/.test(String(r.serial)) ? String(r.serial) : "000001",
    template: text(r.template, 20),
    title: text(r.title, LIMITS.title),
    recipient: text(r.recipient, LIMITS.recipient),
    sender: text(r.sender, LIMITS.sender),
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(r.date)) ? String(r.date) : "",
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(r.time)) ? String(r.time) : "",
    location: text(r.location, LIMITS.location),
    note: text(r.note, LIMITS.note),
    paper: pick(RETIRED[String(r.paper)] ?? r.paper, PAPERS, "sage"),
    face: pick(r.face, FACES, "editorial"),
    edge: pick(r.edge, EDGES, "notched"),
    perf: pick(r.perf, PERFS, "dots"),
    stamp: pick(r.stamp, STAMPS, "balloons"),
    posted: /^\d{4}-\d{2}-\d{2}$/.test(String(r.posted)) ? String(r.posted) : "",
    voice,
  };
}
