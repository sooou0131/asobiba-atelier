import React from 'react';
import { Check, Music, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useApp } from '../../store/AppContext';

export const StudyTimerCard: React.FC = () => {
  const {
    timer,
    subjects,
    setTimerMode,
    setTimerSubject,
    toggleTimerRunning,
    resetTimer,
    saveTimerToCalendar,
    ambientPlaying,
    toggleAmbient,
  } = useApp();

  const remaining =
    timer.mode === 'stopwatch'
      ? timer.elapsedSeconds
      : Math.max(0, timer.targetSeconds - timer.elapsedSeconds);
  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  const progress =
    timer.mode === 'stopwatch'
      ? Math.min(1, timer.elapsedSeconds / 3600)
      : Math.min(1, timer.elapsedSeconds / Math.max(timer.targetSeconds, 1));

  return (
    <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800 }}>
          <Timer size={17} style={{ color: 'var(--accent)' }} />
          <span>集中勉強タイマー</span>
        </div>
        <button
          type="button"
          className={ambientPlaying ? 'btn-primary' : 'btn-secondary'}
          onClick={toggleAmbient}
          style={{ padding: '5px 11px', fontSize: '0.76rem' }}
        >
          <Music size={13} /> {ambientPlaying ? '環境音ON' : '環境音'}
        </button>
      </div>

      <div className="segmented-control" style={{ alignSelf: 'flex-start' }}>
        {(
          [
            { id: 'pomodoro-25', label: '25分' },
            { id: 'pomodoro-50', label: '50分' },
            { id: 'stopwatch', label: 'ストップウォッチ' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            className={`segmented-item ${timer.mode === m.id ? 'active' : ''}`}
            onClick={() => setTimerMode(m.id)}
            style={{ padding: '5px 10px', fontSize: '0.76rem' }}
          >
            {timer.mode === m.id && <span className="segmented-pill-bg" />}
            {m.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, fontFamily: 'var(--font-mono)', lineHeight: 1.05 }}>
            {mins}:{secs}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
            ダイナミックアイランド連動
          </div>
        </div>

        <select
          className="field-select"
          aria-label="勉強科目"
          value={timer.subjectId}
          onChange={(e) => setTimerSubject(e.target.value)}
          style={{ minWidth: 185, maxWidth: 230, flex: '1 1 185px' }}
        >
          {subjects.map((sub) => (
            <option key={sub.id} value={sub.id}>
              {sub.name}
            </option>
          ))}
        </select>
      </div>

      <div
        style={{
          height: 6,
          borderRadius: 999,
          background: 'var(--bg-subtle)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${Math.round(progress * 100)}%`,
            background: 'var(--accent)',
            transition: 'width 0.35s ease',
          }}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          id="timer-toggle-btn"
          type="button"
          className="btn-primary"
          onClick={toggleTimerRunning}
          style={{ flex: 1 }}
        >
          {timer.running ? <Pause size={15} /> : <Play size={15} />}
          {timer.running ? '一時停止' : 'タイマー開始'}
        </button>

        <button
          type="button"
          className="btn-icon"
          onClick={resetTimer}
          aria-label="リセット"
          title="リセット"
        >
          <RotateCcw size={15} />
        </button>

        <button
          id="timer-save-calendar-btn"
          type="button"
          className="btn-secondary"
          onClick={saveTimerToCalendar}
          title="これまでの経過時間をカレンダーに記録"
        >
          <Check size={14} /> カレンダーに記録
        </button>
      </div>
    </div>
  );
};
