import { formatDate } from "@/lib/ticket/format";
import { EDGES, FACES, PAPERS } from "@/lib/ticket/papers";
import { STAMPS } from "@/lib/ticket/stamps";
import { catalogue } from "@/lib/ticket/templates";
import type { Ticket } from "@/lib/ticket/types";

/** The catalogue record that travels with each ticket. */
export function Archive({ ticket: t }: { ticket: Ticket }) {
  const p = PAPERS[t.paper];
  const rows: [string, string][] = [
    ["Catalogue", catalogue(t)],
    ["Edition", "1 of 1"],
    ["Stock", p.name],
    ["Type", FACES[t.face].name],
    ["Edge", EDGES[t.edge]],
    ["Stamp", STAMPS[t.stamp][0]],
    ...(t.posted ? [["Filed", formatDate(t.posted)] as [string, string]] : []),
  ];
  return <dl className="record" aria-label="Catalogue record">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
