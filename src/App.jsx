import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { stations, edges, siteInfo, ui } from './data/siteData.js';
import { findRoute } from './route.js';
import { RouteMap } from './components/RouteMap.jsx';
import { StationPanel } from './components/StationPanel.jsx';
import { TextMode } from './components/TextMode.jsx';
import { Mascot, TrainIcon } from './components/Mascot.jsx';
import { useMediaQuery, useSpeech } from './hooks/useSpeech.js';

const World = lazy(() => import('./scene/World.jsx'));
const byId = Object.fromEntries(stations.map((s) => [s.id, s]));
const VISIT_KEY = 'skyrail-visited';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
function loadVisited() {
  try {
    const v = JSON.parse(localStorage.getItem(VISIT_KEY));
    return Array.isArray(v) ? v.filter((id) => byId[id]) : [];
  } catch {
    return [];
  }
}

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function App() {
  const webgl = useMemo(hasWebGL, []);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isMobile = useMediaQuery('(max-width: 760px), (pointer: coarse)');
  const speech = useSpeech();

  const [mode, setMode] = useState(() => (!webgl || window.location.hash === '#text' ? 'text' : '3d'));
  const [notice, setNotice] = useState(webgl ? '' : ui.noWebgl);
  const [phase, setPhaseState] = useState('welcome');
  const [current, setCurrent] = useState('s1');
  const [travel, setTravel] = useState(null);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [visited, setVisited] = useState(loadVisited);
  const [skipSignal, setSkip] = useState(0);
  const [announce, setAnnounce] = useState('');
  const [toast, setToast] = useState(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [stampsOpen, setStampsOpen] = useState(false);

  const phaseRef = useRef('welcome');
  const travelId = useRef(0);
  const timers = useRef([]);
  const setPhase = (p) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // 等中文字型載入後再畫 3D 招牌（最多等 2.2 秒）
  useEffect(() => {
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        setFontsReady(true);
      }
    };
    const t = setTimeout(finish, 2200);
    if (document.fonts?.load) document.fonts.load('700 64px Huninn', '天空鐵道站').then(finish, finish);
    else finish();
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onHash = () => setMode(!webgl || window.location.hash === '#text' ? 'text' : '3d');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [webgl]);

  const arrive = useCallback(
    (id) => {
      const s = byId[id];
      setPhase('arrived');
      setCurrent(id);
      setTravel(null);
      setSheetOpen(true);
      const msg = ui.arrived(s.no, s.name);
      setAnnounce(msg);
      setToast(msg);
      later(() => setToast((t) => (t === msg ? null : t)), 4200);
      later(() => setDoorsOpen(true), reduced ? 0 : 500);
      setVisited((v) => {
        if (v.includes(id)) return v;
        const n = [...v, id];
        try {
          localStorage.setItem(VISIT_KEY, JSON.stringify(n));
        } catch {
          /* 無法儲存時忽略 */
        }
        return n;
      });
    },
    [reduced],
  );

  const onIntroDone = useCallback(() => {
    if (phaseRef.current === 'intro') arrive('s1');
  }, [arrive]);
  const onArrive = useCallback(
    (id) => {
      if (phaseRef.current === 'traveling') arrive(id);
    },
    [arrive],
  );

  const start = () => {
    if (reduced) arrive('s1');
    else setPhase('intro');
  };

  const travelTo = useCallback(
    (id) => {
      if (phaseRef.current !== 'arrived' || id === current) return;
      const route = findRoute(edges, current, id);
      if (route.length < 2) return;
      phaseRef.current = 'departing';
      speech.stop();
      setDoorsOpen(false);
      setStampsOpen(false);
      setAnnounce(ui.departing(byId[id].name));
      setTravel({ id: ++travelId.current, route, pending: true });
      later(() => {
        setPhase('traveling');
        setTravel({ id: travelId.current, route });
      }, reduced ? 0 : 700);
    },
    [current, reduced, speech],
  );

  const switchMode = (m) => {
    speech.stop();
    if (m === 'text') {
      // 切換時若還在路上，直接當作已經到站
      if (phaseRef.current === 'intro') arrive('s1');
      if ((phaseRef.current === 'traveling' || phaseRef.current === 'departing') && travel) arrive(travel.route.at(-1));
      window.location.hash = 'text';
    } else {
      setNotice('');
      try {
        if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        /* 某些內嵌環境不允許修改網址 */
      }
    }
    setMode(m);
  };

  // 鍵盤：左右方向鍵切換上一站／下一站
  useEffect(() => {
    if (mode !== '3d') return;
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select') || phaseRef.current !== 'arrived') return;
      const s = byId[current];
      const to = e.key === 'ArrowRight' ? stations.find((x) => x.no === s.no + 1) : e.key === 'ArrowLeft' ? stations.find((x) => x.no === s.no - 1) : null;
      if (to) travelTo(to.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, current, travelTo]);

  const station = byId[current];
  const busy = phase === 'traveling' || !!travel;
  const target = travel ? byId[travel.route.at(-1)] : null;
  const viaStops = travel ? travel.route.slice(1, -1).map((id) => byId[id].name) : [];
  const allDone = visited.length === stations.length;

  if (mode === 'text') {
    return (
      <>
        <TextMode current={current} visited={visited} notice={notice} canGo3d={webgl} onBack={() => switchMode('3d')} speech={speech} />
        <div className="sr-only" aria-live="polite">{announce}</div>
      </>
    );
  }

  return (
    <div className="app">
      <SceneBoundary
        onError={() => {
          setNotice(ui.noWebgl);
          switchMode('text');
        }}
      >
        {fontsReady && (
          <Suspense fallback={<div className="loading">雲朵列車準備中…</div>}>
            <World
              phase={phase}
              current={current}
              travel={travel && !travel.pending ? travel : null}
              doorsOpen={doorsOpen}
              reduced={reduced}
              skipSignal={skipSignal}
              onIntroDone={onIntroDone}
              onArrive={onArrive}
              onSelect={travelTo}
              isMobile={isMobile}
              overlay={{ panel: phase === 'arrived' && doorsOpen && !travel, sheetOpen }}
            />
          </Suspense>
        )}
      </SceneBoundary>

      <header className="topbar">
        <div className="brand">
          <TrainIcon size={24} />
          <span>{siteInfo.shortTitle}</span>
        </div>
        <div className="top-actions">
          {phase !== 'welcome' && (
            <div className="stamps-wrap">
              <button type="button" className="btn chip" aria-expanded={stampsOpen} onClick={() => setStampsOpen((o) => !o)}>
                {ui.stamps} {visited.length}/{stations.length}
              </button>
              {stampsOpen && (
                <div className="stamps" role="dialog" aria-label={ui.stamps}>
                  <ul>
                    {stations.map((s) => (
                      <li key={s.id} className={visited.includes(s.id) ? 'got' : ''}>
                        <span className="stamp">{visited.includes(s.id) ? s.stamp.slice(0, 2) : s.no}</span>
                        <span>{s.short}</span>
                      </li>
                    ))}
                  </ul>
                  <p>{allDone ? ui.allStamps : '每到一站，就能蓋一個印章。'}</p>
                </div>
              )}
            </div>
          )}
          <button type="button" className="btn chip" onClick={() => switchMode('text')} aria-label={ui.textMode}>
            <span className="wide-only">{ui.textMode}</span>
            <span className="narrow-only" aria-hidden="true">{ui.textModeShort}</span>
          </button>
        </div>
      </header>

      {phase === 'welcome' && (
        <section className="welcome" aria-labelledby="welcome-title">
          <div className="welcome-card">
            <Mascot size={84} className="welcome-mascot" />
            <p className="welcome-kicker">{siteInfo.audience}</p>
            <h1 id="welcome-title">{siteInfo.title}</h1>
            <p className="welcome-sub">{siteInfo.subtitle}。一共 5 站，第 3 站可以轉乘兩條路線！</p>
            <ol className="welcome-stops">
              {stations.map((s) => (
                <li key={s.id}>
                  <b>{s.no}</b>
                  {s.short}
                </li>
              ))}
            </ol>
            <div className="welcome-actions">
              <button type="button" className="btn primary big" onClick={start} autoFocus>
                {ui.start}
              </button>
              <button type="button" className="btn ghost big" onClick={() => switchMode('text')}>
                {ui.textMode}
              </button>
            </div>
            <p className="welcome-how">{ui.howTo}</p>
          </div>
        </section>
      )}

      {phase === 'intro' && (
        <div className="travelbar">
          <span>穿過雲層，前往第 1 站…</span>
          <button type="button" className="btn chip" onClick={() => setSkip((n) => n + 1)}>
            {ui.skip}
          </button>
        </div>
      )}

      {busy && target && (
        <div className="travelbar" role="status">
          <span className="pulse" aria-hidden="true" />
          <span>
            {ui.traveling}・{ui.nextStop}：<b>{target.name}</b>
            {viaStops.length > 0 && <small>（{ui.via(viaStops.join('、'))}）</small>}
          </span>
          {phase === 'traveling' && (
            <button type="button" className="btn chip" onClick={() => setSkip((n) => n + 1)}>
              {ui.skip}
            </button>
          )}
        </div>
      )}

      {toast && phase === 'arrived' && (
        <div className="toast" aria-hidden="true">
          {toast}
        </div>
      )}

      {phase !== 'welcome' && phase !== 'intro' && (
        <RouteMap current={current} target={target?.id} busy={busy} visited={visited} onGo={travelTo} />
      )}

      {phase === 'arrived' && doorsOpen && !travel && (
        <StationPanel station={station} open={sheetOpen} onToggle={() => setSheetOpen((o) => !o)} onGo={travelTo} speech={speech} />
      )}

      <div className="sr-only" aria-live="polite">{announce}</div>
    </div>
  );
}
