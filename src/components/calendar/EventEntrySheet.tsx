import React, { useEffect, useState } from 'react';
import { BookOpenCheck, CalendarCheck2, Plus, Trash2 } from 'lucide-react';
import type { CalendarEvent, EventChecklistItem } from '../../types';
import { useApp } from '../../store/AppContext';
import { SubjectIcon } from '../common/AppIcons';
import { IOSSheet } from '../glass/IOSSheet';

interface EventEntrySheetProps {
  open: boolean;
  initialMode: 'study' | 'event';
  selectedDate: string;
  editingEvent: CalendarEvent | null;
  onClose: () => void;
}

const EVENT_COLORS = ['#E76F51', '#2A9D8F', '#2667FF', '#E99628', '#D14D72'];
const MOODS = ['ひらめき', '集中', 'ひと息', 'おだやか', '達成', 'リズム'];
const QUICK_MINUTES = [15, 30, 45, 60, 90, 120];

export const EventEntrySheet: React.FC<EventEntrySheetProps> = ({
  open,
  initialMode,
  selectedDate,
  editingEvent,
  onClose,
}) => {
  const { subjects, addStudyLog, saveEvent, addSubject } = useApp();

  const [mode, setMode] = useState<'study' | 'event'>(initialMode);
  const [date, setDate] = useState(selectedDate);

  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? 'sub-math');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [focusScore, setFocusScore] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [moodLabel, setMoodLabel] = useState('ひらめき');
  const [studyNote, setStudyNote] = useState('');
  const [newSubName, setNewSubName] = useState('');

  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [category, setCategory] = useState<CalendarEvent['category']>('study');
  const [color, setColor] = useState('#E76F51');
  const [notes, setNotes] = useState('');
  const [checklist, setChecklist] = useState<EventChecklistItem[]>([]);
  const [newCheckText, setNewCheckText] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode(editingEvent ? 'event' : initialMode);
    setDate(editingEvent?.date ?? selectedDate);
    setSubjectId(subjects[0]?.id ?? 'sub-math');
    setDurationMinutes(45);
    setStudyNote('');

    setTitle(editingEvent?.title ?? '');
    setStartTime(editingEvent?.startTime ?? '10:00');
    setEndTime(editingEvent?.endTime ?? '11:00');
    setCategory(editingEvent?.category ?? 'study');
    setColor(editingEvent?.color ?? '#E76F51');
    setNotes(editingEvent?.notes ?? '');
    setChecklist(editingEvent?.checklist ?? []);
  }, [open, initialMode, selectedDate, editingEvent, subjects]);

  const handleSaveStudy = (e: React.FormEvent) => {
    e.preventDefault();
    addStudyLog({
      date,
      subjectId,
      durationMinutes,
      focusScore,
      moodLabel,
      note: studyNote.trim() || '集中して取り組めた',
      source: 'manual',
    });
    onClose();
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const nowIso = new Date().toISOString();
    saveEvent({
      id: editingEvent?.id ?? `evt-${Date.now().toString(36)}`,
      date,
      startTime,
      endTime,
      title: title.trim() || '新しい予定',
      category,
      color,
      completed: editingEvent?.completed ?? false,
      notes,
      checklist,
      createdAt: editingEvent?.createdAt ?? nowIso,
      updatedAt: nowIso,
      revision: editingEvent?.revision ?? 0,
    });
    onClose();
  };

  return (
    <IOSSheet
      open={open}
      onClose={onClose}
      title={editingEvent ? '予定を編集' : `${date} に記録・予定を追加`}
      maxWidth={560}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {!editingEvent && (
          <div className="segmented-control" style={{ alignSelf: 'flex-start' }}>
            <button
              type="button"
              className={`segmented-item ${mode === 'study' ? 'active' : ''}`}
              onClick={() => setMode('study')}
            >
              {mode === 'study' && <span className="segmented-pill-bg" />}
              <BookOpenCheck size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} />
              勉強を記録
            </button>
            <button
              type="button"
              className={`segmented-item ${mode === 'event' ? 'active' : ''}`}
              onClick={() => setMode('event')}
            >
              {mode === 'event' && <span className="segmented-pill-bg" />}
              <CalendarCheck2 size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} />
              日々の予定
            </button>
          </div>
        )}

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.84rem', fontWeight: 700 }}>
          日付
          <input
            type="date"
            className="field-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>

        {mode === 'study' ? (
          <form onSubmit={handleSaveStudy} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>科目を選ぶ</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {subjects.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSubjectId(sub.id)}
                    className={`swatch-chip ${subjectId === sub.id ? 'active' : ''}`}
                  >
                    <span className="swatch-dot" style={{ background: sub.color }} />
                    <SubjectIcon iconKey={sub.iconKey} size={13} />
                    {sub.name}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                <input
                  type="text"
                  className="field-input"
                  placeholder="新しい科目名を追加..."
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    if (!newSubName.trim()) return;
                    addSubject({
                      name: newSubName.trim(),
                      iconKey: 'book',
                      color: EVENT_COLORS[subjects.length % EVENT_COLORS.length],
                      weeklyGoalMinutes: 180,
                    });
                    setNewSubName('');
                  }}
                >
                  追加
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                学習時間: <strong style={{ color: 'var(--accent)' }}>{durationMinutes}分</strong>
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {QUICK_MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={durationMinutes === m ? 'btn-primary' : 'btn-secondary'}
                    style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                    onClick={() => setDurationMinutes(m)}
                  >
                    {m}分
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={5}
                max={240}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="atelier-range"
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>集中度:</span>
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={focusScore === n ? 'btn-primary' : 'btn-secondary'}
                    style={{ width: 32, height: 32, padding: 0, fontSize: '0.82rem' }}
                    onClick={() => setFocusScore(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`swatch-chip ${moodLabel === m ? 'active' : ''}`}
                    style={{ padding: '4px 9px', fontSize: '0.76rem' }}
                    onClick={() => setMoodLabel(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              id="study-log-note-input"
              className="field-textarea"
              rows={3}
              placeholder="やったこと・発見・次のステップ..."
              value={studyNote}
              onChange={(e) => setStudyNote(e.target.value)}
            />

            <button id="save-study-log-btn" type="submit" className="btn-primary">
              勉強記録を保存する
            </button>
          </form>
        ) : (
          <form onSubmit={handleSaveEvent} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              id="event-title-input"
              type="text"
              className="field-input"
              placeholder="予定のタイトル（例：数学演習・カフェで読書）"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                開始
                <input
                  type="time"
                  className="field-input"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </label>
              <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                終了
                <input
                  type="time"
                  className="field-input"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </label>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
              <select
                className="field-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as CalendarEvent['category'])}
                style={{ width: 'auto' }}
              >
                <option value="study">勉強</option>
                <option value="creative">制作・ブログ</option>
                <option value="life">生活・用事</option>
                <option value="rest">休息</option>
              </select>

              <div style={{ display: 'flex', gap: 6 }}>
                {EVENT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 999,
                      background: hex,
                      border: color === hex ? '3px solid var(--text-primary)' : '2px solid transparent',
                    }}
                    aria-label={`色 ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>チェックリスト</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="field-input"
                  placeholder="タスクを追加..."
                  value={newCheckText}
                  onChange={(e) => setNewCheckText(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    if (!newCheckText.trim()) return;
                    setChecklist((prev) => [
                      ...prev,
                      { id: `chk-${Date.now()}`, text: newCheckText.trim(), done: false },
                    ]);
                    setNewCheckText('');
                  }}
                >
                  <Plus size={14} />
                </button>
              </div>
              {checklist.map((item) => (
                <div
                  key={item.id}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem' }}
                >
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() =>
                        setChecklist((prev) =>
                          prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))
                        )
                      }
                    />
                    <span>{item.text}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setChecklist((prev) => prev.filter((c) => c.id !== item.id))}
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>

            <textarea
              className="field-textarea"
              rows={2}
              placeholder="メモ・持ち物など..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <button id="save-calendar-event-btn" type="submit" className="btn-primary">
              予定を保存する
            </button>
          </form>
        )}
      </div>
    </IOSSheet>
  );
};
