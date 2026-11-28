import "server-only";

import { and, gte, lt, sum } from "drizzle-orm";
import { z } from "zod";
import { messages } from "@/lib/db/schema";
import type { MonthlyUsage } from "@/lib/usage";
import { getDb } from "./db";

export const usageMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

/** Gunakan kalender UTC, sama seperti tanggal kuota. */
export function getMonthlyUsage(month = new Date().toISOString().slice(0, 7)): MonthlyUsage {
  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const totals = getDb().select({
    inputTokens: sum(messages.inputTokens),
    outputTokens: sum(messages.outputTokens),
    billedTokens: sum(messages.billedTokens),
  }).from(messages).where(and(
    gte(messages.createdAt, start.toISOString()),
    end.getUTCFullYear() <= 9999 ? lt(messages.createdAt, end.toISOString()) : undefined,
  )).get();
  return {
    month,
    inputTokens: Number(totals?.inputTokens ?? 0),
    outputTokens: Number(totals?.outputTokens ?? 0),
    billedTokens: Number(totals?.billedTokens ?? 0),
  };
}
