"use client";

import { useChat, type UseChatHelpers } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { type BridgeUIMessage } from "@/lib/chat";
import { parseErrorPayload } from "@/lib/errors";
import { useUIStore } from "@/stores/ui";

type ChatHelpers = UseChatHelpers<BridgeUIMessage> & { busy: boolean };
const ChatContext = createContext<ChatHelpers | null>(null);

export function ChatProvider({ children, chatId, initialMessages }: {
  children: ReactNode;
  chatId?: string;
  initialMessages: BridgeUIMessage[];
}) {
  const store = useUIStore();
  const [transport] = useState(() => new DefaultChatTransport<BridgeUIMessage>({
    api: "/api/chat",
    prepareSendMessagesRequest: async ({ messages, trigger, messageId, body }) => {
      const s = store.getState();
      const id = s.activeChatId || await s.createChat(true);
      if (!s.activeChatId && location.pathname === "/") history.replaceState(null, "", `/chat/${id}`);

      return { body: {
        providerId: s.providerId,
        modelId: s.modelId,
        temperature: s.temperature,
        maxTokens: s.maxTokens,
        systemPrompt: s.systemPrompt,
        ...body,
        chatId: id,
        messages,
        trigger,
        messageId,
      } };
    },
    fetch: async (input, init) => {
      const response = await fetch(input, init);
      void store.getState().refreshChat(store.getState().activeChatId);
      return response;
    },
  }));

  const chat = useChat<BridgeUIMessage>({
    id: chatId,
    messages: initialMessages,
    transport,
    throttle: 50,
    onFinish: ({ message, isAbort }) => {
      void store.getState().refreshChat(store.getState().activeChatId);
      void store.getState().refreshCredits().catch(() => {});
      if (!isAbort || message.role !== "assistant") return;
      chat.setMessages((list) => list.map((m) => m.id === message.id ? {
        ...m,
        metadata: { ...m.metadata, aborted: true, latencyMs: Date.now() - (m.metadata?.createdAt ?? Date.now()) },
      } : m));
    },
    onError: (error) => {
      const e = parseErrorPayload(error.message);
      if (e.code === "unauthorized" && e.providerId) store.getState().markKeyRejected(e.providerId);
    },
  });
  const { status, stop } = chat;
  const busy = status === "submitted" || status === "streaming";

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
