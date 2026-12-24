import type { Metadata, Viewport } from "next";
import "@/styles/index.css";
import { SiteHost } from "@/components/shell/site-host";
import { configured } from "@/lib/server/server";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
    title: "ephemera",
    description: "For moments that deserve to stay. A digital stationery studio: tickets with your voice on the stub.",
    openGraph: { images: ["/og.png"], siteName: "ephemera" },
    twitter: { card: "summary_large_image" },
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#E9E3D5" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><SiteHost mode={configured() ? "live" : "local"}>{children}</SiteHost></body></html>;
}
