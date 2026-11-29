import { reactive } from "vue";

const TOAST_DURATION_MS = 3200;
export const toasts = reactive([]);
let nextId = 0;

export function toast(message) {
  const item = { id: ++nextId, message };
  toasts.push(item);
  setTimeout(() => {
    const index = toasts.indexOf(item);
    if (index >= 0) toasts.splice(index, 1);
  }, TOAST_DURATION_MS);
}
