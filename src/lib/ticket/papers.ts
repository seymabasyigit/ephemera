import type { EdgeId, FaceId, PaperId, PerfId } from "@/lib/ticket/types";

/** Ephemera palette. Colour is treated as ink: every surface also gets grain, mottling and wear in paint.ts. */
export const INK = {
  archive: "#E9E3D5", blue: "#A8B7C5", rose: "#D6B4B0", lightOlive: "#C6C9A8", butter: "#E0CE91",
  lightTeal: "#80A5A0", ochre: "#CBB77C", sage: "#B9C0A7",
  sepia: "#60564D", ink: "#302E2B", wine: "#762F3B", olive: "#808000",
  /** a lighter cut of Archive for writing surfaces; never pure white */
  leaf: "#F3EEE2",
} as const;

/**
 * Coupons are one paper and one ink: dark on light, except Petrol and Wine, which print in the light ink. `detail` tints the halftone and the second
 * pass of the frame, never lettering. All ink pairs keep small text at 4.5:1 or better.
 */
export interface Paper { name: string; bg: string; ink: string; detail: string }

const { archive, blue, rose, lightOlive, butter, lightTeal, ochre, sage, sepia, ink, wine, olive } = INK;
export const PAPERS: Record<PaperId, Paper> = {
  sage: { name: "Sage", bg: sage, ink: wine, detail: wine },
  rose: { name: "Rose", bg: rose, ink: wine, detail: wine },
  butter: { name: "Butter", bg: butter, ink: sepia, detail: sepia },
  ochre: { name: "Ochre", bg: ochre, ink, detail: ink },
  olive: { name: "Light Olive", bg: lightOlive, ink, detail: olive },
  teal: { name: "Light Teal", bg: lightTeal, ink, detail: ink },
  blue: { name: "Blue", bg: blue, ink, detail: ink },
  archive: { name: "Archive", bg: archive, ink: wine, detail: wine },
  petrol: { name: "Petrol", bg: "#2F5663", ink: INK.leaf, detail: blue },
  peach: { name: "Peach", bg: "#DAB093", ink, detail: wine },
  lilac: { name: "Lilac", bg: "#BCA9BA", ink, detail: ink },
  stone: { name: "Stone", bg: "#C2B7A6", ink, detail: ink },
  mocha: { name: "Mocha", bg: "#B39072", ink, detail: ink },
  wine: { name: "Wine", bg: wine, ink: INK.leaf, detail: rose },
};

/** Papers from earlier editions, so tickets saved with them still open. */
export const RETIRED: Record<string, PaperId> = {
  celadon: "petrol", mist: "olive", forest: "olive", blush: "rose", plum: "rose", mauve: "rose", burgundy: "rose",
  clay: "ochre", orange: "ochre", powder: "blue", indigo: "blue", linen: "archive", archival: "archive", carbon: "archive",
};

/** The ground around a ticket: archival paper with a trace of the ticket's own pigment. */
export function desk(id: PaperId, amount = 0.13) {
  const n = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  const a = PAPERS[id].bg;
  return "#" + [1, 3, 5].map((i) => Math.round(n(archive, i) * (1 - amount) + n(a, i) * amount).toString(16).padStart(2, "0")).join("");
}

export const FACES: Record<FaceId, { name: string; family: string; /** optical size factor */ k: number; lh: number }> = {
  editorial: { name: "Editorial", family: "DM Serif Display", k: 1.02, lh: 1.06 },
  matinee: { name: "Matinee", family: "Caprasimo", k: 0.94, lh: 1.06 },
  picturehouse: { name: "Picture house", family: "Limelight", k: 0.94, lh: 1.08 },
  boxoffice: { name: "Box office", family: "League Gothic", k: 1.36, lh: 0.94 },
  typewriter: { name: "Typewriter", family: "Cutive Mono", k: 0.84, lh: 1.1 },
};

export const HAND = "Mynerve";
export const SANS = "DM Sans";

export const EDGES: Record<EdgeId, string> = { notched: "Notched", scalloped: "Scalloped", stamp: "Stamp", clipped: "Clipped" };
export const PERFS: Record<PerfId, string> = { dots: "Round holes", slots: "Slots", fine: "Pin holes" };
