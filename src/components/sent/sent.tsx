"use client";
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

const LOCKED = "Nothing was sent. In preview mode the link opens only in this browser.";

/** The creator's private page for a finished ticket: share, download, see the reply, edit. */
export function Sent({ id }: { id: string }) {
  const host = useHost();
  const live = host.mode === "live";
  const [inv, setInv] = useState<Invite | null | "missing" | "error">(null);
  const [token, setToken] = useState("");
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
    const tk = live && location.hash.length === 23 ? location.hash.slice(1) : tokenFor(id);
    setToken(tk);
    if (i && tk) remember({ id, token: tk, title: i.ticket.title });
    return i;
  }, () => { setInv("error"); return null; }), [host, id, live]);
  useEffect(() => { void load(); setCanShare(typeof navigator.share === "function"); }, [load]);

  if (inv === null) return <Status title="Fetching your ticket…" />;
  if (inv === "missing") return <Status title="We couldn’t find this ticket."><Go route={{ to: "create" }} className="btn"><span>Create a ticket</span></Go></Status>;
  if (inv === "error") return <Status title="Your ticket didn’t load."><p>Check your connection, then reload the page.</p></Status>;

  const t = inv.ticket;
  const url = host.link({ to: "invite", id });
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
  const refresh = async () => { setBusy("reply"); const i = await load(); setBusy(""); setMsg(i?.reply ? "" : "No reply yet."); };
  const reply = REPLIES.find((r) => r.id === inv.reply);
  const them = t.recipient || "They";

  return (
    <main className="sent" style={{ "--desk": desk(t.paper) } as CSSProperties}>
      <header><Wordmark />{token && <Go className="quiet" route={{ to: "edit", id, token }}>Edit ticket</Go>}</header>
      {fresh ? <Success ticket={t} /> : (
      <motion.div ref={box} className="sent-ticket" initial={{ opacity: 0, y: -50, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} transition={{ type: "spring", stiffness: 80, damping: 15 }}>
        <TicketView ticket={t} layout={layoutFor(w)} audioUrl={inv.audioUrl} />
      </motion.div>
      )}
      <section className="sent-side">
        <h1 ref={title} tabIndex={-1}>{fresh && !reply ? "Signed, stamped and ready." : reply ? (inv.reply === "another" ? `${them} asked for another day.` : "It’s a date.") : "Your ticket is ready."}</h1>
        <p>{fresh && !reply ? "Your ticket is made. " : ""}{reply ? `${them} answered “${reply.label}”.` : live ? `Send the link. They can open it${inv.audioUrl ? " and hear you" : ""} without an account.` : inv.audioUrl ? "Open it the way they will: tear the stub and listen." : "Open it the way they will."}</p>

        {!live && (
          <p className="notice"><strong>Preview mode.</strong> This ticket is saved in this browser only, so its link won’t open for anyone else. Sending links turns on when the site is connected to its database.</p>
        )}

        <div className="send">
          {live && <input className="link" readOnly value={url} aria-label="Invitation link" onFocus={(e) => e.target.select()} />}
          <button className="btn" onClick={() => (live ? copy(url, "Link copied.") : setMsg(LOCKED))}><span>Copy link</span></button>
          {live ? <a className="btn plainer" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${words} ${url}`)}`}><span>Send on WhatsApp</span></a>
            : <button className="btn plainer" onClick={() => setMsg(LOCKED)}><span>Send on WhatsApp</span></button>}
          <button className="btn plainer" disabled={!!busy} onClick={png}><span>{busy === "png" ? "Saving…" : "Download PNG"}</span></button>
          <p className="note" role="status">{msg}</p>
        </div>

        <ul className="actions">
          <li><Go className="quiet" route={{ to: "invite", id }}>Open as recipient</Go></li>
          {!reply && <li><button className="quiet" disabled={busy === "reply"} onClick={refresh}>Check for a reply</button></li>}
          {live && canShare && <li><button className="quiet" onClick={() => navigator.share({ title: words, url }).catch(() => undefined)}>Share another way</button></li>}
          {live && token && <li><button className="quiet" onClick={() => copy(host.link({ to: "sent", id, token }), "Private link copied. Keep it to yourself: it can edit the ticket.")}>Copy my private link</button></li>}
        </ul>
        <Archive ticket={t} />
      </section>
    </main>
  );
}
