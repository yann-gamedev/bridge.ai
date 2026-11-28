import { createChat, listChats } from "@/lib/server/chats";
import { invalidChat, readChatFields } from "@/lib/server/chat-fields";

export function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json(listChats(query));
}

export async function POST(request: Request) {
  const fields = await readChatFields(request);
  if (!fields) return invalidChat();
  const chat = createChat(fields);
  return Response.json(chat, { status: 201, headers: { Location: `/api/chats/${chat.id}` } });
}
