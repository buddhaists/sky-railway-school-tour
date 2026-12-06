import { useState } from 'react';
import { stations, lines, ui } from '../data/siteData.js';
import { Mascot } from './Mascot.jsx';
import { stationSpeech } from '../hooks/useSpeech.js';
import { sound } from '../sound.js';

const byNo = Object.fromEntries(stations.map((s) => [s.no, s]));
const byId = Object.fromEntries(stations.map((s) => [s.id, s]));

/** 小任務：選一個答案，馬上得到鼓勵 */
export function Quiz({ task, idPrefix }) {
  const [pick, setPick] = useState(null);
  const ok = pick === task.answer;
  return (
    <fieldset className="quiz">
      <legend>{ui.task}</legend>
      <p className="quiz-q" id={`${idPrefix}-q`}>{task.q}</p>
      <div className="quiz-opts" role="group" aria-labelledby={`${idPrefix}-q`}>
        {task.options.map((o, i) => (
          <button
            key={o}
            type="button"
            className={`opt${pick === i ? (ok ? ' is-right' : ' is-wrong') : ''}`}
            aria-pressed={pick === i}
            onClick={() => {
              setPick(i);
              if (i === task.answer) sound.right();
              else sound.wrong();
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <p className={`quiz-fb${pick === null ? "" : ok ? " is-right" : " is-wrong"}`} aria-live="polite">
        {pick === null ? "" : ok ? task.right : task.wrong}
      </p>
    </fieldset>
  );
}

export function StationPanel({ station, open, onToggle, onGo, speech }) {
  const line = lines[station.line];
  const prev = byNo[station.no - 1];
  const next = byNo[station.no + 1];
  const reading = speech.speakingId === station.id;

  return (
    <aside className={`panel${open ? '' : ' is-collapsed'}`} aria-labelledby="panel-title" style={{ '--line': line.color, '--line-ink': line.text }}>
      <header className="panel-head">
        <div className="ticket">
          <span className="ticket-no">{station.no}</span>
          <span className="ticket-meta">
            <span>第 {station.no} 站 · {station.role}</span>
            <span className="ticket-line">{line.name}</span>
          </span>
        </div>
        <h2 id="panel-title">{station.name}</h2>
        <button type="button" className="sheet-toggle" onClick={onToggle} aria-expanded={open} aria-controls="panel-body">
          {open ? ui.collapse : ui.expand}
        </button>
      </header>

      <div className="panel-body" id="panel-body">
        <div className="conductor">
          <Mascot size={58} />
          <p>{station.greeting}</p>
        </div>

        {station.branches && (
          <div className="branches">
            <h3>{ui.transfer}</h3>
            {station.branches.map((b) => {
              const to = byId[b.to];
              const l = lines[b.line];
              return (
                <button key={b.to} type="button" className="branch" style={{ '--b': l.color, '--b-ink': l.text }} onClick={() => onGo(b.to)}>
                  <strong>{l.name} → 第 {to.no} 站</strong>
                  <span>{to.name}：{b.desc}</span>
                </button>
              );
            })}
          </div>
        )}

        {station.spots.map((p) => (
          <section className="spot" key={p.title}>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
          </section>
        ))}

        <section className="tips">
          <h3>{ui.tips}</h3>
          <ul>
            {station.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>

        <Quiz key={station.id} task={station.task} idPrefix={`p-${station.id}`} />

        <details className="parent">
          <summary>{ui.parent}</summary>
          <p>{station.parent}</p>
        </details>
      </div>

      <footer className="panel-foot">
        <button type="button" className="btn ghost" disabled={!prev} onClick={() => prev && onGo(prev.id)}>
          ← {ui.prev}
        </button>
        {speech.supported && (
          <button
            type="button"
            className="btn ghost"
            aria-pressed={reading}
            onClick={() => (reading ? speech.stop() : speech.speak(station.id, stationSpeech(station)))}
          >
            {reading ? ui.stopRead : ui.read}
          </button>
        )}
        <button type="button" className="btn primary" disabled={!next} onClick={() => next && onGo(next.id)}>
          {ui.next} →
        </button>
      </footer>
    </aside>
  );
}
