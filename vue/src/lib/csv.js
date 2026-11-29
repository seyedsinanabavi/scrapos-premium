// Exports rows as a UTF-8 CSV with BOM, so Excel shows Persian text correctly.
export function exportCsv(columns, rows, fileName = "scrapos-export.csv") {
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [columns, ...rows].map((row) => row.map(cell).join(","));
  const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
