import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Flame,
  Plus,
  Trash2,
} from 'lucide-react';
import type { CalendarEvent } from '../../types';
import { useApp } from '../../store/AppContext';
import { formatDateISO } from '../../data/seedData';
import { exportCalendarToICS } from '../../storage/localDb';
import { SubjectIcon } from '../common/AppIcons';
import {
  build12WeekHeatmap,
  buildMonthCalendarCells,
  computeDailyStudyTotals,
  computeStudyStreak,
} from './calendarUtils';
import { EventEntrySheet } from './EventEntrySheet';
import { StudyTimerCard } from './StudyTimerCard';

const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'];

export const CalendarWorkspace: React.FC = () => {
  const {
    events,
    studyLogs,
    subjects,
    addStudyLog,
    deleteStudyLog,
    toggleEventComplete,
    deleteEvent,
    moveEventDate,
    pushToast,
  } = useApp();

  const todayISO = formatDateISO(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'analytics'>('month');
  const [cursorMonth, setCursorMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<'study' | 'event'>('study');
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [dragEventId, setDragEventId] = useState<string | null>(null);

  const activeEvents = useMemo(() => events.filter((e) => !e.deletedAt), [events]);
  const activeLogs = useMemo(() => studyLogs.filter((l) => !l.deletedAt), [studyLogs]);
  const dailyTotals = useMemo(() => computeDailyStudyTotals(activeLogs), [activeLogs]);
  const streakDays = useMemo(() => computeStudyStreak(activeLogs), [activeLogs]);
  const heatmapCols = useMemo(() => build12WeekHeatmap(activeLogs), [activeLogs]);

  const monthCells = useMemo(
    () => buildMonthCalendarCells(cursorMonth.getFullYear(), cursorMonth.getMonth()),
    [cursorMonth]
  );

  const selectedDayLogs = useMemo(
    () => activeLogs.filter((l) => l.date === selectedDate),
    [activeLogs, selectedDate]
  );
  const selectedDayEvents = useMemo(
    () => activeEvents.filter((e) => e.date === selectedDate),
    [activeEvents, selectedDate]
  );

  const weekDates = useMemo(() => {
    const sel = new Date(selectedDate + 'T00:00:00');
    const dow = sel.getDay();
    const start = new Date(sel);
    start.setDate(sel.getDate() - dow);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return formatDateISO(d);
    });
  }, [selectedDate]);

  const subjectBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of activeLogs) {
      map.set(log.subjectId, (map.get(log.subjectId) ?? 0) + log.durationMinutes);
    }
    const maxVal = Math.max(1, ...Array.from(map.values()));
    return subjects.map((s) => ({
      ...s,
      totalMinutes: map.get(s.id) ?? 0,
      percentOfMax: Math.round(((map.get(s.id) ?? 0) / maxVal) * 100),
    }));
  }, [activeLogs, subjects]);

  const totalMinutesAll = useMemo(
    () => activeLogs.reduce((acc, l) => acc + l.durationMinutes, 0),
    [activeLogs]
  );

  const handleExportICS = () => {
    const ics = exportCalendarToICS(activeEvents, activeLogs, subjects);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sooous-vlog-calendar-${todayISO}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('カレンダー(.ics)を書き出しました', 'success');
  };

  return (
    <section aria-label="勉強記録カレンダーと日々の予定">
      <div className="section-header-row">
        <div className="section-title-group">
          <h1 className="section-title">勉強ログ & デイリーカレンダー</h1>
          <p className="section-subtitle">
            日付タップやドラッグで直感操作。右スワイプで予定完了、タイマーともそのまま連動します
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span className="pill-badge accent">
            <Flame size={13} /> {streakDays}日連続
          </span>
          <span className="pill-badge teal">
            累計 {Math.floor(totalMinutesAll / 60)}時間{totalMinutesAll % 60}分
          </span>
          <button type="button" className="btn-secondary" onClick={handleExportICS}>
            <Download size={14} /> .ics書出
          </button>
          <button
            id="calendar-add-entry-btn"
            type="button"
            className="btn-primary"
            onClick={() => {
              setEditingEvent(null);
              setSheetMode('study');
              setSheetOpen(true);
            }}
          >
            <Plus size={15} /> 記録・予定
          </button>
        </div>
      </div>

      {/* Mode Switch & Month Nav */}
      <div
        className="surface-card"
        style={{
          padding: 12,
          marginBottom: 'var(--space-gap)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div className="segmented-control">
          {(
            [
              { id: 'month', label: '月カレンダー' },
              { id: 'week', label: '週タイムライン' },
              { id: 'analytics', label: '勉強データ' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              id={`calendar-view-${tab.id}`}
              type="button"
              className={`segmented-item ${viewMode === tab.id ? 'active' : ''}`}
              onClick={() => setViewMode(tab.id)}
            >
              {viewMode === tab.id && <span className="segmented-pill-bg" />}
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() =>
              setCursorMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
            }
            aria-label="前の月"
          >
            <ChevronLeft size={16} />
          </button>
          <strong style={{ minWidth: 112, textAlign: 'center' }}>
            {cursorMonth.getFullYear()}年 {cursorMonth.getMonth() + 1}月
          </strong>
          <button
            type="button"
            className="btn-icon"
            onClick={() =>
              setCursorMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
            }
            aria-label="次の月"
          >
            <ChevronRight size={16} />
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            onClick={() => {
              const now = new Date();
              setCursorMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              setSelectedDate(todayISO);
            }}
          >
            今日
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="split-grid-2">
        <div className="surface-card" style={{ padding: 'var(--space-card)' }}>
          {viewMode === 'month' && (
            <>
              <div className="calendar-month-grid" style={{ marginBottom: 6 }}>
                {WEEKDAYS_JA.map((w, idx) => (
                  <div
                    key={w}
                    className="calendar-weekday-head"
                    style={{ color: idx === 0 ? '#dc2626' : idx === 6 ? '#2563eb' : undefined }}
                  >
                    {w}
                  </div>
                ))}
              </div>
              <div className="calendar-month-grid">
                {monthCells.map((cell) => {
                  const studyMins = dailyTotals.get(cell.date) ?? 0;
                  const dayEvents = activeEvents.filter((e) => e.date === cell.date);
                  const isSelected = cell.date === selectedDate;
                  const isToday = cell.date === todayISO;
                  return (
                    <div
                      key={cell.date}
                      className={`calendar-day-cell ${isSelected ? 'selected' : ''} ${
                        isToday ? 'today' : ''
                      } ${!cell.inMonth ? 'muted' : ''}`}
                      onClick={() => setSelectedDate(cell.date)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragEventId) {
                          moveEventDate(dragEventId, cell.date);
                          setDragEventId(null);
                        }
                      }}
                    >
                      <div className="day-num-row">
                        <span className="day-num-badge">{cell.dayNum}</span>
                        {studyMins > 0 && <span className="day-study-pill">{studyMins}m</span>}
                      </div>

                      <div className="day-event-dot-row">
                        {dayEvents.slice(0, 2).map((evt) => (
                          <div
                            key={evt.id}
                            draggable
                            onDragStart={() => setDragEventId(evt.id)}
                            className="day-event-mini"
                            style={{
                              background: evt.color,
                              opacity: evt.completed ? 0.55 : 1,
                              textDecoration: evt.completed ? 'line-through' : 'none',
                            }}
                            title={`${evt.startTime} ${evt.title}（ドラッグで日付移動）`}
                          >
                            {evt.title}
                          </div>
                        ))}
                        {dayEvents.length > 2 && (
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                            +{dayEvents.length - 2}件
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {viewMode === 'week' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                <strong>週間プランナー ({weekDates[0]} - {weekDates[6]})</strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  日付カードをクリックして詳細を編集
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                {weekDates.map((d, idx) => {
                  const dayEvents = activeEvents.filter((e) => e.date === d);
                  const mins = dailyTotals.get(d) ?? 0;
                  return (
                    <div
                      key={d}
                      className="surface-subtle"
                      style={{
                        padding: 12,
                        borderColor: d === selectedDate ? 'var(--accent)' : undefined,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                      onClick={() => setSelectedDate(d)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>
                          {d.slice(5)} ({WEEKDAYS_JA[idx]})
                        </strong>
                        {mins > 0 && <span className="pill-badge teal">{mins}分</span>}
                      </div>
                      {dayEvents.length === 0 ? (
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>予定なし</span>
                      ) : (
                        dayEvents.map((e) => (
                          <div
                            key={e.id}
                            style={{
                              padding: '6px 8px',
                              borderRadius: 10,
                              background: e.color + '22',
                              borderLeft: `3px solid ${e.color}`,
                              fontSize: '0.78rem',
                            }}
                          >
                            <div style={{ fontWeight: 700 }}>{e.startTime} - {e.endTime}</div>
                            <div>{e.title}</div>
                          </div>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'analytics' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <BarChart3 size={16} style={{ color: 'var(--accent)' }} />
                    12週間 勉強ヒートマップ
                  </strong>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>色が濃いほど長時間</span>
                </div>
                <div className="heatmap-grid">
                  {heatmapCols.map((col, cIdx) => (
                    <div key={cIdx} className="heatmap-col">
                      {col.map((cell) => {
                        const alpha =
                          cell.minutes === 0
                            ? 0
                            : Math.min(0.95, 0.25 + (cell.minutes / 90) * 0.7);
                        return (
                          <button
                            key={cell.date}
                            type="button"
                            className="heatmap-cell"
                            title={`${cell.date}: ${cell.minutes}分`}
                            onClick={() => setSelectedDate(cell.date)}
                            style={{
                              background:
                                alpha > 0
                                  ? `hsla(var(--accent-h), var(--accent-s), var(--accent-l), ${alpha.toFixed(2)})`
                                  : undefined,
                            }}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <strong>科目別・週間ゴール達成度</strong>
                {subjectBreakdown.map((sub) => (
                  <div key={sub.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <SubjectIcon iconKey={sub.iconKey} size={14} color={sub.color} />
                        <strong>{sub.name}</strong>
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        累計 {sub.totalMinutes}分 / 週目標 {sub.weeklyGoalMinutes}分
                      </span>
                    </div>
                    <div style={{ height: 10, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.max(4, sub.percentOfMax)}%`,
                          background: sub.color,
                          borderRadius: 999,
                          transition: 'width 0.5s var(--ease-spring)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Study Timer + Day Detail Inspector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-gap)' }}>
          <StudyTimerCard />

          <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <CalendarIcon size={16} style={{ color: 'var(--accent)' }} />
                <strong>{selectedDate} の記録と予定</strong>
              </div>
              <span className="pill-badge teal">
                この日 {dailyTotals.get(selectedDate) ?? 0}分
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {subjects.slice(0, 3).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                  onClick={() =>
                    addStudyLog({
                      date: selectedDate,
                      subjectId: sub.id,
                      durationMinutes: 30,
                      focusScore: 4,
                      moodLabel: 'クイック',
                      note: 'クイック30分記録',
                      source: 'quick-chip',
                    })
                  }
                >
                  <SubjectIcon iconKey={sub.iconKey} size={12} color={sub.color} />
                  +30分 {sub.name.split('・')[0]}
                </button>
              ))}
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '5px 11px', fontSize: '0.76rem' }}
                onClick={() => {
                  setEditingEvent(null);
                  setSheetMode('event');
                  setSheetOpen(true);
                }}
              >
                + 予定を追加
              </button>
            </div>

            {/* Events list with iOS Swipe-to-Complete */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                日々の予定 ({selectedDayEvents.length})
              </div>
              {selectedDayEvents.length === 0 && (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  この日の予定はまだありません
                </p>
              )}
              {selectedDayEvents.map((evt) => (
                <motion.div
                  key={evt.id}
                  drag="x"
                  dragConstraints={{ left: -64, right: 64 }}
                  dragSnapToOrigin
                  dragElastic={0.22}
                  onDragEnd={(_, info) => {
                    if (info.offset.x > 42) {
                      toggleEventComplete(evt.id);
                    }
                  }}
                  className="surface-subtle"
                  style={{
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    borderLeft: `4px solid ${evt.color}`,
                    touchAction: 'pan-y',
                  }}
                >
                  <div
                    style={{ flex: 1, cursor: 'pointer' }}
                    onClick={() => {
                      setEditingEvent(evt);
                      setSheetMode('event');
                      setSheetOpen(true);
                    }}
                  >
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                      {evt.startTime} - {evt.endTime}
                    </div>
                    <div
                      style={{
                        fontWeight: 700,
                        textDecoration: evt.completed ? 'line-through' : 'none',
                        opacity: evt.completed ? 0.6 : 1,
                      }}
                    >
                      {evt.title}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 32, height: 32 }}
                      onClick={() => toggleEventComplete(evt.id)}
                      aria-label="完了切替"
                    >
                      {evt.completed ? (
                        <CheckCircle2 size={16} style={{ color: 'var(--accent-2)' }} />
                      ) : (
                        <Circle size={16} />
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 32, height: 32, color: '#dc2626' }}
                      onClick={() => deleteEvent(evt.id)}
                      aria-label="予定を削除"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Study logs list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                勉強記録 ({selectedDayLogs.length})
              </div>
              {selectedDayLogs.length === 0 && (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  まだ勉強ログがありません。「+30分」やタイマーで記録できます
                </p>
              )}
              {selectedDayLogs.map((log) => {
                const sub = subjects.find((s) => s.id === log.subjectId);
                return (
                  <div
                    key={log.id}
                    className="surface-subtle"
                    style={{
                      padding: '9px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <SubjectIcon iconKey={sub?.iconKey} size={14} color={sub?.color} />
                        <span>{sub?.name ?? '自習'} · {log.durationMinutes}分</span>
                        <span className="pill-badge" style={{ fontSize: '0.68rem', padding: '1px 7px' }}>{log.moodLabel}</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {log.note}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 30, height: 30, color: '#dc2626' }}
                      onClick={() => deleteStudyLog(log.id)}
                      aria-label="勉強記録を削除"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <EventEntrySheet
        open={sheetOpen}
        initialMode={sheetMode}
        selectedDate={selectedDate}
        editingEvent={editingEvent}
        onClose={() => {
          setSheetOpen(false);
          setEditingEvent(null);
        }}
      />
    </section>
  );
};
