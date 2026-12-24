import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { audioContext, punchSound } from "@/lib/audio/audio";
import { KEYS } from "@/lib/storage/keys";
import { keepAnswer, openLink } from "@/lib/storage/open-link";
import { formatDate, formatTime } from "@/lib/ticket/format";
import { desk, INK, PAPERS } from "@/lib/ticket/papers";
import { REPLIES, type Invite, type Reply } from "@/lib/ticket/types";
import { Go, Status, useHost, useReduced, Wordmark } from "@/components/shell/app";
import { Envelope, OPENING_MS } from "@/components/envelope/envelope";
import { Archive } from "@/components/ticket/archive";
import { Reg } from "@/components/brand/wordmark";
import { TearTicket } from "@/components/ticket/tear-ticket";

const SOUND = KEYS.sound;

export function Recipient({ id, shared }: { id: string; shared?: boolean }) {
  const host = useHost();
  const [inv, setInv] = useState<Invite | null | "missing" | "error">(null);
  const [stage, setStage] = useState<"closed" | "opening" | "open">("closed");
  const [torn, setTorn] = useState(false);
  const [sound, setSound] = useState(true);
  const reduced = useReduced();

  useEffect(() => {
    let on = true;
    try { setSound(localStorage.getItem(SOUND) !== "off"); } catch { /* optional */ }
    (shared ? openLink(id, host.store) : host.store.get(id)).then((i) => on && setInv(i ?? "missing"), () => on && setInv("error"));
    return () => { on = false; };
  }, [host, id, shared]);

  if (inv === null) return <Status title="Something special is waiting for you." ><p>One moment, it’s just arriving.</p></Status>;
  if (inv === "missing") return <Status title="We couldn’t find this invitation."><p>The link may be cut short. Ask the person who sent it to share it again.</p></Status>;
  if (inv === "error") return <Status title="The invitation didn’t load."><p>Check your connection and try once more.</p><button className="btn" onClick={() => location.reload()}><span>Try again</span></button></Status>;

  const open = () => {
    if (stage !== "closed") return;
    audioContext(); // unlocks sound on iOS while we have a tap
    if (reduced) return setStage("open");
    setStage("opening");
    setTimeout(() => setStage("open"), OPENING_MS);
  };

  return (
    <main className="recipient" data-stage={stage} style={{ "--desk": desk(inv.ticket.paper) } as CSSProperties}>
      <Reg className="tl" /><Reg className="tr" />
      <AnimatePresence mode="popLayout">
        {stage !== "open" ? (
          <motion.section key="env" className="waiting" exit={{ opacity: 0, y: 90, transition: { duration: 0.45, ease: "easeIn" } }}>
            <motion.h1 animate={{ opacity: stage === "opening" ? 0 : 1 }}>Something special is waiting for you.</motion.h1>
            <Envelope ticket={inv.ticket} opening={stage === "opening"} onOpen={open} />
            <motion.p className="micro" animate={{ opacity: stage === "opening" ? 0 : 1 }}>Tap the envelope to open it.</motion.p>
          </motion.section>
        ) : (
          <motion.section key="ticket" className="opened" initial={{ opacity: 0, scale: 0.62, y: -30 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 70, damping: 15, opacity: { duration: 0.35 } }}>
            <Opened inv={inv} torn={torn} onTorn={() => setTorn(true)} sound={sound} reduced={reduced} />
          </motion.section>
        )}
      </AnimatePresence>
      <footer>
        <Wordmark />
        <button type="button" className="quiet" aria-pressed={sound} onClick={() => { setSound(!sound); try { localStorage.setItem(SOUND, sound ? "off" : "on"); } catch { /* optional */ } }}>
          Paper sounds {sound ? "on" : "off"}
        </button>
      </footer>
    </main>
  );
}

function Opened({ inv, torn, onTorn, sound, reduced }: { inv: Invite; torn: boolean; onTorn(): void; sound: boolean; reduced: boolean }) {
  const host = useHost();
  const t = inv.ticket;
  const [reply, setReply] = useState<Reply | null>(inv.reply);
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState(false);
  const [change, setChange] = useState(false);
  const [error, setError] = useState("");
  const result = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (!fresh) return;
    result.current?.focus({ preventScroll: true });
    result.current?.parentElement?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" }); }, [fresh, reply, reduced]);

  const send = async (r: Reply) => {
    setBusy(true); setError("");
    try {
      if (inv.away) keepAnswer(inv.id, r); else await host.store.reply(inv.id, r);
      setReply(r); setFresh(true); setChange(false);
      if (r !== "another" && sound) punchSound();
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  const yes = reply === "love" || reply === "in";
  const who = t.sender || "They";
  const answer = `${REPLIES.find((r) => r.id === reply)?.label ?? ""}! (${t.title})`;

  return (
    <>
      <div className="stage">
        <TearTicket ticket={t} audioUrl={inv.audioUrl} sound={sound} reveal keepsake onTorn={onTorn} />
        {fresh && yes && !reduced && <Chads colors={[PAPERS[t.paper].bg, INK.wine, INK.ochre, INK.blue, INK.rose]} />}
      </div>
      <motion.div className="after" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : 2.3, duration: 0.8 }}>
        <h1 className="sr">{t.title}</h1>
        <p className="plain">{[formatDate(t.date, true), formatTime(t.time), t.location].filter(Boolean).join(", ")}{t.note && <><br />“{t.note}”</>}</p>
        {t.voice && inv.audioUrl && <p className="hand" aria-live="polite">{torn ? "A little message, just for you." : "There’s a voice on the stub. Pull it, or tap to tear."}</p>}
        {!inv.audioUrl && !torn && <p className="hand">The stub is yours to keep. Pull it, or tap to tear.</p>}
        {inv.away?.hadVoice && <p className="micro">{who} also recorded a voice message. It can’t travel in a link, so ask for it if it isn’t with the invitation.</p>}
        {reply && !change ? (
          <motion.div key={reply} className="answer" initial={fresh ? { opacity: 0, y: 14 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: fresh ? 0.35 : 0, type: "spring", stiffness: 90, damping: 16 }}>
            <h2 ref={result} tabIndex={-1}>{yes ? "It’s a date." : "Another day, then."}</h2>
            {inv.away && <p>Now let {t.sender || "them"} know. Your answer isn’t sent by itself.</p>}
            {inv.away && <p><a className="btn" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(answer)}`}><span>Answer on WhatsApp</span></a></p>}
            <p>{inv.away ? "" : yes ? `${who} will see your answer. ` : `${who} will see that you’d like to find a different day. `}<button type="button" className="quiet" onClick={() => setChange(true)}>Change my answer</button></p>
          </motion.div>
        ) : (
          <div className="rsvp" role="group" aria-label="Your answer">
            {REPLIES.map((r) => <button key={r.id} type="button" className={r.id === "another" ? "quiet" : "btn"} disabled={busy} onClick={() => send(r.id)}><span>{r.label}</span></button>)}
          </div>
        )}
        <p className="error" role="alert">{error}</p>
        <Archive ticket={t} />
        {reply && <p className="micro"><Go route={{ to: "create" }}>Create your own ticket</Go></p>}
      </motion.div>
    </>
  );
}

/** Paper dots from the conductor's punch. A single small fall, then gone. */
function Chads({ colors }: { colors: string[] }) {
  const [on, setOn] = useState(true);
  const bits = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (Math.random() - 0.5) * 300, up: -30 - Math.random() * 110, down: 240 + Math.random() * 220, s: 7 + Math.random() * 7, d: 1.6 + Math.random() * 1.3, r: Math.random() * 500 - 250, c: colors[i % colors.length] })), [colors]);
  useEffect(() => { const h = setTimeout(() => setOn(false), 3400); return () => clearTimeout(h); }, []);
  if (!on) return null;
  return (
    <div className="chads" aria-hidden="true">
      {bits.map((b, i) => (
        <motion.i key={i} style={{ width: b.s, height: b.s, background: b.c }} initial={{ x: 0, y: 0, opacity: 1 }}
          animate={{ x: [0, b.x * 0.6, b.x], y: [0, b.up, b.down], rotateX: b.r * 2, rotateZ: b.r, opacity: [1, 1, 0] }} transition={{ duration: b.d, times: [0, 0.26, 1], ease: ["easeOut", "easeIn"] }} />
      ))}
    </div>
  );
}
