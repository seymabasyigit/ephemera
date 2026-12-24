/** The create panel, in order. */
export const STEPS = [
  { name: "Personalize", title: "Personalize your ticket" },
  { name: "Details", title: "Invitation details" },
  { name: "Voice", title: "Voice message" },
  { name: "Envelope", title: "Envelope and stamp" },
  { name: "Review", title: "Ready to send" },
] as const;
export const PAPER = 0, WORDS = 1, VOICE = 2, ENVELOPE = 3, CHECK = 4;
