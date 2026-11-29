export const fmt = (v) => (Number.isFinite(Number(v)) ? Number(v).toLocaleString("fa-IR") : "—");

export const isoDay = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Current calendar month, from the 1st until today.
export function monthPeriod() {
  const now = new Date();
  return { from: isoDay(new Date(now.getFullYear(), now.getMonth(), 1)), to: isoDay(now) };
}
