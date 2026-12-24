"use client";
import { memo, useId, useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { usePlayer } from "@/lib/audio/audio";
import { clock } from "@/lib/ticket/format";
import { AGE, grainUrl, wearUrl } from "@/lib/ticket/paint";
import { bodyScene, describe, DIMS, stubPlay, stubScene, stubWave, type Field, type Layout, type Scene, type StubOptions } from "@/lib/ticket/scene";
import type { Ticket } from "@/lib/ticket/types";
import { useFonts } from "@/components/shell/app";

/** Order in which the ink appears during the reveal. */
const ORDER: Field[] = ["print", "recipient", "title", "sender", "date", "time", "location", "note", "voice"];

/** One piece of paper: outline, print, worn ink, grain. */
export const Piece = memo(function Piece({ scene: s }: { scene: Scene }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <g>
      <defs>
        <pattern id={`g${id}`} width="512" height="512" patternUnits="userSpaceOnUse"><image href={grainUrl()} width="512" height="512" /></pattern>
        <pattern id={`w${id}`} width="256" height="256" patternUnits="userSpaceOnUse"><image href={wearUrl(s.bg)} width="256" height="256" /></pattern>
        <clipPath id={`c${id}`}><path d={s.d} clipRule="evenodd" /></clipPath>
      </defs>
      <path d={s.d} fillRule="evenodd" className="paper" style={{ fill: s.bg }} />
      {s.items.map((it, i) =>
        it.k === "path" ? (
          <path key={i} d={it.d} className="ink" data-f={it.f} style={{ fill: it.fill ?? "none", stroke: it.stroke ?? "none", ["--i" as string]: ORDER.indexOf(it.f) }} strokeWidth={it.sw} opacity={it.o} />
        ) : (
          <text
            key={i} className="ink" data-f={it.f} x={it.x} y={it.y} fontSize={it.size} fontWeight={it.weight ?? 400} letterSpacing={it.ls}
            textAnchor={it.anchor} opacity={it.o} transform={it.rot ? `rotate(${it.rot} ${it.x} ${it.y})` : undefined}
            style={{ fill: it.fill, fontFamily: `"${it.font}", serif`, ["--i" as string]: ORDER.indexOf(it.f) }}
          >{it.s}</text>
        ),
      )}
      <path d={s.d} fillRule="evenodd" fill={`url(#w${id})`} />
      <g clipPath={`url(#c${id})`}>{AGE.map(([w, o]) => <path key={w} d={s.d} fill="none" stroke="#60564D" strokeWidth={w} opacity={o} />)}</g>
      <path d={s.d} fillRule="evenodd" fill={`url(#g${id})`} />
    </g>
  );
});

export function useScenes(t: Ticket, layout: Layout, punched = false) {
  const ready = useFonts();
  return useMemo(
    () => (ready ? { body: bodyScene(t, layout, punched), stub: stubScene(t, layout) } : null),
    [t, layout, punched, ready],
  );
}

export const stubPlace = (layout: Layout) => {
  const D = DIMS[layout];
  return `translate(${D.seam} ${D.h}) rotate(-90)`;
};

interface Props {
  ticket: Ticket;
  layout: Layout;
  /** Leave the picture out of the accessibility tree (decorative copies). */
  decorative?: boolean;
  onPick?: (f: Field) => void;
  active?: Field | null;
  /** Attached recording. The stub then has a working player instead of a picture of one. */
  audioUrl?: string | null;
}

/** The whole ticket, both pieces joined. */
export function TicketView({ ticket, layout, decorative, onPick, active, audioUrl }: Props) {
  const D = DIMS[layout];
  const s = useScenes(ticket, layout);
  return (
    <svg
      className="ticket" viewBox={`-4 -4 ${D.w + 8} ${D.h + 8}`}
      {...(decorative ? { "aria-hidden": true } : { role: audioUrl ? "group" : "img", "aria-label": describe(ticket) })}
    >
      {s ? (
        <>
          <Piece scene={s.body} />
          <g transform={stubPlace(layout)}>{ticket.voice && audioUrl ? <LiveStub ticket={ticket} layout={layout} url={audioUrl} /> : <Piece scene={s.stub} />}</g>
          {onPick && s.body.hits.map((h) => (
            <rect key={h.f} className="hit" data-on={active === h.f} x={h.x} y={h.y} width={h.w} height={h.h} rx="3" style={{ stroke: s.body.ink }} onClick={() => onPick(h.f)} />
          ))}
        </>
      ) : (
        <rect width={D.w} height={D.h} className="blank" />
      )}
    </svg>
  );
}

/** Waveform and play button that work, drawn in the ticket's own ink. Click or use arrow keys to move through it. */
function LiveStub({ ticket, layout, url }: { ticket: Ticket; layout: Layout; url: string }) {
  const v = ticket.voice!;
  const p = usePlayer(url, v.duration);
  const b = stubPlay(layout), D = DIMS[layout];
  const wave = useRef<SVGRectElement>(null);
  const [x0, x1] = stubWave(layout);
  const scene = useMemo(() => stubScene(ticket, layout, { playing: p.playing, progress: p.at ? p.progress : undefined }), [ticket, layout, p.playing, p.at, p.progress]);
  const seek = (e: PointerEvent) => {
    const m = wave.current?.getScreenCTM();
    if (!m) return;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    p.seek(Math.max(0, Math.min(0.995, (at.x - x0) / (x1 - x0))) * v.duration);
  };
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2 }[e.key];
    if (!step) return;
    e.preventDefault();
    p.seek(Math.max(0, Math.min(v.duration * 0.995, p.at + step)));
  };
  return (
    <g onClick={(e) => e.stopPropagation()}>
      <Piece scene={scene} />
      <rect
        ref={wave} className="live" x={x0 - 6} y={D.T * 0.26} width={x1 - x0 + 12} height={D.T * 0.42} role="slider" tabIndex={0}
        aria-label="Position in the voice message" aria-valuemin={0} aria-valuemax={Math.round(v.duration)} aria-valuenow={Math.round(p.at)} aria-valuetext={`${clock(p.at)} of ${clock(v.duration)}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seek(e); }} onPointerMove={(e) => e.buttons && seek(e)} onKeyDown={keys}
      />
      <circle
        className="live" cx={b.x} cy={b.y} r={b.r + 9} role="button" tabIndex={0} aria-label={p.playing ? "Pause the voice message" : "Play the voice message"}
        onClick={p.toggle} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); p.toggle(); } }}
      />
    </g>
  );
}

export function StubView({ ticket, layout, ...o }: { ticket: Ticket; layout: Layout } & StubOptions) {
  const D = DIMS[layout];
  return (
    <svg className="ticket" viewBox={`0 0 ${D.L} ${D.T}`} style={{ overflow: "visible" }} aria-hidden="true">
      <Piece scene={stubScene(ticket, layout, o)} />
    </svg>
  );
}
