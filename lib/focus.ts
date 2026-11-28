/**
 * Fokus ke composer di layar yang sama dengan `from`. Next menyimpan rute lama
 * tersembunyi di DOM, jadi `document.getElementById` bisa menemukan yang salah.
 */
export function focusComposer(from: Element | null) {
  from?.closest("main")?.querySelector<HTMLTextAreaElement>("#composer-input")?.focus();
}
