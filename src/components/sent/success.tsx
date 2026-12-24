"use client";
import { motion } from "motion/react";
import type { Ticket } from "@/lib/ticket/types";
import { useHost, useReduced } from "@/components/shell/app";
import { TicketView } from "@/components/ticket/ticket";

/** Shown once, right after a ticket is made. The bird arrives with the envelope and then stays put. */
export function Success({ ticket }: { ticket: Ticket }) {
  const host = useHost();
  const still = useReduced();
  return (
    <div className="success">
      <motion.img
        src={host.asset("success-scene.webp")} width={1250} height={1000} alt="A wine-red mailbox with a letter inside, on a hill of poppies, daisies and lavender. A white bird flies in with an airmail envelope."
        initial={still ? false : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
      />
      <motion.img
        className="bird" src={host.asset("success-bird.webp")} width={1250} height={1000} alt=""
        initial={still ? false : { opacity: 0, x: "-42%", y: "-26%", rotate: -14 }} animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
        transition={{ delay: 0.25, duration: 1.3, ease: [0.23, 1, 0.32, 1], opacity: { delay: 0.25, duration: 0.3 } }}
      />
      <motion.div className="success-ticket" initial={still ? false : { opacity: 0, y: 30, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: -4 }} transition={{ delay: 0.55, type: "spring", duration: 0.7, bounce: 0.2 }}>
        <TicketView ticket={ticket} layout="wide" />
      </motion.div>
    </div>
  );
}
