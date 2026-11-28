"use client";

import { useChat, type UseChatHelpers } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { messageText, type BridgeUIMessage, type ChatRequestOptions } from "@/lib/chat";
import { parseErrorPayload } from "@/lib/errors";
import { useUI } from "@/stores/ui";

/**
 * Body tambahan dibaca saat pesan dikirim, jadi ganti model / parameter di
 * tengah chat langsung berlaku untuk pesan berikutnya.
 */
const transport = new DefaultChatTransport<BridgeUIMessage>({
  api: "/api/chat",
  body: (): ChatRequestOptions => {
    const s = useUI.getState();
    return {
      providerId: s.providerId,
      modelId: s.modelId,
      temperature: s.temperature,
      maxTokens: s.maxTokens,
      systemPrompt: s.systemPrompt,
    };
  },
});

type ChatHelpers = UseChatHelpers<BridgeUIMessage> & {
  /** `submitted` atau `streaming`. */
  busy: boolean;
};

const ChatContext = createContext<ChatHelpers | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const chatId = useUI((s) => s.activeChatId);

  const chat = useChat<BridgeUIMessage>({
    id: chatId,
    // Hanya dibaca saat instance Chat dibuat (saat `id` berganti).
    messages: useUI.getState().messages[chatId] ?? [],
    transport,
    throttle: 50,
    onFinish: ({ message, isAbort }) => {
      // Stop dari klien memutus koneksi, jadi metadata `abort` server tidak sampai.
      if (!isAbort || message.role !== "assistant") return;
      const latencyMs = message.metadata?.createdAt ? Date.now() - message.metadata.createdAt : undefined;
      setMessagesRef.current?.((list) =>
        list.map((m) => (m.id === message.id ? { ...m, metadata: { ...m.metadata, aborted: true, latencyMs } } : m)),
      );
    },
    onError: (error) => {
      const e = parseErrorPayload(error.message);
      if (e.code === "unauthorized" && e.providerId) useUI.getState().markKeyRejected(e.providerId);
      // Error sebelum token pertama menyisakan pesan asisten kosong: buang agar
      // tidak tampil dan tidak ikut terkirim sebagai riwayat.
      setMessagesRef.current?.((list) => {
        const last = list.at(-1);
        return last?.role === "assistant" && !messageText(last).trim() ? list.slice(0, -1) : list;
      });
    },
  });
  const setMessagesRef = useRef(chat.setMessages);
  useEffect(() => {
    setMessagesRef.current = chat.setMessages;
  }, [chat.setMessages]);

  const { id, messages, status, stop } = chat;
  const busy = status === "submitted" || status === "streaming";

  // Simpan pesan ke store agar tetap ada saat pindah chat (SQLite menyusul di M3).
  useEffect(() => {
    if (useUI.getState().messages[id] !== messages) useUI.getState().setChatMessages(id, messages);
  }, [id, messages]);

  // Esc menghentikan streaming (DESIGN.md §7).
  useEffect(() => {
    if (!busy) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !e.defaultPrevented) stop();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, stop]);

  return <ChatContext.Provider value={{ ...chat, busy }}>{children}</ChatContext.Provider>;
}

export function useBridgeChat(): ChatHelpers {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useBridgeChat harus dipakai di dalam <ChatProvider>.");
  return ctx;
}
