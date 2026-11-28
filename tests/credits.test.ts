import { describe, expect, it } from "vitest";
import { calculateCreditStatus, dateAfterDays } from "@/lib/credits";

describe("kuota", () => {
  const credit = { initialTokens: 100, startDate: "2026-11-01", expiresAt: "2026-12-06" };

  it("menjaga batas 20 persen dan 7 hari", () => {
    expect(calculateCreditStatus(credit, 80, new Date("2026-11-29T23:59:59Z"))).toEqual({
      remainingTokens: 20, remainingPercent: 20, daysLeft: 7,
      percentWarning: false, expiryWarning: false, isWarning: false,
    });
    expect(calculateCreditStatus(credit, 81, new Date("2026-11-29T00:00:00Z")))
      .toMatchObject({ percentWarning: true, expiryWarning: false, isWarning: true });
    expect(calculateCreditStatus(credit, 0, new Date("2026-11-30T00:00:00Z")))
      .toMatchObject({ daysLeft: 6, percentWarning: false, expiryWarning: true, isWarning: true });
  });

  it("menangani kuota terlampaui, kuota nol, dan tanggal lewat", () => {
    const now = new Date("2026-12-07T00:00:00Z");
    expect(calculateCreditStatus(credit, 110, now))
      .toMatchObject({ remainingTokens: -10, remainingPercent: 0, daysLeft: 0 });
    expect(calculateCreditStatus({ ...credit, initialTokens: 0 }, 0, now).remainingPercent).toBe(0);
  });

  it("menambah 28 hari kalender melintasi tahun kabisat", () => {
    expect(dateAfterDays("2028-02-05", 28)).toBe("2028-03-04");
  });
});
