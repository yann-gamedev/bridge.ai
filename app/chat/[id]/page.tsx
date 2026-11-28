import { Suspense } from "react";
import { ChatScreen } from "@/components/ChatScreen";

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense><ChatScreen params={params} /></Suspense>;
}
