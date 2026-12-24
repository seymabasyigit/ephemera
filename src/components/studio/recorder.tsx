"use client";
import { useEffect, useRef } from "react";
import { usePlayer, useRecorder, type Recording } from "@/lib/audio/audio";
import { clock } from "@/lib/ticket/format";
import { MAX_SECONDS, type Voice } from "@/lib/ticket/types";

interface Props {
  voice: Voice | null;
  url: string | null;
  onAttach(r: Recording): void;
  onRemove(): void;
  /** Tells the step around it when a recording is running, or finished but not attached. */
  onState(s: { busy: boolean; draft: Recording | null }): void;
}

export function Recorder({ voice, url, onAttach, onRemove, onState }: Props) {
  const r = useRecorder();
  const attached = Boolean(voice && url);
  const draft = r.state === "ready" ? r.rec : null;
  const player = usePlayer(draft?.url ?? url, draft?.duration ?? voice?.duration ?? 0);
  const main = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  // Keep keyboard focus on the main control as the buttons change.
  useEffect(() => { if (moved.current) main.current?.focus({ preventScroll: true }); }, [r.state, attached]);
  const act = (f: () => void) => () => { moved.current = true; f(); };

  const busy = r.state === "recording" || r.state === "paused" || r.state === "asking" || r.state === "finishing";
  useEffect(() => { onState({ busy, draft }); }, [busy, draft]); // eslint-disable-line react-hooks/exhaustive-deps

  const peaks = draft?.peaks ?? voice?.peaks ?? [];
  const recording = r.state === "recording" || r.state === "paused";

  return (
    <div className="recorder" data-state={r.state}>
      <p className="hand">{attached && !draft ? "A little message, just for them." : "Some things sound better in your voice."}</p>

      <div className="wave" aria-hidden="true">
        {recording || r.state === "finishing"
          ? Array.from({ length: 64 }, (_, i) => <i key={i} style={{ height: `${Math.max(4, (r.live[r.live.length - 64 + i] ?? 0) * 100)}%`, opacity: r.live[r.live.length - 64 + i] === undefined ? 0.25 : 1 }} />)
          : peaks.length
            ? peaks.map((p, i) => <i key={i} style={{ height: `${p * 100}%`, opacity: !player.at || i / peaks.length < player.progress ? 1 : 0.35 }} />)
            : Array.from({ length: 64 }, (_, i) => <i key={i} style={{ height: "4%", opacity: 0.35 }} />)}
      </div>

      <p className="time">
        {recording && <span className="dot" data-paused={r.state === "paused"} />}
        <span>
          {r.state === "recording" ? "Recording " : r.state === "paused" ? "Paused " : ""}
          {clock(recording || r.state === "finishing" ? r.elapsed : player.at || (draft?.duration ?? voice?.duration ?? 0))}
        </span>
        {recording && <span className="of"> of {clock(MAX_SECONDS)}</span>}
      </p>

      <div className="row">
        {recording ? (
          <>
            <button ref={main} type="button" className="btn small" onClick={act(r.stop)}><span>Stop</span></button>
            <button type="button" className="quiet" onClick={r.state === "paused" ? r.resume : r.pause}>{r.state === "paused" ? "Resume" : "Pause"}</button>
          </>
        ) : r.state === "asking" || r.state === "finishing" ? (
          <button type="button" className="btn small" disabled><span>{r.state === "asking" ? "Waiting for the microphone" : "Saving your recording"}</span></button>
        ) : draft ? (
          <>
            <button ref={main} type="button" className="btn small" onClick={act(() => { onAttach(draft); r.reset(); })}><span>Attach to ticket</span></button>
            <button type="button" className="quiet" onClick={player.toggle}>{player.playing ? "Pause" : "Listen"}</button>
            <button type="button" className="quiet" onClick={act(r.start)}>Record again</button>
            <button type="button" className="quiet" onClick={act(r.reset)}>Delete</button>
          </>
        ) : attached ? (
          <>
            <button ref={main} type="button" className="btn small" onClick={player.toggle}><span>{player.playing ? "Pause" : "Listen"}</span></button>
            <button type="button" className="quiet" onClick={act(r.start)}>Record again</button>
            <button type="button" className="quiet" onClick={act(onRemove)}>Delete</button>
          </>
        ) : (
          <button ref={main} type="button" className="btn small" onClick={act(r.start)}><span>{r.state === "error" ? "Try again" : "Start recording"}</span></button>
        )}
      </div>
      <p className="note" role="status">
        {r.error || player.error || (attached && !draft && !recording ? "Attached to the stub of your ticket." : draft ? "Listen back, then attach it." : "")}
      </p>
    </div>
  );
}
