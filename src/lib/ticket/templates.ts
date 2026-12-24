import type { Ticket } from "@/lib/ticket/types";

type Preset = Pick<Ticket, "title" | "note" | "paper" | "face" | "edge" | "perf" | "time" | "stamp">;
export interface Template { id: string; name: string; preset: Preset }

export const TEMPLATES: Template[] = [
  { id: "date", name: "Romantic date", preset: { title: "One slow evening, just us", note: "wear the thing you never get to wear", time: "19:30", paper: "sage", face: "editorial", edge: "notched", perf: "dots", stamp: "balloons" } },
  { id: "cinema", name: "Cinema night", preset: { title: "The late show", note: "I’ll get the popcorn. you pick the seats", time: "21:00", paper: "archive", face: "picturehouse", edge: "scalloped", perf: "dots", stamp: "newyork" } },
  { id: "birthday", name: "Birthday surprise", preset: { title: "Someone’s birthday. Guess whose?", note: "act surprised, okay?", time: "20:00", paper: "butter", face: "matinee", edge: "scalloped", perf: "slots", stamp: "cake" } },
  { id: "coffee", name: "Coffee together", preset: { title: "Two coffees and all the news", note: "no rush, no phones", time: "10:30", paper: "ochre", face: "matinee", edge: "stamp", perf: "fine", stamp: "coffee" } },
  { id: "dinner", name: "Dinner for two", preset: { title: "Dinner on the roof", note: "I’m cooking. be brave", time: "20:00", paper: "rose", face: "editorial", edge: "notched", perf: "dots", stamp: "rooftop" } },
  { id: "weekend", name: "Weekend escape", preset: { title: "Two nights by the sea", note: "pack one good jumper", time: "09:00", paper: "teal", face: "boxoffice", edge: "clipped", perf: "slots", stamp: "sailboat" } },
  { id: "secret", name: "Secret adventure", preset: { title: "I can’t tell you yet", note: "comfortable shoes. that’s all I’ll say", time: "11:00", paper: "olive", face: "typewriter", edge: "stamp", perf: "slots", stamp: "airballoon" } },
  { id: "because", name: "Just because", preset: { title: "A walk, for no reason", note: "I just missed you", time: "17:30", paper: "blue", face: "editorial", edge: "notched", perf: "fine", stamp: "daisy" } },
  { id: "custom", name: "Start blank", preset: { title: "", note: "", time: "", paper: "archive", face: "editorial", edge: "clipped", perf: "dots", stamp: "letter" } },
];

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** Place in the collection index, 1 to 9. */
export const indexOf = (id: string) => Math.max(0, TEMPLATES.findIndex((t) => t.id === id)) + 1;
/** Catalogue number printed on every ticket, for example 02.204817 */
export const catalogue = (t: Pick<Ticket, "template" | "serial">) => `${String(indexOf(t.template)).padStart(2, "0")}.${t.serial}`;

export function blankTicket(templateId = "date"): Ticket {
  const t = TEMPLATES.find((x) => x.id === templateId) ?? TEMPLATES[0];
  return {
    serial: String(100000 + Math.floor(Math.random() * 899999)),
    template: t.id,
    recipient: "",
    sender: "",
    date: "",
    location: "",
    voice: null,
    posted: today(),
    ...t.preset,
  };
}
