const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Formats YYYY-MM-DD cleanly without timezone drift. */
export function formatDate(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  return `${MONTH_SHORT[month - 1]} ${day}, ${year}`;
}

/** Formats ISO timestamp deterministically so SSR and CSR match. */
export function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const month = MONTH_SHORT[d.getMonth()];
  const day = d.getDate();
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${month} ${day}, ${hours}:${minutes}`;
}

/** Returns calendar day delta from reference date string (today = 2026-12-19 baseline or runtime). */
export function isTargetPastDue(targetDate: string, nowIso = "2026-12-19"): boolean {
  const target = targetDate.slice(0, 10);
  const today = nowIso.slice(0, 10);
  return target < today;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function createEntryId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getNextJobId(existingIds: string[]): string {
  let maxNum = 100;
  for (const id of existingIds) {
    const match = id.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `JOB-2026-${maxNum + 1}`;
}
