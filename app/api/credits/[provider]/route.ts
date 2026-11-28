import { z } from "zod";
import { dateAfterDays } from "@/lib/credits";
import { saveCredit } from "@/lib/server/credits";
import { hasProvider } from "@/lib/server/env";

const creditSchema = z.object({
  initialTokens: z.int().nonnegative(),
  startDate: z.iso.date(),
  expiresAt: z.union([z.iso.date(), z.literal("")]).optional(),
}).refine(({ startDate, expiresAt }) =>
  expiresAt ? expiresAt >= startDate : startDate <= "9999-12-03",
);

export async function PUT(request: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!hasProvider(provider)) {
    return Response.json({ message: "Provider tidak ditemukan." }, { status: 404 });
  }

  const parsed = creditSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ message: "Masukkan kuota yang valid dan tanggal kedaluwarsa pada atau setelah tanggal mulai." }, { status: 422 });
  }

  const { initialTokens, startDate, expiresAt } = parsed.data;
  return Response.json(saveCredit(provider, {
    initialTokens, startDate, expiresAt: expiresAt || dateAfterDays(startDate, 28),
  }));
}
