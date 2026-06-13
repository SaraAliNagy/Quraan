/**
 * Fills in all dates for a daily series so line charts render a continuous
 * line even when many days have no data.
 *
 * @param data   Sparse array from the API, e.g. [{ date: '2026-06-01', count: 6 }]
 * @param days   How many days back to cover (default 30)
 * @param keys   Extra numeric keys to default to 0 (e.g. ['avgScore'])
 */
export function fillDailyGaps<T extends Record<string, string | number | null>>(
  data: T[],
  days = 30,
  keys: (keyof T)[] = [],
): T[] {
  const byDate = new Map<string, T>();
  for (const row of data) {
    byDate.set(row.date as string, row);
  }

  const result: T[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const label = d.toISOString().slice(0, 10); // YYYY-MM-DD
    const display = label.slice(5); // MM-DD for axis

    if (byDate.has(label)) {
      // Replace stored date string with the display form
      result.push({ ...byDate.get(label)!, date: display } as T);
    } else {
      // Use null (not 0) for extra keys so Recharts doesn't draw a line at zero
      const gaps: Record<string, string | number | null> = { date: display, count: 0 };
      for (const k of keys) gaps[k as string] = null;
      result.push(gaps as T);
    }
  }
  return result;
}

/**
 * Fills in all ISO weeks for a weekly series (last N weeks).
 *
 * @param data   Sparse array from the API, e.g. [{ week: '2026-05-26', count: 3 }]
 * @param weeks  How many weeks back to cover (default 8)
 */
export function fillWeeklyGaps<T extends Record<string, string | number | null>>(
  data: T[],
  weeks = 8,
): T[] {
  // Index existing data by the Monday-of-week key
  const byWeek = new Map<string, T>();
  for (const row of data) {
    byWeek.set(row.week as string, row);
  }

  const result: T[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date();
    // Walk back i*7 days from today, then snap to the Monday of that week
    d.setUTCDate(d.getUTCDate() - i * 7);
    const day = d.getUTCDay(); // 0=Sun … 6=Sat
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() - ((day + 6) % 7));
    monday.setUTCHours(0, 0, 0, 0);
    const key = monday.toISOString().slice(0, 10); // YYYY-MM-DD
    const display = key.slice(5); // MM-DD

    if (byWeek.has(key)) {
      result.push({ ...byWeek.get(key)!, week: display } as T);
    } else {
      // Use null so Recharts skips the point — no flat zero line for empty weeks
      result.push({ week: display, count: null } as unknown as T);
    }
  }
  return result;
}
