import { chatNotFound } from "@/lib/server/chat-fields";
import { getChat, listMessages } from "@/lib/server/chats";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return getChat(id) ? Response.json(listMessages(id)) : chatNotFound();
}
