/**
 * The ticket as a drawing.
 *
 * `bodyScene` and `stubScene` turn a Ticket into plain shapes and text runs with fixed
 * coordinates. The SVG component renders them on screen, the canvas painter uses the same
 * lists for the tear animation and the PNG export, so all three always match.
 *
 * The stub is always drawn lying down (seam along the top edge, play button on the left).
 * On the ticket it is rotated -90deg; once torn off it is used as is.
 */
import { FACES, HAND, PAPERS, SANS } from "@/lib/ticket/papers";
import type { EdgeId, PerfId, Ticket } from "@/lib/ticket/types";
import { LOGO } from "@/components/brand/brand-paths";
import { catalogue } from "@/lib/ticket/templates";
import { PEAKS } from "@/lib/ticket/types";
import { formatDate, formatTime } from "@/lib/ticket/format";

/** Tickets are always landscape. "compact" is the same ticket with larger type, for phones. */
export type Layout = "wide" | "compact";
export type Field = "title" | "recipient" | "sender" | "date" | "time" | "location" | "note" | "voice" | "print";

export type Item =
  | { k: "path"; d: string; fill?: string; stroke?: string; sw?: number; o?: number; f: Field; /** a printed ground, not lettering */ base?: boolean }
  | {
      k: "text"; s: string; x: number; y: number; size: number; font: string; weight?: number; fill: string;
      anchor?: "start" | "middle" | "end"; rot?: number; ls?: number; o?: number; f: Field;
    };

export interface Scene {
  w: number;
  h: number;
  /** outline of the paper */
  d: string;
  bg: string;
  ink: string;
  items: Item[];
  /** where each field sits, for click-to-edit */
  hits: { f: Field; x: number; y: number; w: number; h: number }[];
}

export const DIMS = {
  wide: { w: 1000, h: 466, seam: 800, L: 466, T: 200 },
  compact: { w: 720, h: 436, seam: 572, L: 436, T: 148 },
} as const;

/** Where things sit on the printed side, per size. */
const GRID = {
  wide: { m: 24, gap: 26, band: 148, right: 58, in: 34, label: 14.5, top: 70, title: [58, 30], zone: [90, 126], hand: 29, nameW: 210, by: 245, rule1: 264, head: 288, val: 317, V: 25, time: 190, place: 318, dateW: 168, timeW: 110, rule2: 360, note: 393, noteR: 128, noteS: [26, 15], admit: [350, 86], micro: 9.6 },
  compact: { m: 16, gap: 18, band: 106, right: 32, in: 24, label: 15.5, top: 50, title: [51, 27], zone: [63, 106], hand: 28, nameW: 176, by: 193, rule1: 208, head: 231, val: 259, V: 25, time: 160, place: 262, dateW: 152, timeW: 96, rule2: 304, note: 335, noteR: 82, noteS: [27, 16], admit: [344, 74], micro: 10.5 },
} as const;

/* ---------- measuring ---------- */

let ctx: CanvasRenderingContext2D | null = null;
export function measure(s: string, size: number, font: string, weight = 400, ls = 0) {
  if (typeof document === "undefined") return s.length * size * 0.5;
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return s.length * size * 0.5;
  ctx.font = `${weight} ${size}px "${font}"`;
  return ctx.measureText(s).width + ls * Math.max(0, [...s].length - 1);
}

function wrap(s: string, size: number, font: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  const push = (word: string) => {
    const next = line ? `${line} ${word}` : word;
    if (measure(next, size, font) <= max) { line = next; return; }
    if (line) { lines.push(line); line = ""; }
    // A single word wider than the column is broken by letters.
    let part = "";
    for (const ch of word) {
      if (measure(part + ch, size, font) > max && part) { lines.push(part); part = ch; } else part += ch;
    }
    line = part;
  };
  s.trim().split(/\s+/).filter(Boolean).forEach(push);
  if (line) lines.push(line);
  return lines;
}

/** Largest size at which the text fits the column in `rows` lines. */
function fit(s: string, font: string, max: number, rows: number, from: number, to: number) {
  for (let size = from; size > to; size -= 1) {
    const lines = wrap(s, size, font, max);
    const broke = s.trim().split(/\s+/).some((w) => measure(w, size, font) > max);
    if (lines.length <= rows && !broke) return { size, lines };
  }
  const lines = wrap(s, to, font, max);
  if (lines.length > rows) {
    lines.length = rows;
    lines[rows - 1] = lines[rows - 1].replace(/.$/u, "…");
  }
  return { size: to, lines };
}

/* ---------- outlines ---------- */

const n = (v: number) => Math.round(v * 100) / 100;
type P = [number, number];

/** Edge from a to b, travelling clockwise, with concave bites. */
function bites(a: P, b: P, r: number, pitch: number, lead: number) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
  const room = len - lead * 2;
  const count = Math.max(1, Math.floor((room - r * 2) / pitch) + 1);
  const start = (len - (count - 1) * pitch) / 2;
  let d = "";
  for (let i = 0; i < count; i++) {
    const c = start + i * pitch;
    d += `L${n(a[0] + ux * (c - r))} ${n(a[1] + uy * (c - r))}A${r} ${r} 0 0 0 ${n(a[0] + ux * (c + r))} ${n(a[1] + uy * (c + r))}`;
  }
  return d + `L${n(b[0])} ${n(b[1])}`;
}

/** Corner between two edges. `inA` is where edge one ends, `outB` where edge two begins. */
const corner = (edge: EdgeId, end: P, r: number) =>
  edge === "clipped" ? `L${end[0]} ${end[1]}` : `A${r} ${r} 0 0 0 ${end[0]} ${end[1]}`;

const CORNER: Record<EdgeId, number> = { notched: 24, scalloped: 26, stamp: 0, clipped: 22 };

/** Side of the ticket that is not a seam. Long sides stay straight except on the stamp edge. */
function side(edge: EdgeId, a: P, b: P, short: boolean) {
  if (edge === "stamp") return bites(a, b, 6.5, 20, 4);
  if (edge === "scalloped" && short) return bites(a, b, 11, 30, 6);
  return `L${b[0]} ${b[1]}`;
}

/** Small irregularities where the paper bridges between holes break. */
const jitter = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s) - 0.5) * 2.2;
};

/**
 * The seam in stub coordinates (x along the seam, y towards the stub).
 * dir 1 runs 0→L for the stub, -1 runs L→0 for the body. `bite` is the side the holes cut into.
 */
function seam(L: number, perf: PerfId, dir: 1 | -1, map: (x: number, y: number) => P) {
  const spec = { dots: { r: 5.6, p: 20 }, slots: { r: 7.5, p: 23 }, fine: { r: 2.7, p: 11 } }[perf];
  const count = Math.floor((L - 20) / spec.p);
  const start = (L - (count - 1) * spec.p) / 2;
  const holes = Array.from({ length: count }, (_, i) => start + i * spec.p);
  if (dir < 0) holes.reverse();
  const to = (x: number, y: number) => { const q = map(x, y); return `${n(q[0])} ${n(q[1])}`; };
  let d = "";
  holes.forEach((c) => {
    const i = Math.round((c - start) / spec.p);
    const enter = c - spec.r * dir, leave = c + spec.r * dir;
    // midpoint of the bridge before this hole, slightly rough
    const j = dir > 0 ? i : i + 1;
    if (j > 0 && j < count) d += `L${to(start + (j - 0.5) * spec.p, jitter(j))}`;
    d += `L${to(enter, 0)}`;
    if (perf === "slots") d += `L${to(enter, dir * 2.6)}L${to(leave, dir * 2.6)}L${to(leave, 0)}`;
    else d += `A${spec.r} ${spec.r} 0 0 0 ${to(leave, 0)}`;
  });
  return d;
}

/** Two overlapping punch holes: the maker's mark, cut out once the invitation is accepted. */
export function punchPath(cx: number, cy: number, r: number, vertical = false) {
  const g = r * 0.62, h = Math.sqrt(r * r - g * g);
  return vertical
    ? `M${n(cx - h)} ${n(cy)}A${r} ${r} 0 1 1 ${n(cx + h)} ${n(cy)}A${r} ${r} 0 1 1 ${n(cx - h)} ${n(cy)}Z`
    : `M${n(cx)} ${n(cy - h)}A${r} ${r} 0 1 1 ${n(cx)} ${n(cy + h)}A${r} ${r} 0 1 1 ${n(cx)} ${n(cy - h)}Z`;
}

const frame = (x: number, y: number, w: number, h: number, c: number) =>
  `M${x + c} ${y}H${x + w - c}A${c} ${c} 0 0 0 ${x + w} ${y + c}V${y + h - c}A${c} ${c} 0 0 0 ${x + w - c} ${y + h}H${x + c}A${c} ${c} 0 0 0 ${x} ${y + h - c}V${y + c}A${c} ${c} 0 0 0 ${x + c} ${y}Z`;

export const PUNCH = { wide: { x: 638, y: 401, r: 15 }, compact: { x: 520, y: 390, r: 13 } } as const;

/** The logo, printed in the bottom right corner of the main part. */
const BRAND = { wide: { y: 380, h: 42 }, compact: { y: 313, h: 38 } } as const;
const brandInk: Partial<Record<Layout, string>> = {};
function brandMark(layout: Layout, right: number) {
  const { y, h } = BRAND[layout], k = h / 1586, x = right - 2943 * k;
  return (brandInk[layout] ??= LOGO.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${n(x + (+a - 43) * k)} ${n(y + (+b + 800) * k)}`));
}

/* ---------- body ---------- */

export function bodyScene(t: Ticket, layout: Layout, punched = false): Scene {
  const { h: H, seam: S, L } = DIMS[layout];
  const G = GRID[layout], m = G.m;
  const { bg, ink, detail } = PAPERS[t.paper];
  const face = FACES[t.face];
  const c = CORNER[t.edge];

  let d = `M${c} 0${side(t.edge, [c, 0], [S, 0], false)}`
    + seam(L, t.perf, -1, (x, y) => [S + y, H - x]) + `L${S} ${H}`
    + side(t.edge, [S, H], [c, H], false) + (c ? corner(t.edge, [0, H - c], c) : "")
    + side(t.edge, [0, H - c], [0, c], true) + (c ? corner(t.edge, [c, 0], c) : "") + "Z";
  if (punched) d += punchPath(PUNCH[layout].x, PUNCH[layout].y, PUNCH[layout].r);

  const items: Item[] = [];
  const hits: Scene["hits"] = [];
  const line = (x1: number, y1: number, x2: number, y2: number, o = 1) =>
    items.push({ k: "path", d: `M${x1} ${y1}L${x2} ${y2}`, stroke: ink, sw: 1.5, o, f: "print" });
  const label = (s: string, x: number, y: number, f: Field, size: number) =>
    items.push({ k: "text", s, x, y, size, font: SANS, weight: 500, fill: ink, ls: size * 0.09, o: 0.88, f });

  // Frame, printed twice with a slight misregistration.
  const fy = H - m;
  // Halftone tint rising from the foot of the left band.
  let dots = "";
  const reach = 150;
  for (let row = 0; row * 6.4 < reach; row++) for (let dx = m + 8 + (row % 2) * 3.7; dx < G.band - 6; dx += 7.4) {
    const r = n(2.9 * (1 - (row * 6.4) / reach) + 0.3), dy = n(fy - 8 - row * 6.4);
    if (row < 2 && dx < m + 16) continue;
    dots += `M${n(dx - r)} ${dy}a${r} ${r} 0 1 0 ${n(r * 2)} 0a${r} ${r} 0 1 0 ${n(-r * 2)} 0`;
  }
  items.push({ k: "path", d: dots, fill: detail, o: 0.34, f: "print", base: true });
  items.push({ k: "path", d: frame(m, m, S - m - G.gap, H - m * 2, 16), stroke: ink, sw: 1.6, f: "print" });
  items.push({ k: "path", d: frame(m + 1.6, m + 1.2, S - m - G.gap, H - m * 2, 16), stroke: detail, sw: 1, o: 0.4, f: "print" });

  // Left band
  line(G.band, m, G.band, H - m);
  const mid = H / 2;
  const admit = fit("ADMIT TWO", face.family, G.admit[0], 1, G.admit[1], 20);
  const ax = (m + G.band) / 2 + admit.size * 0.34 - 5;
  items.push({ k: "text", s: "ADMIT TWO", x: ax + 1.8, y: mid - 1.6, size: admit.size, font: face.family, fill: ink, anchor: "middle", rot: -90, o: 0.3, f: "print" });
  items.push({ k: "text", s: "ADMIT TWO", x: ax, y: mid, size: admit.size, font: face.family, fill: ink, anchor: "middle", rot: -90, f: "print" });
  // Microtypography against the divider
  items.push({ k: "text", s: "ephemera", x: G.band - 6, y: fy - 16, size: G.micro, font: SANS, weight: 500, fill: ink, ls: 0.6, rot: -90, f: "print" });
  items.push({ k: "text", s: `Cat. ${catalogue(t)}  Edition 1/1`, x: G.band - 6, y: m + 14, size: G.micro, font: SANS, weight: 500, fill: ink, rot: -90, anchor: "end", ls: 0.6, f: "print" });

  // Text column
  const x0 = G.band + G.in, x1 = S - G.right, cw = x1 - x0;
  label("YOU’RE INVITED TO", x0, G.top, "print", G.label);

  const titleTxt = t.title.trim() || "Something lovely";
  const T = fit(titleTxt, face.family, cw, 2, G.title[0] * face.k, G.title[1] * face.k);
  const lh = T.size * face.lh;

  // Handwritten "for …" and signature
  const forName = t.recipient.trim() ? `for ${t.recipient.trim()}` : "";
  const by = t.sender.trim() ? `with love, ${t.sender.trim()}` : "with love";

  if (forName) {
    const F = fit(forName, HAND, cw - G.nameW, 1, G.hand, 17);
    items.push({ k: "text", s: F.lines[0], x: x1, y: G.top + 3, size: F.size, font: HAND, fill: ink, anchor: "end", f: "recipient" });
  }
  hits.push({ f: "recipient", x: x1 - cw + G.nameW, y: G.top - 27, w: cw - G.nameW, h: 40 });
  // Centre the title in the space between the eyebrow and the signature.
  const y = G.zone[0] + (G.zone[1] - lh * T.lines.length) / 2 + T.size * 0.78;
  hits.push({ f: "title", x: x0 - 6, y: y - T.size * 0.9, w: cw + 12, h: lh * T.lines.length + 8 });
  // Letterpress: a lit lower edge, then a second pass out of register, then the lettering.
  T.lines.forEach((s, i) => items.push({ k: "text", s, x: x0, y: y + i * lh + 1.2, size: T.size, font: face.family, fill: "#F3EEE2", o: 0.28, f: "title" }));
  T.lines.forEach((s, i) => items.push({ k: "text", s, x: x0 + 1.9, y: y + i * lh + 1.3, size: T.size, font: face.family, fill: ink, o: 0.3, f: "title" }));
  T.lines.forEach((s, i) => items.push({ k: "text", s, x: x0, y: y + i * lh, size: T.size, font: face.family, fill: ink, f: "title" }));

  const B = fit(by, HAND, cw, 1, G.hand, 18);
  const byY = G.by;
  items.push({ k: "text", s: B.lines[0], x: x0, y: byY, size: B.size, font: HAND, fill: ink, f: "sender" });
  hits.push({ f: "sender", x: x0 - 6, y: byY - 28, w: cw + 12, h: 40 });

  // Date, time, place
  const V = G.V * face.k;
  const val = (s: string, vx: number, vy: number, max: number, r: number, f: Field) => {
    const q = fit(s, face.family, max, r, V, V * 0.62);
    q.lines.forEach((l, i) => items.push({ k: "text", s: l, x: vx, y: vy + (face.k > 1.2 ? 6 : 0) + i * q.size * 1.12, size: q.size, font: face.family, fill: ink, f }));
  };
  const dateS = formatDate(t.date) || "A day soon", timeS = formatTime(t.time) || "Any time", locS = t.location.trim() || "Somewhere good";
  const xt = x0 + G.time, xp = x0 + G.place, hy = G.rule1 + 5, hh = G.rule2 - G.rule1 - 10;
  line(x0, G.rule1, x1, G.rule1, 0.7);
  label("DATE", x0, G.head, "date", G.label - 1); val(dateS, x0, G.val, G.dateW, 1, "date");
  label("TIME", xt, G.head, "time", G.label - 1); val(timeS, xt, G.val, G.timeW, 1, "time");
  label("LOCATION", xp, G.head, "location", G.label - 1); val(locS, xp, G.val, x1 - xp, 2, "location");
  line(x0, G.rule2, x1, G.rule2, 0.7);
  hits.push({ f: "date", x: x0 - 6, y: hy, w: G.time - 6, h: hh }, { f: "time", x: xt - 6, y: hy, w: G.place - G.time - 6, h: hh }, { f: "location", x: xp - 6, y: hy, w: x1 - xp + 12, h: hh });

  items.push({ k: "path", d: brandMark(layout, x1), fill: ink, f: "print" });

  // Note
  const noteTxt = t.note.trim();
  const nw = cw - G.noteR, ny = G.note;
  if (noteTxt) {
    const N = fit(noteTxt, HAND, nw, 2, G.noteS[0], G.noteS[1]);
    const nlh = N.size * 1.12;
    const off = N.lines.length === 1 ? 11 : 0;
    N.lines.forEach((s, i) => items.push({ k: "text", s, x: x0, y: ny + off + i * nlh, size: N.size, font: HAND, fill: ink, f: "note" }));
  }
  hits.push({ f: "note", x: x0 - 6, y: ny - 28, w: nw + 12, h: 66 });

  return { w: S, h: H, d, bg, ink, items, hits };
}

/* ---------- stub ---------- */

export interface StubOptions { playing?: boolean; progress?: number; peaks?: number[] }

export function stubScene(t: Ticket, layout: Layout, o: StubOptions = {}): Scene {
  const { L, T } = DIMS[layout];
  const { bg, ink, detail } = PAPERS[t.paper];
  const c = CORNER[t.edge];
  const d = `M0 0` + seam(L, t.perf, 1, (x, y) => [x, y]) + `L${L} 0`
    + side(t.edge, [L, 0], [L, T - c], false) + (c ? corner(t.edge, [L - c, T], c) : "")
    + side(t.edge, [L - c, T], [c, T], true) + (c ? corner(t.edge, [0, T - c], c) : "")
    + side(t.edge, [0, T - c], [0, 0], false) + "Z";

  const items: Item[] = [];
  const roomy = layout === "wide", e = GRID[layout].m;
  items.push({ k: "path", d: frame(e, e, L - e * 2, T - e * 2, 14), stroke: ink, sw: 1.6, f: "print" });
  items.push({ k: "path", d: frame(e + 1.4, e + 1.2, L - e * 2, T - e * 2, 14), stroke: detail, sw: 1, o: 0.4, f: "print" });
  const cy = T / 2;
  const small = roomy ? 13.5 : 15, foot = T - (roomy ? 39 : 27), inset = roomy ? 50 : 34;

  if (t.voice || o.peaks) {
    const p = stubPlay(layout);
    const circle = `M${p.x - p.r} ${p.y}a${p.r} ${p.r} 0 1 0 ${p.r * 2} 0a${p.r} ${p.r} 0 1 0 ${-p.r * 2} 0Z`;
    items.push({ k: "path", d: circle, stroke: ink, sw: 1.8, fill: bg, f: "voice" });
    items.push(o.playing
      ? { k: "path", d: `M${p.x - 8} ${p.y - 10}h5.5v20h-5.5zM${p.x + 2.5} ${p.y - 10}h5.5v20h-5.5z`, fill: ink, f: "voice" }
      : { k: "path", d: `M${p.x - 6.5} ${p.y - 11}L${p.x + 12} ${p.y}L${p.x - 6.5} ${p.y + 11}Z`, fill: ink, f: "voice" });
    const [x0, x1] = stubWave(layout);
    const peaks = o.peaks ?? t.voice!.peaks;
    const step = (x1 - x0) / (PEAKS - 1);
    const maxH = T - (roomy ? 118 : 84), wy = cy - (roomy ? 4 : 8);
    let on = "", off = "";
    for (let i = 0; i < PEAKS; i++) {
      const h = Math.max(3, (peaks[i] ?? 0) * maxH) / 2;
      const x = n(x0 + i * step);
      const seg = `M${x} ${n(wy - h)}V${n(wy + h)}`;
      if (o.progress === undefined || i / PEAKS < o.progress) on += seg; else off += seg;
    }
    const sw = Math.min(4, step * 0.52);
    if (off) items.push({ k: "path", d: off, stroke: ink, sw, o: 0.38, f: "voice" });
    if (on) items.push({ k: "path", d: on, stroke: ink, sw, f: "voice" });
    items.push({ k: "text", s: `Nº ${t.serial}`, x: x0, y: foot, size: small, font: SANS, weight: 500, fill: ink, ls: 0.8, f: "print" });
    const secs = t.voice ? Math.round(t.voice.duration) : 0;
    if (secs) items.push({ k: "text", s: `0:${String(Math.min(59, secs)).padStart(2, "0")}`.replace("0:59", secs >= 60 ? "1:00" : "0:59"), x: x1, y: foot, size: small, font: SANS, weight: 500, fill: ink, anchor: "end", f: "voice" });
  } else {
    // No voice message: a barcode made from the serial number
    let bar = "", x = inset + 2;
    const bits = [...t.serial, ...t.serial, ...t.serial, ...t.serial].map(Number);
    const top = roomy ? 50 : 32, bot = T - (roomy ? 64 : 47);
    for (let i = 0; x < L - inset - 4; i++) {
      const w = 1.5 + ((bits[i % bits.length] * 7 + i * 3) % 5) * 1.25;
      if (x + w > L - inset) break;
      bar += `M${n(x)} ${top}h${n(w)}V${bot}h${n(-w)}z`;
      x += w + 2.6 + ((bits[(i + 2) % bits.length] + i) % 3) * 1.7;
    }
    items.push({ k: "path", d: bar, fill: ink, f: "print" });
    items.push({ k: "text", s: `Nº ${t.serial}`, x: inset + 2, y: foot, size: small, font: SANS, weight: 500, fill: ink, ls: 0.8, f: "print" });
    items.push({ k: "text", s: "Keep this part", x: L - inset - 2, y: foot, size: small, font: SANS, weight: 500, fill: ink, anchor: "end", f: "print" });
  }
  return { w: L, h: T, d, bg, ink, items, hits: [] };
}

export const stubPlay = (layout: Layout) => ({ x: layout === "wide" ? 76 : 60, y: DIMS[layout].T / 2, r: 27 });
/** Left and right end of the waveform. */
export const stubWave = (layout: Layout) => (layout === "wide" ? [125, DIMS.wide.L - 48] : [106, DIMS.compact.L - 34]);

/** What a screen reader hears for the whole ticket. */
export function describe(t: Ticket) {
  return [
    `Admit two. ${t.recipient ? `${t.recipient}, you’re` : "You’re"} invited to ${t.title || "something lovely"}${t.sender ? `, with love, ${t.sender}` : ""}.`,
    t.date && `Date: ${formatDate(t.date, true)}.`, t.time && `Time: ${formatTime(t.time)}.`,
    t.location && `Location: ${t.location}.`, t.note && `Note: ${t.note}.`,
    t.voice && `There is a ${Math.round(t.voice.duration)} second voice message on the stub.`,
  ].filter(Boolean).join(" ");
}
