"use client";

import { useBridgeChat } from "@/components/thread/ChatProvider";
import { formatCompact } from "@/lib/format";
import { sumUsage } from "@/lib/usage";

export function ChatUsage() {
  const { messages } = useBridgeChat();
  const { input, output, billed } = sumUsage(messages);
  return (
    <p className="font-mono mr-2 text-meta whitespace-nowrap text-secondary max-sm:hidden">
      <span className="sr-only">Pemakaian chat ini: </span>
      {formatCompact(input + output)} tok · {formatCompact(billed)} kuota
    </p>
  );
}
