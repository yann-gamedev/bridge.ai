import { testProvider } from "@/lib/server/env";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await testProvider(id);
  if (!result) return Response.json({ message: "Provider tidak ditemukan." }, { status: 404 });
  return Response.json(result);
}
