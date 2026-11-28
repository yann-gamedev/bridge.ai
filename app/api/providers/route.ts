import { connection } from "next/server";
import { getProviderStatuses } from "@/lib/server/env";

export async function GET() {
  await connection();
  return Response.json(await getProviderStatuses(), { headers: { "Cache-Control": "no-store" } });
}
