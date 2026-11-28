import { index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { BridgeUIMessage } from "@/lib/chat";

export const chats = sqliteTable("chats", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
  providerId: text("provider_id").notNull(),
  modelId: text("model_id").notNull(),
  systemPrompt: text("system_prompt").notNull().default(""),
  temperature: real("temperature").notNull().default(0.7),
  maxTokens: integer("max_tokens").notNull().default(2048),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [index("chats_history").on(table.pinned, table.updatedAt)]);

export const messages = sqliteTable("messages", {
  id: text("id").notNull(),
  chatId: text("chat_id").notNull().references(() => chats.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["user", "assistant", "system"] }).notNull(),
  content: text("content").notNull(),
  parts: text("parts_json", { mode: "json" }).$type<BridgeUIMessage["parts"]>().notNull(),
  provider: text("provider"),
  model: text("model"),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  billedTokens: integer("billed_tokens"),
  latencyMs: integer("latency_ms"),
  aborted: integer("aborted", { mode: "boolean" }).notNull().default(false),
  error: text("error"),
  createdAt: text("created_at").notNull(),
}, (table) => [primaryKey({ columns: [table.chatId, table.id] })]);

export const credits = sqliteTable("credits", {
  provider: text("provider").primaryKey(),
  initialTokens: integer("initial_tokens").notNull(),
  startDate: text("start_date").notNull(),
  expiresAt: text("expires_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
