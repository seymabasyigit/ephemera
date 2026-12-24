import { useMemo, type CSSProperties, type ReactNode } from "react";
import { EDGES, PAPERS, PERFS } from "@/lib/ticket/papers";
import { bodyScene, DIMS, stubScene } from "@/lib/ticket/scene";
import type { EdgeId, PerfId, Ticket } from "@/lib/ticket/types";

export function Group({ title, value, className, children }: { title: string; value?: string; className: string; children: ReactNode }) {
  return <fieldset><legend>{title}{value && <span className="value">{value}</span>}</legend><div className={className}>{children}</div></fieldset>;
}

export function Pick({ name, on, onPick, label, style, children }: { name: string; on: boolean; onPick(): void; label: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <label className="pick" style={style}>
      <input type="radio" name={name} checked={on} onChange={onPick} aria-label={label} />
      {children}
    </label>
  );
}

/** Edge and perforation samples are real crops of the current ticket. */
export function Cuts({ t, set }: { t: Ticket; set(p: Partial<Ticket>): void }) {
  const plain = useMemo(() => ({ ...t, title: "a", note: "", location: "", recipient: "", sender: "" }), [t.paper, t.edge, t.perf]); // eslint-disable-line react-hooks/exhaustive-deps
  const D = DIMS.wide;
  return (
    <>
      <Group title="Edge" value={EDGES[t.edge]} className="cuts">
        {(Object.keys(EDGES) as EdgeId[]).map((e) => (
          <Pick key={e} name="edge" on={t.edge === e} onPick={() => set({ edge: e })} label={EDGES[e]}>
            <svg viewBox="-14 -14 124 96" aria-hidden="true"><path d={bodyScene({ ...plain, edge: e }, "wide").d} style={{ fill: PAPERS[t.paper].bg }} /></svg>
          </Pick>
        ))}
      </Group>
      <Group title="Perforation" value={PERFS[t.perf]} className="cuts">
        {(Object.keys(PERFS) as PerfId[]).map((p) => (
          <Pick key={p} name="perf" on={t.perf === p} onPick={() => set({ perf: p })} label={PERFS[p]}>
            <svg viewBox={`${D.seam - 62} 150 124 96`} aria-hidden="true" style={{ color: PAPERS[t.paper].bg }}>
              <path d={bodyScene({ ...plain, perf: p }, "wide").d} fill="currentColor" />
              <g transform={`translate(${D.seam} ${D.h}) rotate(-90)`}><path d={stubScene({ ...plain, perf: p }, "wide").d} fill="currentColor" /></g>
            </svg>
          </Pick>
        ))}
      </Group>
    </>
  );
}
