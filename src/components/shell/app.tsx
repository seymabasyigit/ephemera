import { MotionConfig } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import type { Layout } from "@/lib/ticket/scene";
import { grainUrl, loadFonts } from "@/lib/ticket/paint";
import type { Store } from "@/lib/storage/store";
import type { Invite } from "@/lib/ticket/types";
import { WordmarkArt } from "@/components/brand/wordmark";

export type Route =
  | { to: "create" }
  | { to: "edit"; id: string }
  | { to: "sent"; id: string }
  | { to: "invite"; id: string }
  /** a link from someone else: id is the packed ticket, see share-link.ts */
  | { to: "open"; id: string };

/** Everything components need from the outside: storage, routes, files. See site.tsx. */
export interface Host {
  store: Store;
  href(r: Route): string;
  go(r: Route): void;
  /** absolute address to send to someone, with the ticket inside it */
  share(inv: Invite): string;
  /** address of a file in public/ */
  asset(path: string): string;
  save(blob: Blob, name: string): Promise<void>;
}

const Ctx = createContext<Host | null>(null);
export const useHost = () => {
  const h = useContext(Ctx);
  if (!h) throw new Error("Host is missing");
  return h;
};

export function AppShell({ host, children }: { host: Host; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.style.setProperty("--grain", `url(${grainUrl()})`);
  }, []);
  return (
    <Ctx.Provider value={host}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </Ctx.Provider>
  );
}

export function Go({ route, onClick, ...rest }: { route: Route } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const host = useHost();
  return (
    <a
      {...rest}
      href={host.href(route)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault();
        host.go(route);
      }}
    />
  );
}

export function Wordmark({ onClick }: { onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void }) {
  return <Go route={{ to: "create" }} onClick={onClick} className="wordmark" aria-label="ephemera, home"><WordmarkArt /></Go>;
}

/** Ticket text is measured, so tickets wait for the fonts. */
export function useFonts() {
  const [ready, set] = useState(false);
  useEffect(() => {
    let on = true;
    loadFonts().then(() => on && set(true));
    return () => { on = false; };
  }, []);
  return ready;
}

/** Width of an element, tracked from whenever it is attached. */
export function useWidth<T extends HTMLElement>() {
  const [w, set] = useState(0);
  const ref = useCallback((el: T | null) => {
    if (!el) return;
    set(el.clientWidth);
    const ro = new ResizeObserver(([e]) => set(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}
export const layoutFor = (w: number, min = 560): Layout => (w < min ? "compact" : "wide");

export function useReduced() {
  const [r, set] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => set(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return r;
}

export function Status({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="status">
      <Wordmark />
      <div role="status">
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}
