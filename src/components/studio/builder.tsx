"use client";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Recording } from "@/lib/audio/audio";
import { KEYS } from "@/lib/storage/keys";
import { desk as deskOf, FACES, PAPERS } from "@/lib/ticket/papers";
import type { Field } from "@/lib/ticket/scene";
import { STAMP_GROUPS, STAMPS, type StampGroup, type StampId } from "@/lib/ticket/stamps";
import { markFresh, mine, remember, tokenFor, type AudioChange, type Mine } from "@/lib/storage/store";
import { blankTicket } from "@/lib/ticket/templates";
import { LIMITS, type FaceId, type PaperId, type Ticket } from "@/lib/ticket/types";
import { cleanTicket } from "@/lib/ticket/validate";
import { Go, Status, useHost, useReduced, Wordmark } from "@/components/shell/app";
import { Archive } from "@/components/ticket/archive";
import { Cuts, Group, Pick } from "./controls";
import { Recorder } from "./recorder";
import { CHECK, ENVELOPE, PAPER, STEPS, VOICE, WORDS } from "./steps";
import { Summary } from "./summary";
import { Stage } from "@/components/ticket/stage";
import { Reg } from "@/components/brand/wordmark";

const DRAFT = KEYS.draft;

const DRAWER = [0.32, 0.72, 0, 1] as const;

function useWide() {
  const [wide, set] = useState(true);
  useEffect(() => {
    const m = matchMedia("(max-width: 639px), (max-width: 899px) and (orientation: portrait)"), f = () => set(!m.matches);
    f(); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return wide;
}

/** The front page and the studio. `id` opens a saved ticket for editing. */
export function Builder({ id }: { id?: string }) {
  const host = useHost();
  const reduced = useReduced(), wide = useWide();
  const [t, setT] = useState<Ticket | null>(null);
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState(!!id);
  const [step, setStep] = useState(0);
  const [audio, setAudio] = useState<AudioChange>(undefined);
  const [url, setUrl] = useState<string | null>(null);
  const [rec, setRec] = useState<{ busy: boolean; draft: Recording | null }>({ busy: false, draft: null });
  const [active, setActive] = useState<Field | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [load, setLoad] = useState<"ok" | "missing" | "error">("ok");
  const [last, setLast] = useState<Mine | null>(null);
  const form = useRef<HTMLFormElement>(null), body = useRef<HTMLDivElement>(null), start = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null), moved = useRef(false), wasOpen = useRef(false), token = useRef("");
  const drag = useDragControls();

  useEffect(() => { if (!id) setLast(mine()[0] ?? null); }, [id]);
  useEffect(() => {
    if (!id) {
      let first: Ticket = { ...blankTicket(), title: "", note: "", time: "" };
      try { const d = localStorage.getItem(DRAFT); if (d) { first = { ...cleanTicket(JSON.parse(d)), voice: null }; setTouched(true); } } catch { /* no draft */ }
      setT(first);
      return;
    }
    token.current = host.mode === "live" && location.hash.length === 23 ? location.hash.slice(1) : tokenFor(id);
    let on = true;
    host.store.get(id).then((inv) => {
      if (!on) return;
      if (!inv || !token.current) return setLoad("missing");
      setT(inv.ticket); setUrl(inv.audioUrl);
    }, () => on && setLoad("error"));
    return () => { on = false; };
  }, [id, host]);
  useEffect(() => { if (!id && t && touched) try { localStorage.setItem(DRAFT, JSON.stringify(t)); } catch { /* optional */ } }, [t, id, touched]);

  // The panel has its own address, so the phone's back button closes it.
  useEffect(() => {
    if (id) return;
    const f = () => setOpen(location.hash === "#create");
    f();
    addEventListener("popstate", f);
    return () => removeEventListener("popstate", f);
  }, [id]);
  const show = () => { history.pushState({ ...history.state, studio: true }, "", "#create"); setOpen(true); };
  const hide = useCallback(() => {
    if (id) { host.go({ to: "sent", id, token: token.current }); return; }
    if (history.state?.studio) history.back(); else { history.replaceState(history.state, "", location.pathname + location.search); setOpen(false); }
  }, [host, id]);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy && !rec.busy) hide(); };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [open, busy, rec.busy, hide]);

  // Focus goes into the panel when it opens, to each new step, and back to the button when it closes.
  const ready = !!t;
  useEffect(() => {
    if (!ready) return;
    if (open && (!wasOpen.current || moved.current)) { body.current?.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }); }
    if (!open && wasOpen.current) start.current?.focus({ preventScroll: true });
    wasOpen.current = open; moved.current = false;
  }, [open, step, ready]);

  if (load !== "ok") return (
    <Status title={load === "missing" ? "This ticket can’t be edited from here." : "Your ticket didn’t load."}>
      <p>{load === "missing" ? "Editing needs the private link you got when you made it, or the browser you made it in." : "Check your connection, then reload the page."}</p>
      <Go route={{ to: "create" }} className="btn"><span>Create a new ticket</span></Go>
    </Status>
  );
  if (!t) return <Status title={id ? "Getting your ticket out…" : "Make every little moment feel special."} />;

  const set = (p: Partial<Ticket>) => { setT((o) => o && { ...o, ...p }); setTouched(true); setError(""); };
  const attach = (r: Recording) => { setAudio(r.blob); setUrl(r.url); set({ voice: { duration: r.duration, peaks: r.peaks } }); };

  const focusField = (f: Field) => requestAnimationFrame(() => {
    const el = form.current?.elements.namedItem(f) as HTMLInputElement | null;
    el?.scrollIntoView({ block: "center" });
    el?.focus({ preventScroll: true });
  });
  /** Every way of changing step comes through here, so nothing half-done is lost. */
  const goTo = (n: number) => {
    if (n === step || rec.busy) return;
    if (n > WORDS && !t.title.trim()) { setStep(WORDS); setError("Give the invitation a title first."); focusField("title"); return; }
    if (step === VOICE && rec.draft) attach(rec.draft);
    moved.current = true; setError(""); setStep(n);
  };
  const pick = (f: Field) => { setError(""); setStep(WORDS); focusField(f); };

  const finish = async () => {
    setBusy(true); setError("");
    try {
      let to = id;
      if (id) await host.store.update(id, token.current, t, audio);
      else {
        const made = await host.store.create(t, audio ?? null);
        to = made.id; token.current = made.token;
        try { localStorage.removeItem(DRAFT); } catch { /* optional */ }
        markFresh(made.id);
      }
      remember({ id: to!, token: token.current, title: t.title.trim() });
      host.go({ to: "sent", id: to!, token: token.current });
    } catch (e) {
      setError((e as Error).message || "That didn’t save. Try again.");
      setBusy(false);
    }
  };

  const field = (f: Field) => ({ name: f, id: `f-${f}`, onFocus: () => setActive(f), onBlur: () => setActive(null) });
  const onward = step === CHECK ? (busy ? "Making your ticket…" : id ? "Save changes" : "Make this ticket")
    : step === VOICE ? (rec.draft ? "Attach and continue" : t.voice ? "Continue" : "Continue without a voice")
    : "Continue";
  /** Every step opens the same way: title, a line of help, a rule. */
  const head = (n: number, help: ReactNode) => (
    <header className="step-head">
      <h2 ref={step === n ? heading : undefined} tabIndex={-1}>{id && n === CHECK ? "Review your changes" : STEPS[n].title}</h2>
      <p className="help">{help}</p>
    </header>
  );

  return (
    <div className="studio" data-open={open} style={{ "--desk": open ? deskOf(t.paper) : "var(--ground)" } as CSSProperties}>
      <main className="home">
        <header className="top"><Wordmark onClick={(e) => { if (open) { e.preventDefault(); hide(); } }} /></header>
        <div className="hero">
          <AnimatePresence mode="popLayout" initial={false}>
            {!open && (
              <motion.div key="say" className="say" initial={{ opacity: 0, y: reduced ? 0 : -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}>
                <h1>Make every little moment feel special.</h1>
                <p>Turn your plans into a little keepsake. Create a personalized ticket, leave a voice message, and send it to someone special.</p>
              </motion.div>
            )}
          </AnimatePresence>
          {open && <h1 className="sr">{id ? "Edit your ticket" : "Create your ticket"}</h1>}
          <motion.div className="stage" layout={!reduced} transition={{ duration: 0.5, ease: DRAWER }}>
            <Stage mode={!open ? "home" : step === ENVELOPE ? "envelope" : step === CHECK ? "both" : "ticket"} ticket={t} audioUrl={url} onPick={pick} active={active} />
          </motion.div>
          <AnimatePresence mode="popLayout" initial={false}>
            {!open && (
              <motion.div key="do" className="do" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.35, delay: 0.1 }}>
                <button ref={start} type="button" className="btn wide" onClick={show} aria-expanded={open}><span>Create Your Ticket</span></button>
                <p className="micro">No account needed. Made with love, shared in seconds.</p>
                {last && <p className="micro"><Go route={{ to: "sent", id: last.id }}>Back to your last ticket, “{last.title}”</Go></p>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {open && <div className="stage-foot"><p className="micro">Click any words on the ticket to change them.</p><Archive ticket={t} /></div>}
        {open && <><Reg className="tr" /><Reg className="br" /></>}
      </main>

      <AnimatePresence initial={false}>
        {open && (
          <motion.aside
            key="panel" className="panel" aria-label={id ? "Edit ticket" : "Create ticket"}
            initial={wide ? { x: "100%" } : { y: "100%" }} animate={{ x: 0, y: 0 }}
            exit={{ ...(wide ? { x: "100%" } : { y: "100%" }), transition: { duration: 0.3, ease: DRAWER } }} transition={{ duration: 0.5, ease: DRAWER }}
            drag={wide ? false : "y"} dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.9 }} dragMomentum={false}
            onDragEnd={(_, i) => { if ((i.offset.y > 160 || i.velocity.y > 500) && !rec.busy && !busy) hide(); }}
          >
            <header className="panel-head">
              <div className="grip" aria-hidden="true" onPointerDown={(e) => drag.start(e)} />
              <div className="panel-bar">
                <p role="status">Step {step + 1} of {STEPS.length}</p>
                {id ? <button type="button" className="quiet" disabled={rec.busy || busy} onClick={hide}>Cancel</button> : (
                  <button type="button" className="quiet shut" disabled={rec.busy || busy} onClick={hide} aria-label="Close" title="Close">
                    <svg viewBox="0 0 20 20" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg>
                  </button>
                )}
              </div>
              <ol className="steps">
                {STEPS.map((s, i) => (
                  <li key={s.name}><button type="button" disabled={(rec.busy || busy) && i !== step} aria-label={s.name} aria-current={i === step ? "step" : undefined} data-done={i < step} onClick={() => goTo(i)}>{s.name}</button></li>
                ))}
              </ol>
            </header>

            <form ref={form} className="panel-form" noValidate onSubmit={(e) => { e.preventDefault(); if (step === CHECK) { if (!busy) void finish(); } else goTo(step + 1); }}>
              <div ref={body} className="panel-body">
                <section className="step" hidden={step !== PAPER}>
                  {head(PAPER, "Colour, lettering and edges. The ticket changes as you choose.")}
                  <Group title="Colour" value={PAPERS[t.paper].name} className="papers">
                    {(Object.keys(PAPERS) as PaperId[]).map((p) => <Pick key={p} name="paper" on={t.paper === p} onPick={() => set({ paper: p })} label={PAPERS[p].name} style={{ background: PAPERS[p].bg, color: PAPERS[p].ink }} />)}
                  </Group>
                  <Group title="Type" value={FACES[t.face].name} className="faces">
                    {(Object.keys(FACES) as FaceId[]).map((f) => (
                      <Pick key={f} name="face" on={t.face === f} onPick={() => set({ face: f })} label={FACES[f].name} style={{ fontFamily: `"${FACES[f].family}"`, fontSize: `${19 * FACES[f].k}px` }}>love</Pick>
                    ))}
                  </Group>
                  <Cuts t={t} set={set} />
                </section>

                <section className="step letter" hidden={step !== WORDS}>
                  {head(WORDS, "Only the title is needed. Anything you leave empty stays open.")}
                  <label><span>For</span><input {...field("recipient")} value={t.recipient} maxLength={LIMITS.recipient} placeholder="their name" autoComplete="off" enterKeyHint="next" onChange={(e) => set({ recipient: e.target.value })} /></label>
                  <label className="long"><span>You’re invited to</span><input {...field("title")} value={t.title} maxLength={LIMITS.title} placeholder="something lovely" autoComplete="off" required aria-invalid={!!error && !t.title.trim()} aria-describedby={error ? "title-error" : undefined} onChange={(e) => set({ title: e.target.value })} /></label>
                  {error && !t.title.trim() && <p id="title-error" className="error" role="alert">{error}</p>}
                  <div className="two">
                    <label><span>on</span><input {...field("date")} type="date" aria-label="on, date" value={t.date} onChange={(e) => set({ date: e.target.value })} /></label>
                    <label><span>at</span><input {...field("time")} type="time" aria-label="at, time" value={t.time} onChange={(e) => set({ time: e.target.value })} /></label>
                  </div>
                  <label><span>Meet me at</span><input {...field("location")} value={t.location} maxLength={LIMITS.location} placeholder="our usual spot" autoComplete="off" onChange={(e) => set({ location: e.target.value })} /></label>
                  <label><span>P.S.</span><textarea {...field("note")} aria-label="P.S., a personal note" rows={2} value={t.note} maxLength={LIMITS.note} placeholder="a small note, in your words" onChange={(e) => set({ note: e.target.value.replace(/\n/g, " ") })} /></label>
                  <label><span>With love,</span><input {...field("sender")} aria-label="With love, your name" value={t.sender} maxLength={LIMITS.sender} placeholder="your name" autoComplete="off" onChange={(e) => set({ sender: e.target.value })} /></label>
                </section>

                <section className="step" hidden={step !== VOICE}>
                  {head(VOICE, "Up to a minute, on the part that tears off. Without one, the stub carries a barcode.")}
                  <Recorder voice={t.voice} url={url} onState={setRec} onAttach={attach} onRemove={() => { setAudio(null); setUrl(null); set({ voice: null }); }} />
                </section>

                <section className="step" hidden={step !== ENVELOPE}>
                  {head(ENVELOPE, "The envelope is the first thing they’ll see. Your stamp goes in the top corner, above our small house stamp.")}
                  {(Object.keys(STAMP_GROUPS) as StampGroup[]).map((g) => (
                    <Group key={g} title={STAMP_GROUPS[g]} value={STAMPS[t.stamp][1] === g ? STAMPS[t.stamp][0] : undefined} className="album">
                      {(Object.keys(STAMPS) as StampId[]).filter((s) => STAMPS[s][1] === g).map((s) => (
                        <Pick key={s} name="stamp" on={t.stamp === s} onPick={() => set({ stamp: s })} label={STAMPS[s][0]}>
                          <img src={host.asset(`stamps/${s}.webp`)} alt="" width={400} height={500} loading="lazy" decoding="async" />
                        </Pick>
                      ))}
                    </Group>
                  ))}
                </section>

                <section className="step" hidden={step !== CHECK}>
                  {head(CHECK, t.voice ? "Have one last look, and press play on the stub to hear it as they will." : "Have one last look. You can still edit it later.")}
                  <Summary t={t} go={goTo} />
                </section>
              </div>

              <footer className="panel-foot">
                {error && step === CHECK && <p className="error" role="alert">{error}</p>}
                {rec.busy && step === VOICE && <p className="micro">Stop the recording to move on.</p>}
                <div>
                  {step > 0 && <button type="button" className="quiet" disabled={rec.busy || busy} onClick={() => goTo(step - 1)}>Back</button>}
                  <button type="submit" className="btn" disabled={rec.busy || busy}><span>{onward}</span></button>
                </div>
              </footer>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
