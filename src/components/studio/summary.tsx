import { clock, formatDate, formatTime } from "@/lib/ticket/format";
import { FACES, PAPERS } from "@/lib/ticket/papers";
import { STAMPS } from "@/lib/ticket/stamps";
import type { Ticket } from "@/lib/ticket/types";
import { ENVELOPE, PAPER, VOICE, WORDS } from "./steps";

/** Everything that will be on the ticket, what is still open, and a way back to each part. */
export function Summary({ t, go }: { t: Ticket; go(step: number): void }) {
  const rows: { k: string; v: string; hint?: string; to: number }[] = [
    { k: "For", v: t.recipient || "Left open", hint: t.recipient ? undefined : "The envelope says “To someone special”.", to: WORDS },
    { k: "Invited to", v: t.title, to: WORDS },
    { k: "When", v: [formatDate(t.date) || "A day soon", formatTime(t.time) || "any time"].join(", "), to: WORDS },
    { k: "Where", v: t.location || "Somewhere good", to: WORDS },
    { k: "From", v: t.sender || "Left open", hint: t.sender ? undefined : "It will be signed “with love”, with no name.", to: WORDS },
    { k: "Paper", v: `${PAPERS[t.paper].name}, ${FACES[t.face].name}`, to: PAPER },
    { k: "Voice", v: t.voice ? clock(t.voice.duration) : "None", hint: t.voice ? undefined : "The stub carries a barcode instead.", to: VOICE },
    { k: "Stamp", v: STAMPS[t.stamp][0], to: ENVELOPE },
  ];
  return <dl className="summary">{rows.map((r) => <div key={r.k}><dt>{r.k}</dt><dd>{r.v}{r.hint && <small>{r.hint}</small>}</dd><dd><button type="button" className="quiet" onClick={() => go(r.to)} aria-label={`Change: ${r.k}`}>Change</button></dd></div>)}</dl>;
}
