import { Suspense } from "react";
import { ChatScreen } from "@/components/ChatScreen";

export default function Home() {
  return (
    <Suspense>
      <ChatScreen />
    </Suspense>
  );
}
