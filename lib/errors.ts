/**
 * Error chat: format bersama server ↔ klien, mengikuti bentuk error TokenFlow
 * `{"error": {"code", "message"}}`. Fungsi di sini murni (tanpa I/O) dan tidak
 * pernah menyertakan API key atau pesan mentah provider.
 */

export type ChatErrorCode =
  | "missing_key"
  | "unauthorized"
  | "bad_request"
  | "payload_too_large"
  | "invalid_request"
  | "unsupported_attachment"
  | "rate_limited"
  | "bad_gateway"
  | "unavailable"
  | "timeout"
  | "server_error"
  | "network"
  | "unknown";

export type ChatErrorPayload = {
  error: {
    code: ChatErrorCode;
    /** Status HTTP dari provider (atau dari route ini). */
    status?: number;
    message: string;
    /** Detik, dari header `Retry-After` (429). */
    retryAfter?: number;
    providerId?: string;
  };
};

export type ChatErrorInfo = {
  code: ChatErrorCode;
  status?: number;
  retryAfter?: number;
  title: string;
  message: string;
  /** Hanya error sementara yang aman dicoba ulang otomatis. 502 tidak pernah. */
  autoRetry: boolean;
};

export function codeFromStatus(status: number | undefined): ChatErrorCode {
  if (status == null) return "unknown";
  if (status === 401 || status === 403) return "unauthorized";
  if (status === 400) return "bad_request";
  if (status === 408 || status === 504) return "timeout";
  if (status === 413) return "payload_too_large";
  if (status === 422) return "invalid_request";
  if (status === 429) return "rate_limited";
  if (status === 502) return "bad_gateway";
  if (status === 503) return "unavailable";
  if (status >= 500) return "server_error";
  return "unknown";
}

/** Teks bahasa Indonesia untuk tiap kode error. */
export function describeError(
  code: ChatErrorCode,
  opts: { providerName?: string; status?: number; retryAfter?: number; envName?: string } = {},
): ChatErrorInfo {
  const p = opts.providerName ?? "Provider";
  const s = opts.status ? ` (${opts.status})` : "";
  const env = `CUSTOM_${opts.envName ?? "<NAMA>"}_API_KEY`;
  const base = { code, status: opts.status, retryAfter: opts.retryAfter };

  switch (code) {
    case "missing_key":
      return {
        ...base,
        title: `Belum ada API key ${p}`,
        message: `Isi ${env} di .env.local, lalu jalankan ulang server.`,
        autoRetry: false,
      };
    case "unauthorized":
      return {
        ...base,
        title: `Key ${p} ditolak${s}`,
        message: `Periksa ${env} di .env.local. Key mungkin salah, kedaluwarsa, atau kuotanya habis.`,
        autoRetry: false,
      };
    case "payload_too_large":
      return {
        ...base,
        title: `Permintaan terlalu besar${s}`,
        message: "Percakapan atau lampiran melebihi batas provider. Mulai chat baru atau kecilkan lampiran.",
        autoRetry: false,
      };
    case "unsupported_attachment":
      return {
        ...base,
        title: "Lampiran tidak didukung",
        message: "Pilih model yang menerima gambar/PDF, atau kirim ulang tanpa lampiran. Format yang didukung: gambar dan PDF.",
        autoRetry: false,
      };
    case "bad_request":
    case "invalid_request":
      return {
        ...base,
        title: `Permintaan ditolak ${p}${s}`,
        message: "Parameter atau isi pesan tidak valid. Periksa model, max tokens, dan isi pesan.",
        autoRetry: false,
      };
    case "rate_limited":
      return {
        ...base,
        title: `Terlalu banyak permintaan${s}`,
        message: opts.retryAfter
          ? `${p} membatasi permintaan. Coba lagi dalam ${opts.retryAfter} detik.`
          : `${p} membatasi permintaan. Tunggu sebentar lalu coba lagi.`,
        autoRetry: true,
      };
    case "bad_gateway":
      return {
        ...base,
        title: `${p} gagal menghubungi model${s}`,
        message: "Tidak dicoba ulang otomatis agar kuota tidak terpotong dua kali. Tekan Coba lagi bila perlu.",
        autoRetry: false,
      };
    case "unavailable":
      return {
        ...base,
        title: `${p} sedang tidak tersedia${s}`,
        message: "Server provider sibuk atau dalam perawatan. Coba lagi beberapa saat lagi.",
        autoRetry: true,
      };
    case "timeout":
      return {
        ...base,
        title: "Waktu habis",
        message: `${p} tidak merespons tepat waktu. Coba lagi, atau kurangi panjang percakapan.`,
        autoRetry: true,
      };
    case "server_error":
      return {
        ...base,
        title: `Galat di server ${p}${s}`,
        message: "Provider mengalami masalah. Coba lagi beberapa saat lagi.",
        autoRetry: true,
      };
    case "network":
      return {
        ...base,
        title: "Tidak bisa terhubung",
        message: "Server lokal Bridge tidak merespons atau koneksi internet terputus.",
        autoRetry: false,
      };
    default:
      return {
        ...base,
        title: `Terjadi kesalahan${s}`,
        message: "Balasan gagal dibuat. Coba lagi.",
        autoRetry: false,
      };
  }
}

function asRecord(v: unknown): Record<string, unknown> | undefined {
  return typeof v === "object" && v !== null ? (v as Record<string, unknown>) : undefined;
}

function parseRetryAfter(headers: unknown): number | undefined {
  const h = asRecord(headers);
  const raw = h?.["retry-after"] ?? h?.["Retry-After"];
  const n = typeof raw === "string" ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/**
 * Klasifikasikan error dari AI SDK / fetch (duck-typing `APICallError`,
 * `RetryError`, `TimeoutError`) jadi kode + status. Tidak membaca pesan
 * mentah provider sehingga key tidak mungkin ikut terkirim.
 */
export function classifyError(err: unknown): {
  code: ChatErrorCode;
  status?: number;
  retryAfter?: number;
} {
  const e = asRecord(err);
  if (!e) return { code: "unknown" };

  // RetryError membungkus error terakhir.
  if (e.lastError) return classifyError(e.lastError);

  const name = typeof e.name === "string" ? e.name : "";
  if (name === "TimeoutError") return { code: "timeout" };

  const status = typeof e.statusCode === "number" ? e.statusCode : undefined;
  if (status != null) {
    return { code: codeFromStatus(status), status, retryAfter: parseRetryAfter(e.responseHeaders) };
  }

  if (e.cause) {
    const inner = classifyError(e.cause);
    if (inner.code !== "unknown") return inner;
  }
  if (name === "AI_LoadAPIKeyError" || name === "LoadAPIKeyError") return { code: "missing_key" };
  return { code: "unknown" };
}

export function errorPayload(
  code: ChatErrorCode,
  message: string,
  extra: { status?: number; retryAfter?: number; providerId?: string } = {},
): ChatErrorPayload {
  return { error: { code, message, ...extra } };
}

const CODES = new Set<ChatErrorCode>([
  "missing_key",
  "unauthorized",
  "bad_request",
  "payload_too_large",
  "invalid_request",
  "unsupported_attachment",
  "rate_limited",
  "bad_gateway",
  "unavailable",
  "timeout",
  "server_error",
  "network",
  "unknown",
]);

/**
 * Baca error yang diterima klien: `error.message` dari `useChat` berisi body
 * respons non-2xx atau `errorText` dari stream (keduanya JSON `ChatErrorPayload`).
 */
export function parseErrorPayload(text: string | undefined): ChatErrorPayload["error"] {
  if (text) {
    try {
      const parsed = asRecord(asRecord(JSON.parse(text))?.error);
      if (parsed && typeof parsed.code === "string" && CODES.has(parsed.code as ChatErrorCode)) {
        return {
          code: parsed.code as ChatErrorCode,
          message: typeof parsed.message === "string" ? parsed.message : "",
          status: typeof parsed.status === "number" ? parsed.status : undefined,
          retryAfter: typeof parsed.retryAfter === "number" ? parsed.retryAfter : undefined,
          providerId: typeof parsed.providerId === "string" ? parsed.providerId : undefined,
        };
      }
    } catch {
      // bukan JSON
    }
    if (/failed to fetch|networkerror|load failed/i.test(text)) {
      return { code: "network", message: text };
    }
  }
  return { code: "unknown", message: text ?? "" };
}
