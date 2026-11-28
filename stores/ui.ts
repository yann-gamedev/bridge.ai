import { createContext, useContext } from "react";
import { createStore, useStore } from "zustand";
import { defaultModel, defaultProvider, type PublicProvider } from "@/config/models";
import type { ProviderStatus } from "@/lib/chat";
import type { CreditSummary } from "@/lib/credits";
import type { MonthlyUsage } from "@/lib/usage";
import type { Chat, ChatPatch } from "@/lib/server/chats";

export type UIInitial = {
  active?: Chat;
  chats: Chat[];
  providers: ProviderStatus[];
  credits: CreditSummary[];
  now: number;
  monthlyUsage: MonthlyUsage;
};

async function chatApi<T>(path = "", method = "GET", fields?: ChatPatch): Promise<T> {
  const body = fields ? JSON.stringify(fields) : undefined;
  const response = await fetch(`/api/chats${path}`, {
    method,
    headers: fields ? { "Content-Type": "application/json" } : undefined,
    body,
    cache: "no-store",
    keepalive: method === "PATCH" && body !== undefined && new Blob([body]).size < 64 * 1024,
  });
  if (!response.ok) throw new Error("Perubahan chat gagal disimpan.");
  return response.status === 204 ? undefined as T : response.json();
}

export function createUI({ active, chats, providers, credits, now, monthlyUsage }: UIInitial) {
  const catalog = providers;
  const fallback = catalog.find((p) => p.id === defaultProvider.id)?.models[0] ?? defaultModel;
  return createStore<UIState>((set, get) => {
    const reportError = () => set({ chatError: "Perubahan chat gagal disimpan. Coba lagi." });
    const updateList = (chat: Chat) => set((s: UIState) => ({
      chats: [chat, ...s.chats.filter((c) => c.id !== chat.id)].sort((a, b) =>
        Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt),
      ),
      now: Date.now(),
    }));

    let pending = Promise.resolve();
    let creditRevision = 0;
    let usageRevision = 0;
    let promptTimer: ReturnType<typeof setTimeout> | undefined;

    function flushSettings() {
      if (promptTimer !== undefined) {
        clearTimeout(promptTimer);
        promptTimer = undefined;
        const { activeChatId, systemPrompt } = get();
        if (activeChatId) return patch(activeChatId, { systemPrompt });
      }
      return pending;
    }
    function patch(id: string, fields: ChatPatch) {
      pending = pending.then(async () => {
        updateList(await chatApi<Chat>(`/${id}`, "PATCH", fields));
        set({ chatError: "" });
      }).catch(reportError);
      return pending;
    }

    return {
      activeChatId: active?.id ?? "",
      providerId: active?.providerId ?? defaultProvider.id,
      modelId: active?.modelId ?? fallback.id,
      temperature: active?.temperature ?? 0.7,
      maxTokens: active?.maxTokens ?? 2048,
      systemPrompt: active?.systemPrompt ?? "",
      inspectorOpen: true,
      inspectorDrawerOpen: false,
      sidebarDrawerOpen: false,
      draft: "",
      editingMessageId: null,
      creatingChat: false,
      chatError: "",
      chats,
      catalog,
      now,
      monthlyUsage,
      keys: Object.fromEntries(providers.map((key) => [key.id, key])),
      credits: Object.fromEntries(credits.map((credit) => [credit.provider, credit])),
      refreshProviders: async () => {
        const response = await fetch("/api/providers", { cache: "no-store" });
        if (!response.ok) throw new Error("Daftar provider gagal dimuat.");
        const providers: ProviderStatus[] = await response.json();
        set({ catalog: providers, keys: Object.fromEntries(providers.map((key) => [key.id, key])) });
      },
      testProvider: async (providerId) => {
        const response = await fetch(`/api/providers/${encodeURIComponent(providerId)}/test`, { method: "POST" });
        if (!response.ok) throw new Error("Tes koneksi gagal.");
        const { status, last4, message }: Pick<ProviderStatus, "status" | "last4"> & { message: string } = await response.json();
        set((s) => ({ keys: {
          ...s.keys, [providerId]: { ...s.keys[providerId], status, last4 },
        } }));
        void get().refreshProviders().catch(() => {});
        return message;
      },
      refreshCredits: async () => {
        const revision = ++creditRevision;
        const response = await fetch("/api/credits", { cache: "no-store" });
        if (!response.ok) throw new Error("Kuota gagal dimuat.");
        const credits: CreditSummary[] = await response.json();
        if (revision === creditRevision) {
          set({ credits: Object.fromEntries(credits.map((credit) => [credit.provider, credit])) });
        }
      },
      refreshUsage: async () => {
        const revision = ++usageRevision;
        const response = await fetch("/api/usage", { cache: "no-store" });
        if (!response.ok) throw new Error("Pemakaian bulanan gagal dimuat.");
        const monthlyUsage: MonthlyUsage = await response.json();
        if (revision === usageRevision) set({ monthlyUsage });
      },
      updateCredit: (credit) => {
        creditRevision++;
        set((s) => ({ credits: { ...s.credits, [credit.provider]: credit } }));
      },
      toggleInspector: (wide: boolean) => set((s: UIState) =>
        wide ? { inspectorOpen: !s.inspectorOpen } : { inspectorDrawerOpen: !s.inspectorDrawerOpen },
      ),
      openInspector: (wide: boolean) => set(wide ? { inspectorOpen: true } : { inspectorDrawerOpen: true }),
      setInspectorDrawerOpen: (inspectorDrawerOpen: boolean) => set({ inspectorDrawerOpen }),
      setSidebarDrawerOpen: (sidebarDrawerOpen: boolean) => set({ sidebarDrawerOpen }),
      selectModel: (providerId: string, modelId: string) => {
        const id = get().activeChatId;
        if (!id) {
          set({ providerId, modelId });
          return;
        }
        set({ providerId, modelId });
        return patch(id, { providerId, modelId });
      },
      setTemperature: (temperature: number) => set({ temperature }),
      setMaxTokens: (maxTokens: number) => set({ maxTokens }),
      setSystemPrompt: (systemPrompt: string) => {
        set({ systemPrompt });
        clearTimeout(promptTimer);
        if (get().activeChatId) promptTimer = setTimeout(flushSettings, 350);
      },
      flushSettings,
      setDraft: (draft: string) => set({ draft }),
      setEditingMessageId: (editingMessageId: string | null) => set({ editingMessageId }),
      newChat: async () => {
        if (get().creatingChat) return null;
        set({ creatingChat: true, chatError: "" });
        try {
          return await get().createChat();
        } catch {
          set({ chatError: "Chat baru gagal dibuat." });
          return null;
        } finally {
          set({ creatingChat: false });
        }
      },
      saveSettings: (fields: ChatSettings) => {
        const id = get().activeChatId;
        if (id) return patch(id, fields);
      },
      renameChat: (id: string, title: string) => patch(id, { title }),
      togglePin: (id: string, pinned: boolean) => patch(id, { pinned }),
      deleteChat: async (id: string) => {
        try {
          await flushSettings();
          await chatApi(`/${id}`, "DELETE");
          set((s: UIState) => ({ chats: s.chats.filter((c) => c.id !== id), chatError: "" }));
          void get().refreshUsage().catch(() => {});
          void get().refreshCredits().catch(() => {});
          return true;
        } catch {
          reportError();
          return false;
        }
      },
      createChat: async (activate = false) => {
        const { providerId, modelId, temperature, maxTokens, systemPrompt } = get();
        const { activeChatId } = get();
        await flushSettings();
        const settings = activeChatId ? {} : { temperature, maxTokens, systemPrompt };
        const chat = await chatApi<Chat>("", "POST", { providerId, modelId, ...settings });
        updateList(chat);
        if (activate) set({ activeChatId: chat.id });
        return chat.id;
      },
      refreshChat: async (id: string) => {
        if (!id) return;
        try {
          updateList(await chatApi<Chat>(`/${id}`));
        } catch {
          // Chat sudah bisa dihapus dari tab lain.
        }
      },
      markKeyRejected: (providerId: string) => set((s: UIState) => {
        const key = s.keys[providerId];
        return key ? { keys: { ...s.keys, [providerId]: { ...key, status: "rejected" } } } : {};
      }),
    };
  });
}

type ChatSettings = Pick<ChatPatch, "temperature" | "maxTokens" | "systemPrompt">;

type UIState = {
  activeChatId: string;
  providerId: string;
  modelId: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
  inspectorOpen: boolean;
  inspectorDrawerOpen: boolean;
  sidebarDrawerOpen: boolean;
  draft: string;
  /** Pesan user yang sedang diedit di thread. */
  editingMessageId: string | null;
  creatingChat: boolean;
  chatError: string;
  chats: Chat[];
  catalog: PublicProvider[];
  now: number;
  monthlyUsage: MonthlyUsage;
  keys: Record<string, ProviderStatus>;
  credits: Record<string, CreditSummary>;
  refreshProviders: () => Promise<void>;
  testProvider: (providerId: string) => Promise<string>;
  refreshCredits: () => Promise<void>;
  refreshUsage: () => Promise<void>;
  updateCredit: (credit: CreditSummary) => void;
  toggleInspector: (wide: boolean) => void;
  openInspector: (wide: boolean) => void;
  setInspectorDrawerOpen: (open: boolean) => void;
  setSidebarDrawerOpen: (open: boolean) => void;
  selectModel: (providerId: string, modelId: string) => void;
  setTemperature: (temperature: number) => void;
  setMaxTokens: (maxTokens: number) => void;
  setSystemPrompt: (systemPrompt: string) => void;
  flushSettings: () => Promise<void>;
  setDraft: (draft: string) => void;
  setEditingMessageId: (id: string | null) => void;
  /** ID chat baru, atau null bila gagal atau sedang dibuat. */
  newChat: () => Promise<string | null>;
  saveSettings: (fields: ChatSettings) => void;
  renameChat: (id: string, title: string) => void;
  togglePin: (id: string, pinned: boolean) => void;
  deleteChat: (id: string) => Promise<boolean>;
  createChat: (activate?: boolean) => Promise<string>;
  refreshChat: (id: string) => Promise<void>;
  markKeyRejected: (providerId: string) => void;
};
export const UIContext = createContext<ReturnType<typeof createUI> | null>(null);

export function useUIStore() {
  const store = useContext(UIContext);
  if (!store) throw new Error("UIContext tidak tersedia.");
  return store;
}

export function useUI<T>(selector: (state: UIState) => T) {
  return useStore(useUIStore(), selector);
}

export function useActiveChat() {
  return useUI((s) => s.chats.find((c) => c.id === s.activeChatId));
}
