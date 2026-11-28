import { create } from "zustand";
import { chats, messagesByChat, type Chat, type Message } from "@/lib/dummy";

type UIState = {
  /** Inspector sebagai kolom ketiga (≥ 1280 px). */
  inspectorOpen: boolean;
  /** Inspector sebagai drawer kanan (< 1280 px). */
  inspectorDrawerOpen: boolean;
  /** Sidebar sebagai drawer kiri (< 1024 px). */
  sidebarDrawerOpen: boolean;
  activeChatId: string;
  providerId: string;
  modelId: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
  /** Isi composer (chip contoh bisa mengisinya). */
  draft: string;
  chats: Chat[];
  messages: Record<string, Message[]>;

  /** `wide` = viewport ≥ 1280 px: toggle kolom; selain itu toggle drawer. */
  toggleInspector: (wide: boolean) => void;
  openInspector: (wide: boolean) => void;
  setInspectorDrawerOpen: (open: boolean) => void;
  setSidebarDrawerOpen: (open: boolean) => void;
  selectChat: (id: string) => void;
  selectModel: (providerId: string, modelId: string) => void;
  setTemperature: (v: number) => void;
  setMaxTokens: (v: number) => void;
  setSystemPrompt: (v: string) => void;
  setDraft: (v: string) => void;
  renameChat: (id: string, title: string) => void;
  togglePin: (id: string) => void;
  deleteChat: (id: string) => void;
  newChat: () => void;
  addUserMessage: (content: string) => void;
};

let seq = 0;

export const useUI = create<UIState>()((set, get) => ({
  inspectorOpen: true,
  inspectorDrawerOpen: false,
  sidebarDrawerOpen: false,
  activeChatId: chats[0].id,
  providerId: chats[0].providerId,
  modelId: chats[0].modelId,
  temperature: 0.7,
  maxTokens: 2048,
  systemPrompt: "",
  draft: "",
  chats,
  messages: messagesByChat,

  toggleInspector: (wide) =>
    set((s) =>
      wide ? { inspectorOpen: !s.inspectorOpen } : { inspectorDrawerOpen: !s.inspectorDrawerOpen },
    ),
  openInspector: (wide) => set(wide ? { inspectorOpen: true } : { inspectorDrawerOpen: true }),
  setInspectorDrawerOpen: (inspectorDrawerOpen) => set({ inspectorDrawerOpen }),
  setSidebarDrawerOpen: (sidebarDrawerOpen) => set({ sidebarDrawerOpen }),
  selectChat: (id) => {
    const chat = get().chats.find((c) => c.id === id);
    if (!chat) return;
    set({
      activeChatId: id,
      providerId: chat.providerId,
      modelId: chat.modelId,
      sidebarDrawerOpen: false,
    });
  },
  selectModel: (providerId, modelId) =>
    set((s) => ({
      providerId,
      modelId,
      chats: s.chats.map((c) => (c.id === s.activeChatId ? { ...c, providerId, modelId } : c)),
    })),
  setTemperature: (temperature) => set({ temperature }),
  setMaxTokens: (maxTokens) => set({ maxTokens }),
  setSystemPrompt: (systemPrompt) => set({ systemPrompt }),
  setDraft: (draft) => set({ draft }),
  renameChat: (id, title) =>
    set((s) => ({ chats: s.chats.map((c) => (c.id === id ? { ...c, title } : c)) })),
  togglePin: (id) =>
    set((s) => ({ chats: s.chats.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)) })),
  deleteChat: (id) =>
    set((s) => {
      const rest = s.chats.filter((c) => c.id !== id);
      return {
        chats: rest,
        activeChatId: s.activeChatId === id ? (rest[0]?.id ?? "") : s.activeChatId,
      };
    }),
  newChat: () =>
    set((s) => {
      const chat: Chat = {
        id: `new-${++seq}`,
        title: "Chat baru",
        providerId: s.providerId,
        modelId: s.modelId,
        updatedAt: new Date().toISOString(),
      };
      return { chats: [chat, ...s.chats], activeChatId: chat.id, sidebarDrawerOpen: false };
    }),
  addUserMessage: (content) =>
    set((s) => {
      const list = s.messages[s.activeChatId] ?? [];
      const msg: Message = { id: `u-${++seq}`, role: "user", content };
      return { messages: { ...s.messages, [s.activeChatId]: [...list, msg] } };
    }),
}));

export function useActiveChat() {
  return useUI((s) => s.chats.find((c) => c.id === s.activeChatId));
}
