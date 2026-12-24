import type { StampId } from "@/lib/ticket/stamps";

export type PaperId = "sage" | "rose" | "butter" | "ochre" | "olive" | "teal" | "blue" | "archive" | "petrol" | "peach" | "lilac" | "stone" | "mocha" | "wine";
export type FaceId = "editorial" | "matinee" | "picturehouse" | "boxoffice" | "typewriter";
export type EdgeId = "notched" | "scalloped" | "stamp" | "clipped";
export type PerfId = "dots" | "slots" | "fine";
export type Reply = "love" | "in" | "another";

export interface Voice {
  /** seconds */
  duration: number;
  /** 0..1, PEAKS values */
  peaks: number[];
}

/** Everything printed on a ticket. This is what gets stored. */
export interface Ticket {
  serial: string;
  template: string;
  title: string;
  recipient: string;
  sender: string;
  date: string; // yyyy-mm-dd or ""
  time: string; // HH:mm or ""
  location: string;
  note: string;
  paper: PaperId;
  face: FaceId;
  edge: EdgeId;
  perf: PerfId;
  stamp: StampId;
  /** day the ticket was made, printed on the postmark */
  posted: string;
  voice: Voice | null;
}

export interface Invite {
  id: string;
  ticket: Ticket;
  audioUrl: string | null;
  reply: Reply | null;
  /** Opened from a link on another device: nothing here reaches the sender by itself. */
  away?: { hadVoice: boolean };
}

export const PEAKS = 44;
export const MAX_SECONDS = 60;
export const LIMITS = { title: 60, recipient: 24, sender: 24, location: 60, note: 120 } as const;

export const REPLIES: { id: Reply; label: string }[] = [
  { id: "love", label: "I’d love to" },
  { id: "in", label: "Count me in" },
  { id: "another", label: "Let’s find another day" },
];
