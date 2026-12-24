"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_SECONDS, PEAKS } from "@/lib/ticket/types";

type AC = typeof AudioContext;
const Ctx = (): AC | undefined => (typeof window === "undefined" ? undefined : window.AudioContext ?? (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext);

let shared: AudioContext | null = null;
/** One context for the page. Call it from a click so browsers let it run. */
export function audioContext() {
  const C = Ctx();
  if (!C) return null;
  shared ??= new C();
  if (shared.state === "suspended") void shared.resume();
  return shared;
}

export interface Recording { blob: Blob; url: string; duration: number; peaks: number[] }
export type RecState = "idle" | "asking" | "recording" | "paused" | "finishing" | "ready" | "error";

export function peaksOf(data: Float32Array, count = PEAKS) {
  const size = Math.max(1, Math.floor(data.length / count));
  const raw = Array.from({ length: count }, (_, i) => {
    let sum = 0;
    const end = Math.min(data.length, (i + 1) * size);
    for (let j = i * size; j < end; j++) sum += data[j] * data[j];
    return Math.sqrt(sum / size);
  });
  return level(raw);
}
const level = (raw: number[]) => {
  const top = Math.max(...raw, 0.004);
  return raw.map((v) => Math.round(Math.max(0.05, (v / top) ** 0.75) * 100) / 100);
};
function squeeze(list: number[], count = PEAKS) {
  return level(Array.from({ length: count }, (_, i) => {
    const part = list.slice(Math.floor((i * list.length) / count), Math.max(Math.floor((i * list.length) / count) + 1, Math.floor(((i + 1) * list.length) / count)));
    return part.length ? Math.max(...part) : 0;
  }));
}

/** 24 kHz mono WAV. Plays everywhere, including older iPhones that can't open WebM. */
async function toWav(buf: AudioBuffer) {
  const rate = 24000, len = Math.max(1, Math.ceil(Math.min(buf.duration, MAX_SECONDS) * rate));
  const off = new OfflineAudioContext(1, len, rate);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  const v = new DataView(new ArrayBuffer(44 + len * 2));
  const s = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, "RIFF"); v.setUint32(4, 36 + len * 2, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
  return new Blob([v], { type: "audio/wav" });
}

const MIMES = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];

export function recordingSupport(): string | null {
  if (typeof window === "undefined") return null;
  if (!window.isSecureContext) return "Recording needs a secure (https) page.";
  if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia || !Ctx()) return "This browser can’t record sound. Your ticket works without a voice message, or you can open this page in a recent Safari, Chrome or Firefox.";
  return null;
}

const explain = (e: unknown) => {
  switch ((e as DOMException)?.name) {
    case "NotAllowedError": case "SecurityError":
      return window.self !== window.top
        ? "The microphone isn’t available here. If you weren’t asked for permission, open this page in its own browser tab and try again."
        : "The microphone is blocked. Allow it for this page in your browser’s site settings, then try again.";
    case "NotFoundError": case "OverconstrainedError":
      return "No microphone was found. Plug one in or switch device, then try again.";
    case "NotReadableError":
      return "Another app is using the microphone. Close it, then try again.";
    default:
      return "The recording didn’t work. Try again.";
  }
};

/** Real microphone recording: MediaRecorder for the file, an AnalyserNode for the live waveform. */
export function useRecorder() {
  const [state, setState] = useState<RecState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [live, setLive] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [rec, setRec] = useState<Recording | null>(null);

  const r = useRef<{ mr: MediaRecorder; stream: MediaStream; an: AnalyserNode; src: MediaStreamAudioSourceNode; chunks: Blob[]; levels: number[]; ms: number; since: number; timer: number; dead?: boolean } | null>(null);
  const run = useRef(0);

  const release = useCallback(() => {
    const c = r.current;
    if (!c) return;
    clearInterval(c.timer);
    c.src.disconnect();
    c.stream.getTracks().forEach((t) => t.stop());
    r.current = null;
  }, []);

  const spent = () => { const c = r.current; return c ? (c.ms + (c.since ? performance.now() - c.since : 0)) / 1000 : 0; };

  const stop = useCallback(() => {
    const c = r.current;
    if (!c || c.mr.state === "inactive") return;
    c.ms = spent() * 1000;
    c.since = 0;
    setState("finishing");
    c.mr.stop();
  }, []);

  const start = useCallback(async () => {
    const no = recordingSupport();
    if (no) { setError(no); setState("error"); return; }
    const mine = ++run.current;
    setError(""); setElapsed(0); setLive([]); setRec(null); setState("asking");
    const ac = audioContext()!;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) { if (mine === run.current) { setError(explain(e)); setState("error"); } return; }
    if (mine !== run.current) { stream.getTracks().forEach((t) => t.stop()); return; }
    try {
      await ac.resume();
      const mime = MIMES.find((m) => MediaRecorder.isTypeSupported(m));
      const mr = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 64000 });
      const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
      const c = (r.current = { mr, stream, an, src, chunks: [] as Blob[], levels: [] as number[], ms: 0, since: performance.now(), timer: 0 });
      const data = new Float32Array(an.fftSize);
      c.timer = window.setInterval(() => {
        const s = spent();
        setElapsed(Math.min(s, MAX_SECONDS));
        if (c.mr.state !== "recording") return;
        an.getFloatTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += v * v;
        c.levels.push(Math.min(1, Math.sqrt(sum / data.length) * 5));
        setLive(c.levels.slice(-64));
        if (s >= MAX_SECONDS) stop();
      }, 66);
      mr.ondataavailable = (e) => { if (e.data.size) c.chunks.push(e.data); };
      mr.onerror = () => { run.current++; release(); setError("The recording was interrupted. Try again."); setState("error"); };
      stream.getAudioTracks()[0].onended = () => stop(); // microphone unplugged: keep what we have
      mr.onstop = async () => {
        const secs = Math.min(c.ms / 1000, MAX_SECONDS), levels = c.levels;
        const raw = new Blob(c.chunks, { type: mr.mimeType });
        release();
        if (mine !== run.current) return;
        if (secs < 0.6 || !raw.size) { setError("That was too short to hear. Hold on a little longer this time."); setState("error"); return; }
        const isMp4 = mr.mimeType.startsWith("audio/mp4");
        let out: Omit<Recording, "url">;
        try {
          const buf = await ac.decodeAudioData(await raw.arrayBuffer());
          out = { blob: isMp4 ? new Blob([raw], { type: "audio/mp4" }) : await toWav(buf), duration: Math.min(buf.duration || secs, MAX_SECONDS), peaks: peaksOf(buf.getChannelData(0)) };
        } catch {
          if (!isMp4) { setError("This browser couldn’t save the recording. Try again."); setState("error"); return; }
          out = { blob: new Blob([raw], { type: "audio/mp4" }), duration: secs, peaks: squeeze(levels) };
        }
        if (mine !== run.current) return;
        setRec({ ...out, url: URL.createObjectURL(out.blob) });
        setState("ready");
      };
      mr.start(500);
      setState("recording");
    } catch (e) {
      release();
      stream.getTracks().forEach((t) => t.stop());
      setError(explain(e)); setState("error");
    }
  }, [release, stop]);

  const pause = useCallback(() => {
    const c = r.current;
    if (c?.mr.state !== "recording") return;
    c.ms = spent() * 1000; c.since = 0; c.mr.pause(); setState("paused");
  }, []);
  const resume = useCallback(() => {
    const c = r.current;
    if (c?.mr.state !== "paused") return;
    c.since = performance.now(); c.mr.resume(); setState("recording");
  }, []);
  const reset = useCallback(() => { run.current++; if (r.current?.mr.state !== "inactive") r.current?.mr.stop(); release(); setRec(null); setError(""); setElapsed(0); setLive([]); setState("idle"); }, [release]);

  useEffect(() => () => { run.current++; release(); }, [release]);
  return { state, elapsed, live, error, rec, start, stop, pause, resume, reset };
}

/** Playback with smooth progress. */
export function usePlayer(url: string | null, duration: number) {
  const el = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    setPlaying(false); setAt(0); setError("");
    if (!url) return;
    const a = new Audio();
    a.preload = "metadata";
    a.src = url;
    el.current = a;
    let raf = 0;
    const tick = () => { setAt(a.currentTime); raf = requestAnimationFrame(tick); };
    a.onplay = () => { setPlaying(true); cancelAnimationFrame(raf); tick(); };
    a.onpause = () => { setPlaying(false); cancelAnimationFrame(raf); };
    a.onended = () => { setPlaying(false); cancelAnimationFrame(raf); setAt(0); a.currentTime = 0; };
    a.onerror = () => { setPlaying(false); setError("The voice message didn’t load. Reload the page to try again."); };
    return () => { cancelAnimationFrame(raf); a.onerror = null; a.pause(); a.removeAttribute("src"); el.current = null; };
  }, [url]);
  const toggle = () => {
    const a = el.current;
    if (!a) return;
    if (a.paused) a.play().catch((e) => { if (e?.name !== "AbortError") setError("The voice message didn’t play. Tap play again."); }); else a.pause();
  };
  const seek = (s: number) => { if (el.current) { el.current.currentTime = s; setAt(s); } };
  return { playing, at, progress: duration ? Math.min(1, at / duration) : 0, toggle, seek, error };
}

/* ---------- paper sounds ---------- */

let noise: AudioBuffer | null = null;
function grit(freq: number, vol: number, secs: number, q = 0.8) {
  const ac = audioContext();
  if (!ac) return;
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() > 0.55 ? 1 : 0.2);
  }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise;
  f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + secs);
  s.connect(f).connect(g).connect(ac.destination);
  s.start(0, Math.random() * 0.8, secs);
}
/** One fibre giving way. Called as the tear moves, so the sound follows the hand. */
export const tearSound = (speed: number) => grit(2400 + Math.random() * 2600, Math.min(0.11, 0.025 + speed * 1.4), 0.05 + Math.random() * 0.05);
export const punchSound = () => { grit(900, 0.3, 0.05, 1.4); setTimeout(() => grit(3200, 0.08, 0.07), 45); };
