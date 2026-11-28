import "server-only";

import { and, eq, gte, sum } from "drizzle-orm";
import { calculateCreditStatus, type CreditFields, type CreditSummary } from "@/lib/credits";
import { credits, messages } from "@/lib/db/schema";
import { getDb } from "./db";

function summarize(credit: typeof credits.$inferSelect, now: Date): CreditSummary {
  const usage = getDb().select({ billed: sum(messages.billedTokens) }).from(messages)
    .where(and(eq(messages.provider, credit.provider), gte(messages.createdAt, `${credit.startDate}T00:00:00.000Z`)))
    .get();
  const totalBilledTokens = Number(usage?.billed ?? 0);
  return { ...credit, totalBilledTokens, ...calculateCreditStatus(credit, totalBilledTokens, now) };
}

export function listCredits(now = new Date()) {
  return getDb().select().from(credits).orderBy(credits.provider).all().map((credit) => summarize(credit, now));
}

export function saveCredit(provider: string, fields: CreditFields) {
  const now = new Date();
  const values = { ...fields, updatedAt: now.toISOString() };
  const row = getDb().insert(credits).values({ provider, ...values })
    .onConflictDoUpdate({ target: credits.provider, set: values }).returning().get();
  return summarize(row, now);
}
