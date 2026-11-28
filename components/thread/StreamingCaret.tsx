/** Caret berkedip di akhir teks saat model menulis (DESIGN.md §4 Streaming). */
export function StreamingCaret() {
  return (
    <span
      aria-hidden
      data-streaming-caret
      className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.15em] animate-caret rounded-pill bg-text"
    />
  );
}
