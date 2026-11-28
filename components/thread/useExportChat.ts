"use client";

import { downloadMarkdown, exportChatToMarkdown, exportFilename } from "@/lib/export";
import { useActiveChat } from "@/stores/ui";
import { useBridgeChat } from "./ChatProvider";

/** Unduh chat aktif sebagai file Markdown. */
export function useExportChat() {
  const chat = useActiveChat() ?? { title: "Chat" };
  const { messages } = useBridgeChat();
  return () => downloadMarkdown(exportFilename(chat.title), exportChatToMarkdown(chat, messages));
}
