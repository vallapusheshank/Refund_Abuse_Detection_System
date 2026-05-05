import { endOfDay, startOfDay } from "./dateUtils";

export function filterByDateAndRisk(rows, { startDate, endDate, risk }) {
  const sd = startDate ? startOfDay(startDate) : null;
  const ed = endDate ? endOfDay(endDate) : null;

  return rows.filter((r) => {
    const d = new Date(r.timestamp_utc);
    if (sd && d < sd) return false;
    if (ed && d > ed) return false;

    if (risk && risk !== "all") {
      const rl = (r.risk_level || "").toLowerCase();
      if (rl !== risk) return false;
    }
    return true;
  });
}

export function sortRows(rows, { sortBy, sortDir }) {
  const dir = sortDir === "asc" ? 1 : -1;

  const getDate = (r) => new Date(r.timestamp_utc).getTime();
  const getProb = (r) => Number(r.fraud_probability ?? 0);
  const getValue = (r) => Number(r.order_value ?? 0);

  return [...rows].sort((a, b) => {
    if (sortBy === "date") return (getDate(a) - getDate(b)) * dir;
    if (sortBy === "risk") return (getProb(a) - getProb(b)) * dir;
    if (sortBy === "value") return (getValue(a) - getValue(b)) * dir;
    return 0;
  });
}

export function toCSV(rows) {
  if (!rows?.length) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v) => {
    const s = String(v ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) return `"${s.replaceAll('"', '""')}"`;
    return s;
  };

  const lines = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ];
  return lines.join("\n");
}