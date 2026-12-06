import { stations, edges, lines, ui } from '../data/siteData.js';
import { TrainIcon } from './Mascot.jsx';

const byId = Object.fromEntries(stations.map((s) => [s.id, s]));

function edgePath(a, b) {
  const [x1, y1] = a.mapPos;
  const [x2, y2] = b.mapPos;
  if (y1 === y2) return `M${x1} ${y1}L${x2} ${y2}`;
  const knee = x1 + 9;
  return `M${x1} ${y1}L${knee} ${y1}L${x2 - 8} ${y2}L${x2} ${y2}`;
}

/** 路線圖：每一站都是可以用鍵盤操作的按鈕 */
export function RouteMap({ current, target, busy, visited, onGo }) {
  return (
    <nav className="routemap" aria-label={ui.routeMap}>
      <div className="routemap-head">
        <h2>{ui.routeMap}</h2>
        <ul className="legend">
          {Object.values(lines).map((l) => (
            <li key={l.id}>
              <i style={{ background: l.color }} />
              {l.name}
            </li>
          ))}
        </ul>
      </div>
      <div className="routemap-fig">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {edges.map((e) => (
            <path
              key={e.a + e.b}
              d={edgePath(byId[e.a], byId[e.b])}
              stroke={lines[e.line].color}
              strokeWidth="7"
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {stations.map((s) => {
          const here = s.id === current && !busy;
          const going = s.id === target && busy;
          return (
            <button
              key={s.id}
              type="button"
              className={`stop${here ? ' is-here' : ''}${going ? ' is-target' : ''}${s.hub ? ' is-hub' : ''}`}
              style={{ left: `${s.mapPos[0]}%`, top: `${s.mapPos[1]}%`, '--line': lines[s.line].color }}
              onClick={() => onGo(s.id)}
              disabled={busy}
              aria-current={here ? 'location' : undefined}
              aria-label={`第 ${s.no} 站 ${s.name}${here ? '（你在這裡）' : ''}${visited.includes(s.id) ? '，已集章' : ''}`}
            >
              <span className="dot">{here ? <TrainIcon size={18} /> : s.no}</span>
              <span className="lbl">{s.short}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
