export type CreditFields = {
  initialTokens: number;
  startDate: string;
  expiresAt: string;
};

const DAY = 86_400_000;

export function dateAfterDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY).toISOString().split("T")[0];
}

/** Tanggal kuota dan batas pencatatan pesan memakai kalender UTC. */
export function calculateCreditStatus(credit: CreditFields, totalBilledTokens: number, now: Date) {
  const remainingTokens = credit.initialTokens - totalBilledTokens;
  const remainingPercent = credit.initialTokens > 0
    ? Math.max(0, 100 * remainingTokens / credit.initialTokens)
    : 0;
  const today = now.toISOString().split("T")[0];
  const daysLeft = Math.max(0, (Date.parse(credit.expiresAt) - Date.parse(today)) / DAY);
  const percentWarning = remainingPercent < 20;
  const expiryWarning = daysLeft < 7;
  return {
    remainingTokens, remainingPercent, daysLeft, percentWarning, expiryWarning,
    isWarning: percentWarning || expiryWarning,
  };
}

export type CreditSummary = CreditFields & ReturnType<typeof calculateCreditStatus> & {
  provider: string;
  totalBilledTokens: number;
  updatedAt: string;
};
