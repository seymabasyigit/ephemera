"use client";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useState } from "react";
import type { Field } from "@/lib/ticket/scene";
import { blankTicket } from "@/lib/ticket/templates";
import type { Ticket } from "@/lib/ticket/types";
import { layoutFor, useReduced, useWidth } from "@/components/shell/app";
import { EnvelopeFront } from "@/components/envelope/envelope";
import { TicketView } from "@/components/ticket/ticket";

const wave = (seed: number) => ({ duration: 23, peaks: Array.from({ length: 44 }, (_, i) => 0.2 + 0.75 * Math.abs(Math.sin(i * 0.5 + seed) * Math.cos(i * 0.17 + seed * 2))) });
const sample = (id: string, o: Partial<Ticket>): Ticket => ({ ...blankTicket(id), ...o });
const year = new Date().getFullYear() + 1;
const SAMPLES: Ticket[] = [
  sample("date", { serial: "204817", title: "Dinner on the roof", note: "I’m cooking. be brave", time: "20:00", recipient: "Ada", sender: "Tom", date: `${year}-05-08`, location: "Up the back stairs", voice: wave(1) }),
  sample("cinema", { paper: "butter", serial: "560042", recipient: "Lena", sender: "Kai", date: `${year}-02-20`, location: "The little cinema", voice: wave(3) }),
  sample("dinner", { serial: "118230", title: "Sunday pancakes, my place", recipient: "Mina", sender: "Jo", date: `${year}-03-14`, note: "you bring the blueberries", location: "Third floor, blue door", voice: wave(2) }),
];

type Pose = { x: number; y: number; r: number };
const REST: Pose[] = [{ x: 0, y: 0, r: -2 }, { x: 3, y: -8, r: 6 }, { x: -3, y: 9, r: -10 }];
const FAN: Pose[] = [{ x: 0, y: 0, r: 0 }, { x: 9, y: -16, r: 8 }, { x: -9, y: 16, r: -9 }];
const WORK: Pose[] = [{ x: 0, y: 0, r: 0 }, { x: 2, y: -8, r: 4.5 }, { x: -2, y: 8, r: -5 }];

/** "home" shows samples; the others put the person's own ticket on top of the same stack. */
export type Mode = "home" | "ticket" | "envelope" | "both";
interface Props { mode: Mode; ticket: Ticket; audioUrl: string | null; onPick(f: Field): void; active: Field | null; }

export function Stage({ mode, ticket, audioUrl, onPick, active }: Props) {
  const home = mode === "home";
  const [box, w] = useWidth<HTMLDivElement>();
  const layout = layoutFor(w, 470);
  const reduced = useReduced();
  const mx = useMotionValue(0), my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 }), sy = useSpring(my, { stiffness: 60, damping: 18 });
  const [order, setOrder] = useState([0, 1, 2]);
  const [fan, setFan] = useState(false);
  useEffect(() => { if (!home) { setOrder([0, 1, 2]); setFan(false); mx.set(0); my.set(0); } }, [home, mx, my]);
  useEffect(() => {
    if (!home || reduced) return;
    const f = (e: PointerEvent) => { if (e.pointerType === "mouse") { mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); } };
    addEventListener("pointermove", f, { passive: true });
    return () => removeEventListener("pointermove", f);
  }, [home, reduced, mx, my]);

  const poses = home ? (fan ? FAN : REST) : WORK;
  const withEnvelope = mode === "envelope" || mode === "both";
  return (
    <div ref={box} className="stack">
      {SAMPLES.map((s, i) => {
        const depth = order.indexOf(i), mineOnTop = !home && i === 0;
        return (
          <Card key={i} depth={depth} pose={poses[depth]} sx={sx} sy={sy} float={home ? i * -2.3 : null}>
            {mineOnTop ? <TicketView ticket={ticket} layout={layout} onPick={onPick} active={active} audioUrl={audioUrl} /> : <TicketView ticket={s} layout={layout} decorative />}
          </Card>
        );
      })}
      <AnimatePresence>
        {withEnvelope && (
          <motion.div
            key="env" className="stack-env" style={{ zIndex: mode === "envelope" ? 6 : 0 }}
            initial={{ opacity: 0, y: "30%", scale: 0.95 }} exit={{ opacity: 0, y: "20%", transition: { duration: 0.2 } }}
            animate={mode === "envelope" ? { opacity: 1, x: "0%", y: "0%", scale: 1, rotate: -2 } : { opacity: 1, x: "26%", y: "48%", scale: 0.62, rotate: 4 }}
            transition={{ type: "spring", duration: 0.55, bounce: 0.12 }}
          ><EnvelopeFront ticket={ticket} /></motion.div>
        )}
      </AnimatePresence>
      {home && (
        <button
          className="stack-hit" type="button" aria-label="Three sample tickets. Press to bring the next one to the front."
          onPointerEnter={(e) => e.pointerType === "mouse" && setFan(true)} onPointerLeave={() => setFan(false)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setFan(true)} onBlur={() => setFan(false)}
          onClick={() => setOrder(([a, b, c]) => [b, c, a])}
        />
      )}
    </div>
  );
}

function Card({ depth, pose: p, sx, sy, float, children }: { depth: number; pose: Pose; sx: MotionValue<number>; sy: MotionValue<number>; float: number | null; children: React.ReactNode }) {
  const pull = [26, 14, 7][depth];
  const x = useTransform(sx, (v) => v * pull), y = useTransform(sy, (v) => v * pull);
  const rotateY = useTransform(sx, (v) => v * 8), rotateX = useTransform(sy, (v) => v * -8);
  return (
    <motion.div className="card" style={{ x, y, rotateX, rotateY, zIndex: 3 - depth }}>
      <motion.div className="card-in" initial={false} animate={{ x: `${p.x}%`, y: `${p.y}%`, rotate: p.r, scale: 1 - depth * 0.02 }} transition={{ type: "spring", duration: 0.6, bounce: 0.15 }}>
        <div className={float === null ? "" : "float"} style={float === null ? undefined : { animationDelay: `${float}s` }}>{children}</div>
      </motion.div>
    </motion.div>
  );
}
