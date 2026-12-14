import { describe, expect, it } from 'vitest';
import { classifyViewportRegime } from '../hooks/useViewportRegime';
import {
  build12WeekHeatmap,
  buildMonthCalendarCells,
  computeDailyStudyTotals,
  computeStudyStreak,
} from '../components/calendar/calendarUtils';
import type { StudyLog } from '../types';

describe('Aspect-ratio regime classifier', () => {
  it('classifies ultrawide, desktop, square, and portrait viewports accurately', () => {
    expect(classifyViewportRegime(1680, 900)).toBe('ultrawide');
    expect(classifyViewportRegime(1280, 860)).toBe('desktop');
    expect(classifyViewportRegime(900, 900)).toBe('square');
    expect(classifyViewportRegime(390, 844)).toBe('portrait');
  });
});

describe('Calendar & Study log calculations', () => {
  const refDate = new Date('2026-12-14T10:00:00');
  const logs: StudyLog[] = [
    {
      id: 'l1',
      date: '2026-12-14',
      subjectId: 'sub-math',
      durationMinutes: 45,
      focusScore: 5,
      moodLabel: '集中',
      note: 'a',
      source: 'manual',
      createdAt: '2026-12-14T10:00:00Z',
      updatedAt: '2026-12-14T10:00:00Z',
      revision: 1,
    },
    {
      id: 'l2',
      date: '2026-12-14',
      subjectId: 'sub-eng',
      durationMinutes: 30,
      focusScore: 4,
      moodLabel: 'ひと息',
      note: 'b',
      source: 'manual',
      createdAt: '2026-12-14T11:00:00Z',
      updatedAt: '2026-12-14T11:00:00Z',
      revision: 1,
    },
    {
      id: 'l3',
      date: '2026-12-13',
      subjectId: 'sub-math',
      durationMinutes: 60,
      focusScore: 5,
      moodLabel: 'ひらめき',
      note: 'c',
      source: 'timer',
      createdAt: '2026-12-13T10:00:00Z',
      updatedAt: '2026-12-13T10:00:00Z',
      revision: 1,
    },
    {
      id: 'l-deleted',
      date: '2026-12-14',
      subjectId: 'sub-math',
      durationMinutes: 999,
      focusScore: 1,
      moodLabel: '削除',
      note: 'deleted',
      source: 'manual',
      createdAt: '2026-12-14T10:00:00Z',
      updatedAt: '2026-12-14T10:00:00Z',
      revision: 1,
      deletedAt: '2026-12-14T12:00:00Z',
    },
  ];

  it('ignores deleted logs in daily totals and computes accurate streaks', () => {
    const totals = computeDailyStudyTotals(logs);
    expect(totals.get('2026-12-14')).toBe(75);
    expect(totals.get('2026-12-13')).toBe(60);
    expect(computeStudyStreak(logs, refDate)).toBe(2);
  });

  it('builds 12x7 heatmap columns and 42 month cells', () => {
    const heatmap = build12WeekHeatmap(logs, refDate);
    expect(heatmap).toHaveLength(12);
    expect(heatmap[0]).toHaveLength(7);
    const cells = buildMonthCalendarCells(2026, 11);
    expect(cells).toHaveLength(42);
  });
});
