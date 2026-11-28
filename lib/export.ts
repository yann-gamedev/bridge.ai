import { messageText, type BridgeUIMessage } from "@/lib/chat";
import { formatTokens } from "@/lib/format";

type ExportChat = { title: string; createdAt?: string };

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

function formatDate(value: string | undefined): string | null {
  const date = new Date(value ?? NaN);
  return Number.isNaN(date.getTime()) ? null : `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

/** Ubah satu chat menjadi dokumen Markdown. Lampiran hanya ditulis namanya. */
export function exportChatToMarkdown(chat: ExportChat, messages: readonly BridgeUIMessage[]): string {
  const blocks = [`# ${oneLine(chat.title) || "Chat"}`];
  const created = formatDate(chat.createdAt);
  if (created) blocks.push(`Dibuat: ${created}`);

  for (const message of messages) {
    if (message.role === "system") continue;
    const md = message.metadata;
    blocks.push(`## ${message.role === "user" ? "Anda" : md?.modelId ?? "Asisten"}`);

    const files = message.parts.flatMap((part) => part.type === "file" ? [part.filename ?? part.mediaType] : []);
    if (files.length) blocks.push(files.map((name) => `- Lampiran: ${oneLine(name)}`).join("\n"));

    const text = messageText(message).trim();
    if (text) blocks.push(text);
    if (md?.error) blocks.push("_Balasan gagal diselesaikan._");
    else if (md?.aborted) blocks.push("_Dihentikan._");
    if (md?.inputTokens != null && md.outputTokens != null) {
      blocks.push(`_${formatTokens(md.inputTokens + md.outputTokens)}_`);
    }
  }
  return `${blocks.join("\n\n")}\n`;
}

/** Nama file aman untuk Windows, macOS, dan Linux. */
export function exportFilename(title: string): string {
  const name = oneLine(title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")).slice(0, 80).replace(/[. ]+$/, "");
  const reserved = /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name);
  return `${!name || reserved ? "chat" : name}.md`;
}

export function downloadMarkdown(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
