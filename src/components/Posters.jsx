import { useEffect, useState } from 'react';
import { stations, lines, siteInfo, ui } from '../data/siteData.js';
import { Mascot } from './Mascot.jsx';

/** 每一站的實際網址：掃描後直接搭到那一站 */
export function stationUrl(id) {
  let base = siteInfo.publicUrl;
  if (!base) base = window.location.origin + window.location.pathname;
  return `${base.split('#')[0]}#${id}`;
}

/** QR code 實地站牌：一站一頁，印出來貼在學校真正的位置 */
export function Posters({ onBack }) {
  const [svgs, setSvgs] = useState({});
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let alive = true;
    import('qrcode').then(async (QR) => {
      const out = {};
      for (const s of stations) {
        out[s.id] = await QR.toString(stationUrl(s.id), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1c2a4a', light: '#ffffff' } });
      }
      if (alive) setSvgs(out);
    });
    return () => {
      alive = false;
    };
  }, []);

  const print = () => {
    try {
      window.print();
    } catch {
      setMsg(ui.printBlocked);
    }
  };

  return (
    <div className="posters">
      <header className="tm-bar">
        <strong className="tm-brand">{ui.qrTitle}</strong>
        <div className="tm-tools">
          <button type="button" className="btn ghost sm" onClick={print}>
            {ui.print}
          </button>
          <button type="button" className="btn primary sm" onClick={onBack}>
            {ui.back3d}
          </button>
        </div>
      </header>
      <p className="posters-hint">{ui.qrHint}</p>
      {msg && <p className="tm-notice" role="status">{msg}</p>}
      <div className="poster-list">
        {stations.map((s) => {
          const l = lines[s.line];
          return (
            <article key={s.id} className="poster" style={{ '--line': l.color, '--line-ink': l.text }}>
              <header>
                <span className="poster-no">{s.no}</span>
                <div>
                  <p>第 {s.no} 站・{s.role}・{l.name}</p>
                  <h2>{s.name}</h2>
                </div>
              </header>
              <div className="poster-body">
                <div className="poster-qr" role="img" aria-label={`第 ${s.no} 站的 QR code`} dangerouslySetInnerHTML={{ __html: svgs[s.id] || '' }} />
                <div className="poster-side">
                  <Mascot size={96} />
                  <p className="poster-scan">{ui.qrScan}</p>
                  <p>掃描後就能直接搭到這一站，還能蓋一枚「{ui.fieldStamp}」。</p>
                </div>
              </div>
              <footer>
                {siteInfo.title}
                <span>{stationUrl(s.id)}</span>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
