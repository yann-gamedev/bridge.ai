import { connection } from "next/server";
import { getMonthlyUsage, usageMonthSchema } from "@/lib/server/usage";

export async function GET(request: Request) {
  await connection();
  const month = usageMonthSchema.optional().safeParse(new URL(request.url).searchParams.get("month") ?? undefined);
  const headers = { "Cache-Control": "no-store" };
  if (!month.success) {
    return Response.json({ error: "Bulan harus memakai format YYYY-MM." }, { status: 400, headers });
  }
  return Response.json(getMonthlyUsage(month.data), { headers });
}
