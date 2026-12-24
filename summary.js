"use strict";

// Text of the full checkup report, kept pure so `node --test` can check it.
// Texto do relatório do checkup completo, puro para o `node --test` conferir.
function formatSummary(names, results, info, labels) {
  const rows = names.map((name, i) => `${name}: ${labels[results[i] ?? "skipped"]}`);
  return [...info.map(([label, value]) => `${label}: ${value}`), ...rows].join("\n");
}

if (typeof module !== "undefined") module.exports = { formatSummary };
