"use client";
import { useRouter } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import { localStore } from "@/lib/storage/local-store";
import { remoteStore } from "@/lib/storage/remote-store";
import type { Mode } from "@/lib/storage/store";
import { AppShell, type Host, type Route } from "@/components/shell/app";

export function href(r: Route) {
  if (r.to === "create") return "/";
  // The private token travels after the #, so it is never sent to the server or logged.
  if (r.to === "invite") return `/t/${r.id}`;
  return `/${r.to}/${r.id}${r.token ? `#${r.token}` : ""}`;
}

export function SiteHost({ mode, children }: { mode: Mode; children: ReactNode }) {
  const router = useRouter();
  const host = useMemo<Host>(() => ({
    mode,
    store: mode === "live" ? remoteStore : localStore,
    href,
    go: (r) => router.push(href(r)),
    link: (r) => new URL(href(r), location.origin).href,
    asset: (p) => `/${p}`,
    async save(blob, name) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
    },
  }), [mode, router]);
  return <AppShell host={host}>{children}</AppShell>;
}
