import { useEffect, useMemo, useState } from "react";
import { Recipient } from "@/components/recipient/recipient";
import { Sent } from "@/components/sent/sent";
import { AppShell, type Host, type Route } from "@/components/shell/app";
import { Builder } from "@/components/studio/builder";
import { localStore } from "@/lib/storage/local-store";
import { packInvite } from "@/lib/storage/share-link";

/*
 * There is no server, so every page lives after the # of one address:
 *   #create         the panel on the front page (handled by Builder)
 *   #sent-ID        the creator's page for a ticket kept in this browser
 *   #edit-ID        the same ticket, back in the panel
 *   #invite-ID      that ticket as its recipient sees it, on this device
 *   #open-TICKET    a link for someone else: the whole ticket is written in the link itself
 */
const href = (r: Route) => (r.to === "create" ? "#" : `#${r.to}-${r.id}`);

function read(): Route {
  const h = location.hash.slice(1);
  const own = /^(edit|sent|invite)-([0-9A-Za-z]{22})$/.exec(h);
  if (own) return { to: own[1], id: own[2] } as Route;
  if (h.startsWith("open-")) return { to: "open", id: h.slice(5) };
  return { to: "create" };
}

const host: Host = {
  store: localStore,
  href,
  go: (r) => { location.hash = href(r); },
  share: (inv) => location.href.split("#")[0] + href({ to: "open", id: packInvite(inv) }),
  asset: (p) => `${import.meta.env.BASE_URL}site/${p}`,
  async save(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
  },
};

export function Site() {
  const [hash, setHash] = useState(location.hash);
  const r = useMemo(() => { void hash; return read(); }, [hash]);
  useEffect(() => {
    const f = () => setHash(location.hash);
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  const id = "id" in r ? r.id : "";
  useEffect(() => {
    scrollTo(0, 0);
    document.title = r.to === "open" ? "Something special is waiting for you." : "ephemera";
  }, [r.to, id]);
  return (
    <AppShell host={host}>
      {r.to === "create" ? <Builder key="new" /> : r.to === "edit" ? <Builder key={id} id={id} /> : r.to === "sent" ? <Sent key={id} id={id} /> : <Recipient key={id} id={id} shared={r.to === "open"} />}
    </AppShell>
  );
}
