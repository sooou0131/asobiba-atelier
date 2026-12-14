import type { StudyLog } from '../../types';
import { formatDateISO, offsetDateISO } from '../../data/seedData';

export function computeDailyStudyTotals(logs: StudyLog[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const log of logs) {
    if (log.deletedAt) continue;
    map.set(log.date, (map.get(log.date) ?? 0) + log.durationMinutes);
  }
  return map;
}

export function computeStudyStreak(logs: StudyLog[], referenceDate: Date = new Date()): number {
  const totals = computeDailyStudyTotals(logs);
  const todayStr = formatDateISO(referenceDate);
  let streak = 0;
  let cursor = new Date(referenceDate);

  // If today has 0 yet, check starting from yesterday so active morning streak isn't zeroed before logging
  if ((totals.get(todayStr) ?? 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const iso = formatDateISO(cursor);
    if ((totals.get(iso) ?? 0) > 0) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function build12WeekHeatmap(
  logs: StudyLog[],
  referenceDate: Date = new Date()
): Array<Array<{ date: string; minutes: number }>> {
  const totals = computeDailyStudyTotals(logs);
  const totalDays = 12 * 7;
  const startOffset = -(totalDays - 1);
  const columns: Array<Array<{ date: string; minutes: number }>> = [];

  for (let w = 0; w < 12; w++) {
    const col: Array<{ date: string; minutes: number }> = [];
    for (let d = 0; d < 7; d++) {
      const delta = startOffset + w * 7 + d;
      const dateStr = offsetDateISO(referenceDate, delta);
      col.push({ date: dateStr, minutes: totals.get(dateStr) ?? 0 });
    }
    columns.push(col);
  }
  return columns;
}

export function buildMonthCalendarCells(year: number, monthIndex0: number): Array<{
  date: string;
  dayNum: number;
  inMonth: boolean;
}> {
  const firstDay = new Date(year, monthIndex0, 1);
  const startDow = firstDay.getDay(); // 0 = Sun
  const cells: Array<{ date: string; dayNum: number; inMonth: boolean }> = [];
  const startDate = new Date(year, monthIndex0, 1 - startDow);

  for (let i = 0; i < 42; i++) {
    const cur = new Date(startDate);
    cur.setDate(startDate.getDate() + i);
    cells.push({
      date: formatDateISO(cur),
      dayNum: cur.getDate(),
      inMonth: cur.getMonth() === monthIndex0,
    });
  }
  return cells;
}
