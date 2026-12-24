"use client";
import { motion } from "motion/react";
import { useEffect, useId, useMemo, useState } from "react";
import { formatDate } from "@/lib/ticket/format";
import { INK as INKS, PAPERS } from "@/lib/ticket/papers";
import { bodyScene } from "@/lib/ticket/scene";
import { STAMPS } from "@/lib/ticket/stamps";
import type { Ticket } from "@/lib/ticket/types";
import { useHost } from "@/components/shell/app";
import { HOUSE_STAMP } from "@/components/brand/brand-paths";

const RED = INKS.wine, BLUE = INKS.blue, INK = INKS.ink, STOCK = INKS.leaf, W = 600, H = 390;
const round = (x: number, y: number, w: number, h: number, r: number) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const BORDER = round(0, 0, W, H, 14) + round(15, 15, W - 30, H - 30, 5);

function Stripes({ id }: { id: string }) {
  return (
    <pattern id={id} width="104" height="20" patternUnits="userSpaceOnUse" patternTransform="skewX(-42)">
      <rect width="104" height="20" fill={STOCK} /><rect width="32" height="20" fill={RED} /><rect x="52" width="32" height="20" fill={BLUE} />
    </pattern>
  );
}

/** Address side: airmail stripes, label, handwritten lines, the chosen stamp and its postmark. */
export function EnvelopeFront({ ticket: t }: { ticket: Ticket }) {
  const host = useHost();
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const lines = [t.recipient ? `To ${t.recipient}` : "To someone special", t.sender ? `With love, ${t.sender}` : "With love", "Open me somewhere nice"];
  return (
    <svg className="env-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs>
        <Stripes id={`s${id}`} />
        <path id={`u${id}`} d="M385 96a43 43 0 0 1 86 0" /><path id={`d${id}`} d="M377.500 96a50.500 50.500 0 0 0 101 0" />
      </defs>
      <path d={round(0, 0, W, H, 14)} fill={STOCK} />
      <path d={BORDER} fillRule="evenodd" fill={`url(#s${id})`} />
      <g>
        <rect x="44" y="42" width="128" height="66" rx="5" fill={BLUE} />
        <g fill={INK} fontFamily="DM Sans" fontWeight="500" fontSize="16"><text x="56" y="66" textLength="104" lengthAdjust="spacingAndGlyphs">VIA AIR MAIL</text><text x="56" y="97">PAR</text><text x="160" y="97" textAnchor="end">AVION</text></g>
        <path d="M56 76.500H138" stroke={INK} strokeWidth="1.3" /><path d="M160 76.500l-7-1.600h-6l-6-6h-3l3 6h-5l-3-3h-2l2 4.600l-2 4.600h2l3-3h5l-3 6h3l6-6h6Z" fill={INK} />
      </g>
      {/* The sender's stamp goes top right, under the postmark. The small house stamp, bottom right, never changes. */}
      <svg x="504" y="288" width="60" height="71" viewBox={HOUSE_STAMP.box} overflow="visible"><path d={HOUSE_STAMP.d} fill={RED} transform="rotate(2 250 295)" /></svg>
      <image href={host.asset(`stamps/${t.stamp}.webp`)} x="444" y="30" width="124" height="155" transform="rotate(2 506 108)" style={{ filter: "drop-shadow(0 1px 1.5px rgba(48,46,43,.4))" }} />
      <g fill="none" stroke={INK} opacity=".78">
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} strokeWidth="1.9" d={`M270 ${68 + i * 10}q13 -9 26 0t26 0t26 0t${i === 0 || i === 5 ? 26 : 20} 0`} />)}
        <circle cx="428" cy="96" r="56" strokeWidth="2.2" /><circle cx="428" cy="96" r="34" strokeWidth="1.1" />
        <g fill={INK} stroke="none" fontFamily="DM Sans" fontWeight="500" textAnchor="middle">
          <text fontSize="10.500" letterSpacing="1"><textPath href={`#u${id}`} startOffset="50%">EPHEMERA POST</textPath></text>
          <text fontSize="10.500" letterSpacing="1"><textPath href={`#d${id}`} startOffset="50%">WITH LOVE</textPath></text>
          {(() => { const [md, y] = formatDate(t.posted).toUpperCase().split(", "); return md ? <><text x="428" y="96" fontSize="14">{md}</text><text x="428" y="111" fontSize="12">{y}</text></> : <text x="428" y="101" fontSize="14">AIR MAIL</text>; })()}
        </g>
      </g>
      {lines.map((s, i) => (
        <g key={i}>
          <path d={`M44 ${270 + i * 36}H352`} stroke={INK} strokeWidth="1.500" strokeDasharray="1.500 3" opacity=".75" />
          <text x="54" y={262 + i * 36} fontFamily="Mynerve" fontSize="25" fill={RED}>{s}</text>
        </g>
      ))}
    </svg>
  );
}

/** Flap side. The ticket waits inside. */
function EnvelopeBack({ ticket: t, open }: { ticket: Ticket; open: boolean }) {
  const p = PAPERS[t.paper];
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const outline = useMemo(() => bodyScene({ ...t, title: "a" }, "wide").d, [t]);
  const pocket = "M0 10L280 232Q300 246 320 232L600 10V376a14 14 0 0 1-14 14H14a14 14 0 0 1-14-14Z";
  const flap = "M14 0H586a14 14 0 0 1 9 24L326 236Q300 256 274 236L5 24A14 14 0 0 1 14 0Z";
  const edge = "rgba(32,23,18,.16)";
  return (
    <>
      <svg className="env-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><path d={round(0, 0, W, H, 14)} fill="#FAF7EF" /></svg>
      <motion.span className="env-ticket" initial={false} animate={{ y: open ? "-74%" : "0%" }} transition={{ delay: 0.5, duration: 0.85, ease: [0.3, 0.75, 0.25, 1] }}>
        <svg viewBox="0 0 800 466" aria-hidden="true"><path d={outline} fill={p.bg} /><path d="M148 24V442" stroke={p.ink} strokeWidth="2" /><rect x="24" y="24" width="750" height="418" rx="3" fill="none" stroke={p.ink} strokeWidth="2" /></svg>
      </motion.span>
      <svg className="env-svg env-front" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs><Stripes id={`s${id}`} /><clipPath id={`c${id}`}><path d={pocket} /></clipPath></defs>
        <path d={pocket} fill={STOCK} />
        <g clipPath={`url(#c${id})`}><path d={BORDER} fillRule="evenodd" fill={`url(#s${id})`} /></g>
        <path d="M8 384L272 196Q300 178 328 196L592 384" fill="none" stroke={edge} strokeWidth="1.500" />
        <path d="M0 10L280 232Q300 246 320 232L600 10" fill="none" stroke={edge} strokeWidth="1.500" />
      </svg>
      <motion.span className="env-flap" initial={false} animate={{ rotateX: open ? 180 : 0, zIndex: open ? 0 : 4 }} transition={{ rotateX: { duration: 0.6, ease: [0.45, 0, 0.3, 1] }, zIndex: { delay: 0.3, duration: 0 } }}>
        <svg viewBox="0 0 600 250" aria-hidden="true">
          <defs><clipPath id={`f${id}`}><path d={flap} /></clipPath><Stripes id={`t${id}`} /></defs>
          <path d={flap} style={{ fill: open ? "#FAF7EF" : STOCK, transition: "fill 0s .3s" }} />
          <g clipPath={`url(#f${id})`} style={{ opacity: open ? 0 : 1, transition: "opacity 0s .3s" }}><path d={BORDER} fillRule="evenodd" fill={`url(#t${id})`} /></g>
          <path d={flap} fill="none" stroke={edge} strokeWidth="1.500" />
        </svg>
      </motion.span>
    </>
  );
}

/** The delivery: tap to turn it over, the flap lifts, the ticket slides out. */
export function Envelope({ ticket: t, opening, onOpen }: { ticket: Ticket; opening: boolean; onOpen(): void }) {
  const [side, setSide] = useState<"front" | "back">("front");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!opening) return;
    const a = setTimeout(() => setSide("back"), 260), b = setTimeout(() => setOpen(true), 720);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [opening]);
  return (
    <motion.button
      type="button" className="envelope" onClick={onOpen} aria-label={`Open the envelope${t.recipient ? ` addressed to ${t.recipient}` : ""}. The stamp shows: ${STAMPS[t.stamp][0]}.`}
      initial={{ opacity: 0, y: 40, rotate: -5 }} animate={{ opacity: 1, y: opening ? 50 : 0, rotate: opening ? 0 : -2 }} whileHover={opening ? undefined : { rotate: 0, y: -5 }} whileTap={{ scale: 0.985 }}
      transition={{ type: "spring", stiffness: 90, damping: 16 }}
    >
      {side === "front"
        ? <motion.span className="env-face" animate={{ rotateY: opening ? 90 : 0 }} transition={{ duration: 0.26, ease: [0.77, 0, 0.175, 1] }}><EnvelopeFront ticket={t} /></motion.span>
        : <motion.span className="env-face" initial={{ rotateY: -90 }} animate={{ rotateY: 0 }} transition={{ duration: 0.36, ease: [0.23, 1, 0.32, 1] }}><EnvelopeBack ticket={t} open={open} /></motion.span>}
    </motion.button>
  );
}
export const OPENING_MS = 2150;
