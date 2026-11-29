const STORAGE_KEY = "scrapos.auth.v1";

export const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");

// The session (token, user, businesses, selected business) lives in sessionStorage: it is per tab and cleared on close.
export function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

export function saveSession(value) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

export function clearSession() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export async function api(path, options = {}) {
  const auth = readSession();
  const { idempotent, raw, ...rest } = options;
  const headers = new Headers(rest.headers || {});
  const isForm = rest.body instanceof FormData;
  headers.set("Accept", "application/json");
  if (rest.body && !isForm) headers.set("Content-Type", "application/json");
  if (auth?.token) headers.set("Authorization", `Bearer ${auth.token}`);
  if (auth?.business?.id) headers.set("X-Business-Id", auth.business.id);
  if (idempotent) headers.set("Idempotency-Key", crypto.randomUUID());

  let response;
  try {
    response = await fetch(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`, {
      ...rest,
      headers,
      body: rest.body && !isForm && typeof rest.body !== "string" ? JSON.stringify(rest.body) : rest.body,
    });
  } catch {
    throw new Error("ارتباط با سرور برقرار نشد. آدرس API و تنظیمات CORS را بررسی کنید.");
  }

  // Raw responses (CSV, PDF) are returned as a Blob; they need the same auth headers, so they go through here too.
  if (raw) {
    if (!response.ok) throw new Error(`خطای سرور (${response.status})`);
    return response.blob();
  }

  const payload = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new CustomEvent("scrapos:unauthorized"));
    const validation = payload?.errors ? Object.values(payload.errors).flat().join("، ") : "";
    throw new Error(validation || payload?.message || `خطای سرور (${response.status})`);
  }
  return payload;
}

export const unwrap = (payload) => (Array.isArray(payload) ? payload : (payload?.data ?? payload?.items ?? []));

export async function login(email, password, deviceName = "ScrapOS Web") {
  const result = await api("/auth/login", { method: "POST", body: { email, password, device_name: deviceName } });
  const value = { token: result.token, user: result.user, businesses: result.businesses || [], business: null };
  if (value.businesses.length === 1) value.business = value.businesses[0];
  saveSession(value);
  return value;
}

export async function loadMe() {
  const result = await api("/auth/me");
  const old = readSession() || {};
  const businesses = result.businesses || [];
  const business = businesses.find((b) => b.id === old.business?.id) || (businesses.length === 1 ? businesses[0] : null);
  saveSession({ ...old, user: result.user, businesses, business });
}
