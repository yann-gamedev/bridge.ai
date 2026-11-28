import { chatNotFound, invalidChat, readChatFields } from "@/lib/server/chat-fields";
import { deleteChat, getChat, updateChat } from "@/lib/server/chats";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const chat = getChat((await params).id);
  return chat ? Response.json(chat) : chatNotFound();
}

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const previous = getChat(id);
  if (!previous) return chatNotFound();
  const fields = await readChatFields(request, previous);
  if (!fields) return invalidChat();
  const chat = updateChat(id, fields);
  return chat ? Response.json(chat) : chatNotFound();
}

export async function DELETE(_request: Request, { params }: Context) {
  return deleteChat((await params).id) ? new Response(null, { status: 204 }) : chatNotFound();
}
