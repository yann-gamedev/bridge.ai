import "server-only";

import { and, desc, eq, gt, sql } from "drizzle-orm";
import { defaultModel, defaultProvider } from "@/config/models";
import { messageText, withText, type BridgeUIMessage } from "@/lib/chat";
import { chats, messages } from "@/lib/db/schema";
import { chatTitle, NEW_CHAT_TITLE } from "@/lib/title";
import { getDb } from "./db";

export type Chat = typeof chats.$inferSelect;
export type ChatPatch = Partial<Omit<Chat, "id" | "createdAt" | "updatedAt">>;

export function listChats(query = "") {
  return getDb().select().from(chats)
    .where(query.trim() ? sql`instr(lower(${chats.title}), lower(${query.trim()})) > 0` : undefined)
    .orderBy(desc(chats.pinned), desc(chats.updatedAt), chats.id).all();
}

export function getChatHistory() {
  return { chats: listChats(), now: Date.now() };
}

export function getChat(id: string) {
  return getDb().select().from(chats).where(eq(chats.id, id)).get();
}

export function createChat(fields: ChatPatch) {
  const now = new Date().toISOString();
  return getDb().insert(chats).values({
    id: crypto.randomUUID(),
    title: NEW_CHAT_TITLE,
    providerId: defaultProvider.id,
    modelId: defaultModel.id,
    ...fields,
    createdAt: now,
    updatedAt: now,
  }).returning().get();
}

export function updateChat(id: string, fields: ChatPatch) {
  if (!Object.keys(fields).length) return getChat(id);
  return getDb().update(chats).set({ ...fields, updatedAt: new Date().toISOString() })
    .where(eq(chats.id, id)).returning().get();
}

export function deleteChat(id: string) {
  return getDb().delete(chats).where(eq(chats.id, id)).run().changes > 0;
}

export function listMessages(chatId: string): BridgeUIMessage[] {
  return getDb().select().from(messages).where(eq(messages.chatId, chatId))
    .orderBy(sql`rowid`).all().map((row) => ({
      id: row.id,
      role: row.role,
      parts: row.parts,
      metadata: {
        providerId: row.provider ?? undefined,
        modelId: row.model ?? undefined,
        inputTokens: row.inputTokens ?? undefined,
        outputTokens: row.outputTokens ?? undefined,
        billedTokens: row.billedTokens ?? undefined,
        latencyMs: row.latencyMs ?? undefined,
        aborted: row.aborted,
        error: row.error ?? undefined,
        createdAt: Date.parse(row.createdAt),
      },
    }));
}

export function saveUserMessage(chatId: string, message: BridgeUIMessage) {
  const db = getDb();
  return db.transaction((tx) => {
    const now = new Date().toISOString();
    if (!tx.select({ id: chats.id }).from(chats).where(eq(chats.id, chatId)).get()) return false;
    const hadUser = tx.select({ id: messages.id }).from(messages)
      .where(and(eq(messages.chatId, chatId), eq(messages.role, "user"))).get();
    const content = messageText(message);
    tx.insert(messages).values({
      chatId, id: message.id, role: "user", content, parts: message.parts, createdAt: now,
    }).onConflictDoNothing().run();
    if (!hadUser) {
      tx.update(chats).set({ title: chatTitle(content) })
        .where(and(eq(chats.id, chatId), eq(chats.title, NEW_CHAT_TITLE))).run();
    }
    tx.update(chats).set({ updatedAt: now }).where(eq(chats.id, chatId)).run();
    return true;
  });
}

/**
 * Ganti teks pesan user dan hapus semua pesan setelahnya, dalam satu transaksi.
 * null = pesan user itu tidak ada di chat ini; "empty" = isi jadi kosong.
 */
export function editUserMessage(chatId: string, messageId: string, text: string) {
  return getDb().transaction((tx) => {
    const target = and(eq(messages.chatId, chatId), eq(messages.id, messageId));
    const row = tx.select({ rowid: sql<number>`rowid`, role: messages.role, parts: messages.parts })
      .from(messages).where(target).get();
    if (row?.role !== "user") return null;
    const parts = withText(row.parts, text);
    if (!parts.length) return "empty" as const;

    tx.update(messages).set({ content: text, parts }).where(target).run();
    tx.delete(messages).where(and(eq(messages.chatId, chatId), gt(sql`rowid`, row.rowid))).run();
    tx.update(chats).set({ updatedAt: new Date().toISOString() }).where(eq(chats.id, chatId)).run();
    return { id: messageId, role: "user" as const, parts };
  });
}

export function saveAssistantMessage(chatId: string, message: BridgeUIMessage) {
  const db = getDb();
  db.transaction((tx) => {
    if (!tx.select({ id: chats.id }).from(chats).where(eq(chats.id, chatId)).get()) return;
    const metadata = message.metadata;
    const now = new Date().toISOString();
    const fields = {
      content: messageText(message),
      parts: message.parts,
      provider: metadata?.providerId ?? null,
      model: metadata?.modelId ?? null,
      inputTokens: metadata?.inputTokens ?? null,
      outputTokens: metadata?.outputTokens ?? null,
      billedTokens: metadata?.billedTokens ?? null,
      latencyMs: metadata?.latencyMs ?? null,
      aborted: metadata?.aborted ?? false,
      error: metadata?.error ?? null,
      createdAt: now,
    };
    tx.insert(messages).values({ chatId, id: message.id, role: "assistant", ...fields })
      .onConflictDoUpdate({
        target: [messages.chatId, messages.id],
        set: fields,
        setWhere: eq(messages.role, "assistant"),
      }).run();
    tx.update(chats).set({ updatedAt: now }).where(eq(chats.id, chatId)).run();
  });
}
