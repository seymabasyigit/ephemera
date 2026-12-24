import type { Metadata } from "next";
import { Recipient } from "@/components/recipient/recipient";

// The link preview keeps the surprise: it never names the plan.
export const metadata: Metadata = {
  title: "Something special is waiting for you.",
  description: "Tap to open your invitation.",
  openGraph: { title: "Something special is waiting for you.", description: "Tap to open your invitation.", images: ["/og.png"] },
};
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Recipient id={(await params).id} />; }
