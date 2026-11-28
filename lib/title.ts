export const NEW_CHAT_TITLE = "Chat baru";

export function chatTitle(text: string): string {
  const words = text.trim().split(/\s+/);
  return words.slice(0, 6).join(" ").slice(0, 160).trimEnd() || NEW_CHAT_TITLE;
}
