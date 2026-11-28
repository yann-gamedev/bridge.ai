import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { getChat, getChatHistory, listMessages } from "@/lib/server/chats";
import { getProviderStatuses } from "@/lib/server/env";
import { listCredits } from "@/lib/server/credits";
import { getMonthlyUsage } from "@/lib/server/usage";

export async function ChatScreen({ params }: { params?: Promise<{ id: string }> }) {
  await connection();
  const id = (await params)?.id;
  const active = id ? getChat(id) : undefined;
  if (id && !active) notFound();

  return <AppShell
    key={id ?? "new"}
    active={active}
    {...getChatHistory()}
    initialMessages={id ? listMessages(id) : []}
    providers={await getProviderStatuses()}
    credits={listCredits()}
    monthlyUsage={getMonthlyUsage()}
  />;
}
