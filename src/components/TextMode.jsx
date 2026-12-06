import { useEffect, useState } from 'react';
import { stations, lines, edges, checklist, siteInfo, ui } from '../data/siteData.js';
import { Mascot } from './Mascot.jsx';
import { Quiz } from './StationPanel.jsx';
import { stationSpeech } from '../hooks/useSpeech.js';

const byId = Object.fromEntries(stations.map((s) => [s.id, s]));
const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* 無法儲存時忽略 */
    }
  },
};

/** 純文字親子閱讀模式：不需要 3D，也適合螢幕報讀軟體與列印 */
export function TextMode({ current, visited, field = [], notice, onBack, onQr, canGo3d, speech, bpmf, setBpmf }) {
  const [size, setSize] = useState(() => store.get('skyrail-size', 1));
  const [checked, setChecked] = useState(() => store.get('skyrail-check', []));

  useEffect(() => store.set('skyrail-size', size), [size]);
  useEffect(() => {
    if (current !== stations[0].id) document.getElementById(`t-${current}`)?.scrollIntoView({ block: 'start' });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (i) =>
    setChecked((c) => {
      const n = c.includes(i) ? c.filter((x) => x !== i) : [...c, i];
      store.set('skyrail-check', n);
      return n;
    });

  return (
    <div className="textmode" style={{ '--scale': size }}>
      <header className="tm-bar">
        <strong className="tm-brand">{siteInfo.shortTitle}・{ui.textMode}</strong>
        <div className="tm-tools" role="group" aria-label="字體大小">
          <button type="button" className="btn ghost sm" onClick={() => setSize((s) => Math.max(0.9, +(s - 0.1).toFixed(1)))} aria-label="字變小">
            A−
          </button>
          <button type="button" className="btn ghost sm" onClick={() => setSize((s) => Math.min(1.5, +(s + 0.1).toFixed(1)))} aria-label="字變大">
            A＋
          </button>
          <button type="button" className="btn ghost sm" aria-pressed={bpmf} onClick={() => setBpmf(!bpmf)}>
            {ui.bpmf}
          </button>
          {canGo3d && (
            <button type="button" className="btn primary sm" onClick={onBack}>
              {ui.back3d}
            </button>
          )}
        </div>
      </header>

      <main className="tm-main">
        {notice && <p className="tm-notice" role="status">{notice}</p>}
        <div className="tm-hero">
          <Mascot size={88} />
          <div>
            <h1>{siteInfo.title}</h1>
            <p>{siteInfo.subtitle}。{siteInfo.audience}，一起慢慢讀、一起找答案。</p>
          </div>
        </div>

        <section className="tm-route" aria-labelledby="tm-route-h">
          <h2 id="tm-route-h">{ui.routeMap}</h2>
          <ol>
            {stations.map((s) => (
              <li key={s.id}>
                <a href={`#t-${s.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`t-${s.id}`)?.scrollIntoView({ behavior: 'smooth' }); }}>
                  <span className="tm-no" style={{ background: lines[s.line].color, color: lines[s.line].text }}>{s.no}</span>
                  {s.name}
                </a>
                <span className="tm-role">
                  {s.role}・{lines[s.line].name}
                  {visited.includes(s.id) ? '・已集章' : ''}
                  {field.includes(s.id) ? `・${ui.fieldStamp}` : ''}
                </span>
              </li>
            ))}
          </ol>
          <p className="tm-small">
            路線說明：
            {edges.map((e) => `${byId[e.a].short} ↔ ${byId[e.b].short}（${lines[e.line].name}）`).join('；')}。
            在第 3 站可以轉乘到第 4 站或第 5 站。
          </p>
        </section>

        {stations.map((s) => {
          const line = lines[s.line];
          const reading = speech.speakingId === `t-${s.id}`;
          return (
            <article key={s.id} id={`t-${s.id}`} className="tm-station" style={{ '--line': line.color, '--line-ink': line.text }}>
              <header>
                <span className="ticket-no">{s.no}</span>
                <div>
                  <p className="tm-kicker">第 {s.no} 站・{s.role}・{line.name}</p>
                  <h2>{s.name}</h2>
                </div>
              </header>
              <p className="tm-greet">
                <strong>{siteInfo.mascot}：</strong>
                {s.greeting}
              </p>
              {s.spots.map((p) => (
                <section key={p.title}>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </section>
              ))}
              {s.branches && (
                <section>
                  <h3>{ui.transfer}</h3>
                  <ul>
                    {s.branches.map((b) => (
                      <li key={b.to}>
                        {lines[b.line].name} → 第 {byId[b.to].no} 站「{byId[b.to].name}」：{b.desc}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section className="tips">
                <h3>{ui.tips}</h3>
                <ul>
                  {s.tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </section>
              <Quiz task={s.task} idPrefix={`t-${s.id}`} />
              <section className="parent-note">
                <h3>{ui.parent}</h3>
                <p>{s.parent}</p>
              </section>
              {speech.supported && (
                <button
                  type="button"
                  className="btn ghost sm"
                  aria-pressed={reading}
                  onClick={() => (reading ? speech.stop() : speech.speak(`t-${s.id}`, stationSpeech(s)))}
                >
                  {reading ? ui.stopRead : ui.read}
                </button>
              )}
            </article>
          );
        })}

        <section className="tm-check" aria-labelledby="tm-check-h">
          <h2 id="tm-check-h">{ui.checklist}</h2>
          <ul>
            {checklist.map((c, i) => (
              <li key={c}>
                <label>
                  <input type="checkbox" checked={checked.includes(i)} onChange={() => toggle(i)} />
                  <span>{c}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="tm-small">已完成 {checked.length} / {checklist.length} 項（只會記在這台裝置上）。</p>
        </section>

        <p className="tm-small tm-foot">{siteInfo.notice}</p>
        {onQr && (
          <p className="tm-foot">
            <button type="button" className="link-btn" onClick={onQr}>
              {ui.qrLink}
            </button>
          </p>
        )}
      </main>
    </div>
  );
}
