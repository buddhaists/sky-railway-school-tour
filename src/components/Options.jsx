import { ui } from '../data/siteData.js';

const TIMES = ['auto', 'dawn', 'day', 'dusk', 'night'];

export function GearIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"
        transform="translate(-1 0)"
      />
    </svg>
  );
}

/** 開關按鈕：大小適合小手指，狀態用文字與顏色同時表示 */
export function Switch({ on, onChange, label }) {
  return (
    <button type="button" className={`switch${on ? ' is-on' : ''}`} role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span className="switch-label">{label}</span>
      <span className="switch-track" aria-hidden="true">
        <span className="switch-knob" />
      </span>
      <span className="switch-state" aria-hidden="true">{on ? '開' : '關'}</span>
    </button>
  );
}

/** 選項面板：注音、音效、時間（天色） */
export function Options({ bpmf, setBpmf, soundOn, setSoundOn, timeMode, setTimeMode, onQr }) {
  return (
    <div className="options" role="dialog" aria-label={ui.options}>
      <Switch on={bpmf} onChange={setBpmf} label={ui.bpmf} />
      <Switch on={soundOn} onChange={setSoundOn} label={ui.sound} />
      <div className="opt-group" role="radiogroup" aria-label={ui.time}>
        <span className="opt-title">{ui.time}</span>
        <div className="seg">
          {TIMES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={timeMode === t} className={timeMode === t ? 'is-on' : ''} onClick={() => setTimeMode(t)}>
              {ui.times[t]}
            </button>
          ))}
        </div>
        <p className="opt-hint">{ui.timeAutoHint}</p>
      </div>
      <button type="button" className="link-btn" onClick={onQr}>
        {ui.qrLink}
      </button>
    </div>
  );
}
