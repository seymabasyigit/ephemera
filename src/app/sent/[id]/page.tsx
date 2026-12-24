import { Sent } from "@/components/sent/sent";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Sent id={(await params).id} />; }
