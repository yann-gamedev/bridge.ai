import { z } from "zod";
import { LIMITS } from "@/lib/chat-request";
import { chatNotFound } from "@/lib/server/chat-fields";
import { editUserMessage, getChat, listMessages } from "@/lib/server/chats";

type Context = { params: Promise<{ id: string }> };

const editSchema = z.object({
  messageId: z.string().min(1).max(200),
  text: z.string().max(LIMITS.messageText).transform((text) => text.trim()),
});

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  return getChat(id) ? Response.json(listMessages(id)) : chatNotFound();
}

/** Edit pesan user: ganti teksnya dan hapus semua pesan setelahnya. */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!getChat(id)) return chatNotFound();

  const parsed = editSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data pesan tidak valid." }, { status: 422 });

  const message = editUserMessage(id, parsed.data.messageId, parsed.data.text);
  if (!message) return Response.json({ error: "Pesan pengguna tidak ditemukan." }, { status: 404 });
  if (message === "empty") return Response.json({ error: "Pesan tidak boleh kosong." }, { status: 422 });
  return Response.json(message);
}
