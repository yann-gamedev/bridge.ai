import { connection } from "next/server";
import { listCredits } from "@/lib/server/credits";

export async function GET() {
  await connection();
  return Response.json(listCredits(), { headers: { "Cache-Control": "no-store" } });
}
