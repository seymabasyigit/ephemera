/** Canvas side of the ticket: paper grain, the scene painter, and PNG export. */
import { bodyScene, DIMS, measure, stubScene, type Layout, type Scene } from "@/lib/ticket/scene";
import { desk, FACES, HAND, SANS } from "@/lib/ticket/papers";
import type { Ticket } from "@/lib/ticket/types";

/* ---------- fonts ---------- */

let fontsReady: Promise<void> | null = null;
export function loadFonts() {
  // Sample text covers Latin and Latin Extended so accented names measure correctly.
  const sample = "Admit Şığüñé 0:19";
  fontsReady ??= Promise.race([
    Promise.all([
      ...Object.values(FACES).map((f) => document.fonts.load(`400 40px "${f.family}"`, sample)),
      document.fonts.load(`400 30px "${HAND}"`, sample),
      document.fonts.load(`500 14px "${SANS}"`, sample),
    ]),
    new Promise((r) => setTimeout(r, 6000)),
  ]).then(() => undefined, () => undefined);
  return fontsReady;
}

/* ---------- grain ---------- */

let grain: HTMLCanvasElement | null = null;
let wear: HTMLCanvasElement | null = null;

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const TILE = 512;
/** Draws at every wrapped position, so the tile repeats without seams. */
const wrapped = (draw: (ox: number, oy: number) => void) => { for (const ox of [-TILE, 0, TILE]) for (const oy of [-TILE, 0, TILE]) draw(ox, oy); };

/**
 * Pigment absorbed into paper: blotchy tone, tooth, and fibres that took more or less ink.
 * Transparent, so it sits over any colour, light or dark.
 */
export function grainTile() {
  if (grain) return grain;
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const g = c.getContext("2d")!;
  const r = rng(7);
  const tooth = document.createElement("canvas");
  tooth.width = tooth.height = TILE;
  const tg = tooth.getContext("2d")!;
  const img = tg.createImageData(TILE, TILE);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r(), light = v > 0.5;
    img.data[i] = light ? 250 : 40; img.data[i + 1] = light ? 244 : 34; img.data[i + 2] = light ? 230 : 30;
    img.data[i + 3] = Math.abs(v - 0.5) * (light ? 64 : 38);
  }
  tg.putImageData(img, 0, 0);
  // uneven absorption
  for (let i = 0; i < 30; i++) {
    const x = r() * TILE, y = r() * TILE, rad = 40 + r() * 110, light = r() > 0.5, a = 0.012 + r() * 0.022;
    wrapped((ox, oy) => {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      const col = light ? "250,244,230" : "48,36,30";
      gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    });
  }
  g.drawImage(tooth, 0, 0);
  for (let i = 0; i < 230; i++) {
    const x = r() * TILE, y = r() * TILE, a = r() * Math.PI, l = 5 + r() * 20, bend = (r() - 0.5) * 8;
    g.strokeStyle = r() > 0.45 ? "rgba(250,244,230,.26)" : "rgba(48,36,30,.16)";
    g.lineWidth = 0.4 + r() * 0.6;
    wrapped((ox, oy) => {
      g.beginPath(); g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + bend, y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
      g.stroke();
    });
  }
  // foxing: a few rust-brown age spots
  for (let i = 0; i < 26; i++) {
    const x = r() * TILE, y = r() * TILE, rad = 0.6 + r() * r() * 3.2;
    g.fillStyle = `rgba(96,72,48,${0.1 + r() * 0.16})`;
    wrapped((ox, oy) => { g.beginPath(); g.ellipse(x + ox, y + oy, rad, rad * (0.7 + r() * 0.01), 0, 0, 7); g.fill(); });
  }
  return (grain = c);
}

/** Missing specks of ink, drawn in the paper colour over the print. */
export function wearTile() {
  if (wear) return wear;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(31);
  g.fillStyle = "#000";
  for (let i = 0; i < 760; i++) {
    g.globalAlpha = 0.25 + r() * 0.6;
    g.beginPath();
    g.arc(r() * 256, r() * 256, 0.25 + r() * r() * 1.25, 0, 7);
    g.fill();
  }
  // faded ink: soft areas where the roller carried less
  for (let i = 0; i < 9; i++) {
    const x = r() * 256, y = r() * 256, rad = 26 + r() * 46;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, "rgba(0,0,0,.15)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  return (wear = c);
}

const urls = new Map<string, string>();
export function grainUrl() {
  if (!urls.has("grain")) urls.set("grain", grainTile().toDataURL());
  return urls.get("grain")!;
}
/** Worn specks tinted with the paper colour, for the SVG ticket. */
export function wearUrl(color: string) {
  if (!urls.has(color)) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    g.drawImage(wearTile(), 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = color;
    g.fillRect(0, 0, 256, 256);
    urls.set(color, c.toDataURL());
  }
  return urls.get(color)!;
}

/* ---------- painter ---------- */

/** Strokes along the outline, wide and faint to narrow, that yellow the edge of the paper. */
export const AGE = [[46, 0.045], [26, 0.05], [12, 0.06], [4, 0.09]] as const;

export function paintScene(g: CanvasRenderingContext2D, s: Scene, scale: number) {
  const shape = new Path2D(s.d);
  g.save();
  g.fillStyle = s.bg;
  g.fill(shape, "evenodd");
  g.clip(shape, "evenodd");

  for (const it of s.items) if (it.k === "path" && it.base) { g.globalAlpha = it.o ?? 1; g.fillStyle = it.fill!; g.fill(new Path2D(it.d)); }
  g.globalAlpha = 1;

  // Print layer on its own canvas, so worn specks remove ink and not paper.
  const layer = document.createElement("canvas");
  layer.width = Math.ceil(s.w * scale);
  layer.height = Math.ceil(s.h * scale);
  const p = layer.getContext("2d")!;
  p.scale(scale, scale);
  for (const it of s.items) {
    p.globalAlpha = it.o ?? 1;
    if (it.k === "path") {
      if (it.base) continue;
      const path = new Path2D(it.d);
      if (it.fill) { p.fillStyle = it.fill; p.fill(path); }
      if (it.stroke) { p.strokeStyle = it.stroke; p.lineWidth = it.sw ?? 1; p.stroke(path); }
      continue;
    }
    p.save();
    p.fillStyle = it.fill;
    p.font = `${it.weight ?? 400} ${it.size}px "${it.font}"`;
    p.translate(it.x, it.y);
    if (it.rot) p.rotate((it.rot * Math.PI) / 180);
    const w = measure(it.s, it.size, it.font, it.weight, it.ls);
    let x = it.anchor === "end" ? -w : it.anchor === "middle" ? -w / 2 : 0;
    if (it.ls) {
      for (const ch of it.s) { p.fillText(ch, x, 0); x += p.measureText(ch).width + it.ls; }
    } else p.fillText(it.s, x, 0);
    p.restore();
  }
  p.globalAlpha = 1;
  p.globalCompositeOperation = "destination-out";
  p.fillStyle = p.createPattern(wearTile(), "repeat")!;
  p.fillRect(0, 0, s.w, s.h);

  g.drawImage(layer, 0, 0, s.w, s.h);
  // edges toned by handling
  for (const [w, o] of AGE) { g.globalAlpha = o; g.lineWidth = w; g.strokeStyle = "#60564D"; g.stroke(shape); }
  g.globalAlpha = 1;
  g.fillStyle = g.createPattern(grainTile(), "repeat")!;
  g.fillRect(0, 0, s.w, s.h);
  g.restore();
}

/* ---------- export ---------- */

export async function ticketPng(t: Ticket): Promise<Blob> {
  const layout: Layout = "wide";
  await loadFonts();
  const D = DIMS[layout];
  const pad = 60, scale = 3;
  const c = document.createElement("canvas");
  c.width = Math.round((D.w + pad * 2) * scale);
  c.height = Math.round((D.h + pad * 2) * scale);
  const g = c.getContext("2d");
  if (!g) throw new Error("no canvas");
  g.scale(scale, scale);
  g.fillStyle = desk(t.paper);
  g.fillRect(0, 0, D.w + pad * 2, D.h + pad * 2);
  g.fillStyle = g.createPattern(grainTile(), "repeat")!;
  g.fillRect(0, 0, D.w + pad * 2, D.h + pad * 2);
  g.translate(pad, pad);

  const body = bodyScene(t, layout), stub = stubScene(t, layout);
  const place = (draw: () => void) => {
    g.save();
    g.translate(D.seam, D.h); g.rotate(-Math.PI / 2);
    draw();
    g.restore();
  };
  // Shadow first, for both pieces, then the pieces.
  g.save();
  g.shadowColor = "rgba(32,23,18,.28)";
  g.shadowBlur = 26 * scale;
  g.shadowOffsetY = 12 * scale;
  g.fillStyle = body.bg;
  g.fill(new Path2D(body.d), "evenodd");
  place(() => g.fill(new Path2D(stub.d)));
  g.restore();
  paintScene(g, body, scale);
  place(() => paintScene(g, stub, scale));

  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("export failed"))), "image/png"));
}
