/** The stamp album. Artwork: public/stamps/<id>.webp, drawn by tools/stamps. */
export type StampGroup = "city" | "love" | "flower" | "joy";
export const STAMP_GROUPS: Record<StampGroup, string> = { city: "Cities", love: "Love", flower: "Flowers", joy: "Little joys" };

export const STAMPS = {
  istanbul: ["Istanbul", "city"], paris: ["Paris", "city"], newyork: ["New York", "city"], london: ["London", "city"],
  tokyo: ["Tokyo", "city"], rome: ["Rome", "city"], amsterdam: ["Amsterdam", "city"], venice: ["Venice", "city"],
  balloons: ["Balloons", "love"], letter: ["Love letter", "love"], swans: ["Two swans", "love"],
  key: ["Lock and key", "love"], coffee: ["Two coffees", "love"], rooftop: ["Rooftop cats", "love"],
  tulip: ["Tulip", "flower"], poppy: ["Poppy", "flower"], daisy: ["Daisy", "flower"], lavender: ["Lavender", "flower"],
  airballoon: ["Hot-air balloon", "joy"], lighthouse: ["Lighthouse", "joy"], sailboat: ["Sailboat", "joy"],
  cake: ["Birthday cake", "joy"], vinyl: ["Our song", "joy"], oranges: ["Oranges", "joy"],
} as const satisfies Record<string, readonly [string, StampGroup]>;

export type StampId = keyof typeof STAMPS;
