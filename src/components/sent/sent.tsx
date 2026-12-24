import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ticketPng } from "@/lib/ticket/paint";
import { desk } from "@/lib/ticket/papers";
import { isFresh, markFresh, remember, tokenFor } from "@/lib/storage/store";
import { REPLIES, type Invite } from "@/lib/ticket/types";
import { Go, layoutFor, Status, useHost, useWidth, Wordmark } from "@/components/shell/app";
import { Archive } from "@/components/ticket/archive";
import { Success } from "@/components/sent/success";
import { TicketView } from "@/components/ticket/ticket";

/** The creator's private page for a finished ticket: share, download, see the reply, edit. */
export function Sent({ id }: { id: string }) {
  const host = useHost();
  const [inv, setInv] = useState<Invite | null | "missing" | "error">(null);
  const [mine, setMine] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [box, w] = useWidth<HTMLDivElement>();
  const [fresh] = useState(() => isFresh(id));
  const title = useRef<HTMLHeadingElement>(null);
  const loaded = inv !== null;
  useEffect(() => {
    if (!fresh || !loaded) return;
    title.current?.focus({ preventScroll: true });
    const h = setTimeout(() => markFresh(""), 500); // celebrate once
    return () => clearTimeout(h);
  }, [fresh, loaded]);

  const load = useCallback(() => host.store.get(id).then((i) => {
    setInv(i ?? "missing");
    const tk = tokenFor(id);
    setMine(!!tk);
    if (i && tk) remember({ id, token: tk, title: i.ticket.title });
    return i;
  }, () => { setInv("error"); return null; }), [host, id]);
  useEffect(() => { void load(); setCanShare(typeof navigator.share === "function"); }, [load]);

  if (inv === null) return <Status title="Fetching your ticket…" />;
  if (inv === "missing") return <Status title="We couldn’t find this ticket."><p>Tickets are kept in the browser they were made in.</p><Go route={{ to: "create" }} className="btn"><span>Create a ticket</span></Go></Status>;
  if (inv === "error") return <Status title="Your ticket didn’t load."><p>Check your connection, then reload the page.</p></Status>;

  const t = inv.ticket;
  const url = host.share(inv);
  const words = `${t.recipient ? `${t.recipient}, s` : "S"}omething special is waiting for you.`;
  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); setMsg(done); } catch { setMsg("Copying is blocked here. Select the link and copy it yourself."); }
  };
  const png = async () => {
    setBusy("png"); setMsg("");
    try {
      await host.save(await ticketPng(t), `ephemera-${t.serial}.png`);
      setMsg("Picture ready.");
    } catch { setMsg("The picture didn’t save. Try again."); }
    setBusy("");
  };
  const voice = async () => {
    setBusy("voice"); setMsg("");
    try {
      const b = await (await fetch(inv.audioUrl!)).blob();
      await host.save(b, `ephemera-${t.serial}-voice.${b.type.includes("wav") ? "wav" : "m4a"}`);
      setMsg("Voice message saved. Attach it when you send the link.");
    } catch { setMsg("The recording didn’t save. Try again."); }
    setBusy("");
  };
  const refresh = async () => { setBusy("reply"); const i = await load(); setBusy(""); setMsg(i?.reply ? "" : "No answer in this browser yet. If they opened the link on their own device, their answer comes to you as a message."); };
  const reply = REPLIES.find((r) => r.id === inv.reply);
  const them = t.recipient || "They";

  return (
    <main className="sent" style={{ "--desk": desk(t.paper) } as CSSProperties}>
      <header><Wordmark />{mine && <Go className="quiet" route={{ to: "edit", id }}>Edit ticket</Go>}</header>
      {fresh ? <Success ticket={t} /> : (
      <motion.div ref={box} className="sent-ticket" initial={{ opacity: 0, y: -50, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} transition={{ type: "spring", stiffness: 80, damping: 15 }}>
        <TicketView ticket={t} layout={layoutFor(w)} audioUrl={inv.audioUrl} />
      </motion.div>
      )}
      <section className="sent-side">
        <h1 ref={title} tabIndex={-1}>{fresh && !reply ? "Signed, stamped and ready." : reply ? (inv.reply === "another" ? `${them} asked for another day.` : "It’s a date.") : "Your ticket is ready."}</h1>
        <p>{fresh && !reply ? "Your ticket is made. " : ""}{reply ? `${them} answered “${reply.label}”.` : "Send the link. They can open it on any device, without an account."}</p>

        <p className="notice"><strong>What the link carries.</strong> {inv.audioUrl
          ? "The ticket and your words. Your voice message is too large for a link and stays in this browser: save it below and send it along. "
          : "The whole ticket. "}If you edit the ticket, send the new link. Their answer comes to you as a message.</p>

        <div className="send">
          <input className="link" readOnly value={url} aria-label="Invitation link" onFocus={(e) => e.target.select()} />
          <button className="btn" onClick={() => copy(url, "Link copied.")}><span>Copy link</span></button>
          <a className="btn plainer" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${words} ${url}`)}`}><span>Send on WhatsApp</span></a>
          <button className="btn plainer" disabled={!!busy} onClick={png}><span>{busy === "png" ? "Saving…" : "Download PNG"}</span></button>
          <p className="note" role="status">{msg}</p>
        </div>

        <ul className="actions">
          <li><Go className="quiet" route={{ to: "invite", id }}>Open as recipient</Go></li>
          {!reply && <li><button className="quiet" disabled={busy === "reply"} onClick={refresh}>Check for a reply</button></li>}
          {inv.audioUrl && <li><button className="quiet" disabled={busy === "voice"} onClick={voice}>Save voice message</button></li>}
          {canShare && <li><button className="quiet" onClick={() => navigator.share({ title: words, url }).catch(() => undefined)}>Share another way</button></li>}
        </ul>
        <Archive ticket={t} />
      </section>
    </main>
  );
}
