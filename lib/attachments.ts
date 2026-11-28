import type { FileUIPart, UIMessage } from "ai";

/** Batas body TokenFlow (413 bila lebih): 2 MiB, docs/PLAN.md. */
export const MAX_BODY_BYTES = 2 * 1024 * 1024;
export const ATTACHMENT_ACCEPT = "image/*,application/pdf";

const MIB = 1024 * 1024;
const TENTH_MIB = MIB / 10;

type FileInfo = { name: string; type: string; size: number };

/** MIME file; sebagian sistem mengosongkan `type` untuk PDF. */
export function attachmentType(file: Pick<FileInfo, "name" | "type">): string {
  return file.type || (/\.pdf$/i.test(file.name) ? "application/pdf" : "");
}

export function isSupportedType(mediaType: string): boolean {
  return /^image\/[\w.+-]+$/.test(mediaType) || mediaType === "application/pdf";
}

/** Part file yang boleh diteruskan ke provider: gambar/PDF sebagai data URL, bukan URL jarak jauh. */
export function isSupportedFilePart(part: unknown): boolean {
  if (typeof part !== "object" || part === null) return false;
  const { mediaType, url } = part as Partial<FileUIPart>;
  return typeof mediaType === "string" && isSupportedType(mediaType) &&
    typeof url === "string" && url.startsWith(`data:${mediaType};base64,`);
}

const utf8 = new TextEncoder();

/** Perkiraan ukuran body ke provider: hanya bagian yang memang dikirim (tanpa metadata Bridge). */
export function requestBytes(messages: readonly Pick<UIMessage, "role" | "parts">[], systemPrompt = ""): number {
  const sent = messages.map(({ role, parts }) => ({ role, parts }));
  return utf8.encode(JSON.stringify({ systemPrompt, messages: sent })).length;
}

/** Ukuran file setelah jadi base64. */
export function base64Bytes(size: number): number {
  return Math.ceil(size / 3) * 4;
}

export function formatMiB(bytes: number): string {
  return `${(bytes / MIB).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MiB`;
}

/** Pesan error Indonesia bila total body melewati batas, selain itu null. */
export function bodySizeError(bytes: number): string | null {
  if (bytes <= MAX_BODY_BYTES) return null;
  // Dibulatkan ke atas supaya kelebihan kecil tidak tertulis "2,0 MiB, melebihi batas 2 MiB".
  const shown = formatMiB(Math.ceil(bytes / TENTH_MIB) * TENTH_MIB);
  return `Total percakapan dan lampiran ${shown}, melebihi batas 2 MiB. Hapus lampiran atau mulai chat baru.`;
}

/** Periksa file yang baru dipilih sebelum dibaca. `usedBytes` = isi body yang sudah ada. */
export function checkFiles<T extends FileInfo>(
  files: readonly T[],
  usedBytes: number,
): { accepted: T[]; error: string | null } {
  const accepted: T[] = [];
  const errors: string[] = [];
  let used = usedBytes;
  for (const file of files) {
    const bytes = base64Bytes(file.size);
    if (!isSupportedType(attachmentType(file))) {
      errors.push(`${file.name} tidak didukung. Lampirkan gambar atau PDF.`);
    } else if (file.size === 0) {
      errors.push(`${file.name} kosong.`);
    } else if (used + bytes > MAX_BODY_BYTES) {
      errors.push(
        `${file.name} (${formatMiB(file.size)}) tidak bisa dilampirkan: total percakapan dan lampiran melebihi batas 2 MiB.`,
      );
    } else {
      used += bytes;
      accepted.push(file);
    }
  }
  return { accepted, error: errors.join(" ") || null };
}

/** Baca file di browser menjadi part pesan AI SDK (data URL). */
export function readAttachment(file: File): Promise<FileUIPart> {
  const mediaType = attachmentType(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`${file.name} gagal dibaca.`));
    reader.onload = () => {
      const base64 = String(reader.result).split(",", 2)[1] ?? "";
      resolve({ type: "file", mediaType, filename: file.name, url: `data:${mediaType};base64,${base64}` });
    };
    reader.readAsDataURL(file);
  });
}

/** Untuk model tanpa vision: ganti lampiran lama dengan keterangan teks. */
export function withoutFiles<T extends Pick<UIMessage, "parts">>(messages: readonly T[]): T[] {
  return messages.map((message) => ({
    ...message,
    parts: message.parts.map((part) => part.type === "file"
      ? { type: "text" as const, text: `[Lampiran: ${part.filename ?? part.mediaType}]` }
      : part),
  }));
}
