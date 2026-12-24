import { animate, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { tearSound, usePlayer } from "@/lib/audio/audio";
import { clock } from "@/lib/ticket/format";
import { paintScene } from "@/lib/ticket/paint";
import { describe, DIMS, stubPlay, type Layout } from "@/lib/ticket/scene";
import type { Ticket } from "@/lib/ticket/types";
import { layoutFor, useReduced, useWidth } from "@/components/shell/app";
import { Piece, stubPlace, StubView, useScenes } from "@/components/ticket/ticket";

const PAD = { l: 50, r: 30, t: 24, b: 200 };
const LOOSE = 48; // how far the stub has moved when the last fibre lets go
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

interface Props {
  ticket: Ticket;
  audioUrl: string | null;
  sound: boolean;
  /** ink appears field by field */
  reveal?: boolean;
  /** the stub comes off even without a voice message */
  keepsake?: boolean;
  onTorn?(): void;
}

/**
 * The recipient's ticket. While it tears, the stub is a canvas: its artwork is redrawn in thin
 * strips, each pushed away from the seam by an amount that grows with distance from the tear
 * point, which bends the paper and opens the seam gradually. Torn paper stays torn: the tear
 * only moves forward, the bend follows the hand. Once free it becomes the audio player.
 */
export function TearTicket({ ticket, audioUrl, sound, reveal, keepsake, onTorn }: Props) {
  const [box, w] = useWidth<HTMLDivElement>();
  const layout = layoutFor(w);
  const D = DIMS[layout], k = w / D.w;
  const scenes = useScenes(ticket, layout);
  const reduced = useReduced();
  const voice = ticket.voice && audioUrl ? ticket.voice : null;
  const loosens = !!voice || !!keepsake;
  const [torn, setTorn] = useState(false);

  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useRef<HTMLCanvasElement | null>(null);
  const s = useRef({ tear: 0, lift: 0, free: 0, busy: false, heard: 0 });

  const draw = useCallback(() => {
    const c = canvas.current, tex = art.current;
    if (!c || !tex || !k) return;
    const dpr = c.width / ((D.L + PAD.l + PAD.r) * k), u = k * dpr;
    const g = c.getContext("2d")!;
    const { tear, lift, free } = s.current;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, c.width, c.height);
    const from = 1 - tear;
    const bend = (q: number) => Math.max(0, q - from) ** 1.6 * 165 * lift * (1 - free) + free * LOOSE;
    const ox = PAD.l * u, oy = PAD.t * u;
    const flat = free || from >= 1 ? 0 : Math.floor(from * tex.width);
    if (flat > 0) g.drawImage(tex, 0, 0, flat, tex.height, ox, oy - 3 * u, flat, tex.height);
    for (let x = flat; x < tex.width; x += 2) {
      const q = x / tex.width, b = bend(q), far = Math.max(0, q - from);
      g.drawImage(tex, x, 0, 2, tex.height, ox + x - far * far * 34 * lift * (1 - free) * u, oy + (b - 3) * u, 2.8, tex.height);
    }
    // Light falls off where the paper curls away.
    if (lift && free < 1) {
      const gr = g.createLinearGradient(ox, 0, ox + tex.width, 0);
      for (let i = 0; i <= 10; i++) {
        const q = i / 10, a = Math.max(0, q - from);
        gr.addColorStop(q, `rgba(20,12,10,${(a ? 0.24 * lift * (1 - free) * Math.sin(Math.min(1, a * 1.6) * Math.PI) : 0).toFixed(3)})`);
      }
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = gr;
      g.fillRect(0, 0, c.width, c.height);
    }
  }, [D, k]);

  // Print the stub artwork once per size.
  useEffect(() => {
    if (!scenes || !k || torn || !canvas.current) return;
    const dpr = Math.min(3, devicePixelRatio || 1), u = k * dpr;
    const c = canvas.current;
    c.width = Math.round((D.L + PAD.l + PAD.r) * u);
    c.height = Math.round((D.T + PAD.t + PAD.b) * u);
    const a = document.createElement("canvas");
    a.width = Math.round(D.L * u);
    a.height = Math.ceil((D.T + 6) * u);
    const g = a.getContext("2d")!;
    g.scale(u, u);
    g.translate(0, 3);
    paintScene(g, scenes.stub, u);
    art.current = a;
    draw();
  }, [scenes, k, D, draw, torn]);

  const move = useCallback((tear: number, lift: number) => {
    const c = s.current;
    if (sound && tear - c.heard > 0.022) { tearSound(tear - c.heard); c.heard = tear; }
    c.tear = tear; c.lift = lift;
    draw();
  }, [draw, sound]);

  const finish = useCallback(async () => {
    const c = s.current;
    if (c.busy) return;
    c.busy = true;
    if (!reduced) {
      const t0 = c.tear, l0 = c.lift;
      await animate(0, 1, { duration: 0.95 * (1 - t0) + 0.15, ease: [0.45, 0.05, 0.55, 0.95], onUpdate: (v) => move(t0 + (1 - t0) * v, l0 + (0.85 - l0) * v) });
      await animate(0, 1, { duration: 0.24, ease: "easeOut", onUpdate: (v) => { c.free = v; draw(); } });
    }
    setTorn(true);
    onTorn?.();
  }, [draw, move, onTorn, reduced]);

  // A lifted corner shows that the stub comes off.
  useEffect(() => {
    if (!loosens || !scenes || !k || torn || reduced) return;
    const c = s.current;
    if (c.tear) { draw(); return; }
    const a = animate(0, 1, { delay: reveal ? 2.6 : 0.4, duration: 0.8, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => { if (!c.busy && !drag.current) { c.tear = Math.max(c.tear, v * 0.13); c.lift = v; draw(); } } });
    return () => a.stop();
  }, [loosens, scenes, k, torn, reduced, reveal, draw]);

  const drag = useRef<{ x: number; y: number; t0: number; moved: boolean } | null>(null);
  const down = (e: PointerEvent) => {
    if (s.current.busy || e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, t0: s.current.tear, moved: false };
  };
  const pull = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || s.current.busy || reduced) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > 6) d.moved = true;
    if (!d.moved) return;
    const away = Math.max(0, dx), along = Math.max(0, dy);
    const tear = clamp(Math.max(s.current.tear, d.t0 + (away * 1.1 + along * 0.8) / (D.L * k * 0.8)));
    move(tear, clamp(0.45 + away / (150 * k), 0, 1.15));
    if (tear >= 0.97) { drag.current = null; void finish(); }
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || s.current.busy) return;
    if (!d.moved || s.current.tear > 0.55) { void finish(); return; }
    animate(s.current.lift, 0.7, { type: "spring", stiffness: 160, damping: 16, onUpdate: (v) => { if (!drag.current && !s.current.busy) { s.current.lift = v; draw(); } } });
  };

  const stubBox = { width: D.L * k, height: D.T * k };
  const home = { x: D.seam * k, y: D.h * k, rotate: -90 };
  const loose = { ...home, x: home.x + LOOSE * k, scale: 1 };
  const grow = layout === "compact" ? 1.45 : 1; // on a phone the player comes closer
  const rest = { x: ((D.w - D.L * grow) / 2) * k, y: (D.h + 34) * k, rotate: 0, scale: grow };
  const full = torn ? D.h + 34 + D.T * grow : D.h;

  return (
    <motion.div ref={box} className={`tear${reveal ? " inking" : ""}`} initial={false} animate={{ height: full * k }} transition={{ type: "spring", stiffness: 120, damping: 22 }} style={{ ["--dur" as string]: "0.7s" }}>
      {scenes && k > 0 && (
        <>
          <motion.svg
            className="ticket body" viewBox={`0 0 ${scenes.body.w} ${scenes.body.h}`} role="img" aria-label={describe(ticket)}
            style={{ width: scenes.body.w * k, height: scenes.body.h * k }} initial={false}
            animate={torn ? { x: ((D.w - D.seam) / 2) * k } : { x: 0 }} transition={{ type: "spring", stiffness: 90, damping: 18, delay: 0.1 }}
          >
            <Piece scene={scenes.body} />
          </motion.svg>

          {!loosens && (
            <div className="piece" style={{ ...stubBox, transform: `translate(${home.x}px,${home.y}px) rotate(${home.rotate}deg)` }}><StubView ticket={{ ...ticket, voice: null }} layout={layout} /></div>
          )}
          {loosens && !torn && (
            <div className="piece" style={{ ...stubBox, transform: `translate(${home.x}px,${home.y}px) rotate(${home.rotate}deg)` }}>
              <canvas ref={canvas} aria-hidden="true" style={{ position: "absolute", left: -PAD.l * k, top: -PAD.t * k, width: (D.L + PAD.l + PAD.r) * k, height: (D.T + PAD.t + PAD.b) * k }} />
              <button
                type="button" className="grab" aria-label={voice ? "Tear off the stub to hear the voice message" : "Tear off the stub"}
                onPointerDown={down} onPointerMove={pull} onPointerUp={up} onPointerCancel={up}
                onClick={(e) => { if (e.detail === 0) void finish(); }}
              />
            </div>
          )}
          {loosens && torn && (
            <motion.div
              className="piece" style={{ ...stubBox }} initial={reduced ? { ...rest, opacity: 0 } : { ...loose, opacity: 1 }} animate={{ ...rest, opacity: 1 }}
              transition={{ x: { type: "spring", stiffness: 70, damping: 15 }, y: { type: "spring", stiffness: 58, damping: 13 }, rotate: { type: "spring", stiffness: 52, damping: 11 }, opacity: { duration: 0.3 } }}
            >
              {voice ? <StubPlayer ticket={ticket} layout={layout} url={audioUrl!} k={k} /> : <StubView ticket={{ ...ticket, voice: null }} layout={layout} />}
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
}

/** The torn stub, now an audio player printed on paper. */
function StubPlayer({ ticket, layout, url, k }: { ticket: Ticket; layout: Layout; url: string; k: number }) {
  const v = ticket.voice!;
  const p = usePlayer(url, v.duration);
  const b = stubPlay(layout), D = DIMS[layout];
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { btn.current?.focus({ preventScroll: true }); }, []);
  const hit = Math.max(48, b.r * 2 * k + 10);
  const x0 = (b.x + b.r + 18) * k;
  const now = p.progress * v.peaks.length;
  const peaks = p.playing ? v.peaks.map((h, i) => { const near = Math.max(0, 1 - Math.abs(i - now) / 5); return Math.min(1.15, h * (1 + near * 0.35) + near * 0.1 * Math.sin(p.at * 14 + i)); }) : v.peaks;
  return (
    <>
      <StubView ticket={ticket} layout={layout} playing={p.playing} progress={p.at ? p.progress : undefined} peaks={peaks} />
      <button ref={btn} type="button" className="play" aria-label={p.playing ? "Pause the voice message" : "Play the voice message"} onClick={p.toggle} style={{ width: hit, height: hit, left: b.x * k - hit / 2, top: b.y * k - hit / 2 }} />
      <span className="scrub" style={{ left: x0, right: 44 * k, top: D.T * k * 0.26, height: D.T * k * 0.44 }}>
        <input type="range" min={0} max={v.duration} step={0.1} value={Math.min(p.at, v.duration)} aria-label="Position in the voice message" aria-valuetext={`${clock(p.at)} of ${clock(v.duration)}`} onChange={(e) => p.seek(+e.target.value)} />
      </span>
      {p.error && <p className="error under" role="alert">{p.error}</p>}
    </>
  );
}

export { stubPlace };
