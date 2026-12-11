export type ToastTone = 'info' | 'warn';
export interface Toast {
  id: number;
  text: string;
  tone: ToastTone;
}

export const toasts = $state({ items: [] as Toast[] });

let nextId = 1;

/** How long a toast stays (DR3-31): four seconds, plus time to read a longer line. */
export function toastMs(text: string): number {
  return 4000 + Math.max(0, text.length - 40) * 60;
}

export function toast(text: string, tone: ToastTone = 'info'): void {
  const id = nextId++;
  toasts.items.push({ id, text, tone });
  setTimeout(() => {
    toasts.items = toasts.items.filter((t) => t.id !== id);
  }, toastMs(text));
}
