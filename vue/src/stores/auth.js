import { reactive, computed } from "vue";
import { readSession, saveSession, clearSession, login as apiLogin, loadMe, api } from "../lib/api.js";

export const auth = reactive({ session: readSession(), checking: true, error: "" });

export const business = computed(() => auth.session?.business || null);
export const businesses = computed(() => auth.session?.businesses || []);
export const userName = computed(() => auth.session?.user?.name || auth.session?.user?.email || "");

// On page load: confirm the stored token still works and refresh the business list.
export async function restoreSession() {
  if (!auth.session?.token) {
    auth.checking = false;
    return;
  }
  try {
    await loadMe();
    auth.session = readSession();
  } catch (err) {
    clearSession();
    auth.session = null;
    auth.error = err.message;
  } finally {
    auth.checking = false;
  }
}

export async function signIn(email, password) {
  auth.error = "";
  const value = await apiLogin(email, password);
  auth.session = value;
  if (!value.business && value.businesses.length === 0) {
    clearSession();
    auth.session = null;
    throw new Error("این حساب به هیچ مجموعه‌ای متصل نیست.");
  }
}

export function chooseBusiness(item) {
  saveSession({ ...auth.session, business: item });
  auth.session = readSession();
}

export async function signOut() {
  try {
    await api("/auth/logout", { method: "POST" });
  } catch {
    /* the local session is cleared either way */
  }
  clearSession();
  auth.session = null;
}

export function handleUnauthorized() {
  clearSession();
  auth.session = null;
  auth.error = "نشست شما منقضی شده است؛ دوباره وارد شوید.";
}
