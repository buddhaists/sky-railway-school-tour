import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { stations, edges, siteInfo, ui } from './data/siteData.js';
import { findRoute } from './route.js';
import { RouteMap } from './components/RouteMap.jsx';
import { StationPanel } from './components/StationPanel.jsx';
import { TextMode } from './components/TextMode.jsx';
import { Options, GearIcon } from './components/Options.jsx';
import { Mascot, TrainIcon } from './components/Mascot.jsx';
import { useMediaQuery, useSpeech } from './hooks/useSpeech.js';
import { sound } from './sound.js';
import { autoTime } from './timeOfDay.js';

const World = lazy(() => import('./scene/World.jsx'));
const Posters = lazy(() => import('./components/Posters.jsx').then((m) => ({ default: m.Posters })));
const byId = Object.fromEntries(stations.map((s) => [s.id, s]));

const store = {
  get(k, d) {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* 無痕模式等無法儲存時忽略 */
    }
  },
};
const loadIds = (k) => {
  const v = store.get(k, []);
  return Array.isArray(v) ? v.filter((id) => byId[id]) : [];
};
const readHash = () => window.location.hash.replace(/^#/, '');
/** 只用 #名稱 形式的網址；某些內嵌環境不允許修改網址，失敗時安靜略過 */
const setHash = (h) => {
  try {
    window.history.replaceState(null, '', h ? `#${h}` : window.location.pathname + window.location.search);
  } catch {
    /* 略過 */
  }
};

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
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

  // 網址：#text 純文字、#qr 站牌、#s1～#s5 直接搭到那一站（掃 QR code 進來）
  const initial = useMemo(() => {
    const h = readHash();
    return { mode: !webgl || h === 'text' ? 'text' : h === 'qr' ? 'qr' : '3d', entry: byId[h] ? h : null };
  }, [webgl]);

  const [mode, setMode] = useState(initial.mode);
  const [notice, setNotice] = useState(webgl ? '' : ui.noWebgl);
  const [phase, setPhaseState] = useState('welcome');
  const [current, setCurrent] = useState(initial.entry || 's1');
  const [entry, setEntry] = useState(initial.entry);
  const [travel, setTravel] = useState(null);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [visited, setVisited] = useState(() => loadIds('skyrail-visited'));
  const [field, setField] = useState(() => loadIds('skyrail-field'));
  const [skipSignal, setSkip] = useState(0);
  const [announce, setAnnounce] = useState('');
  const [toast, setToast] = useState(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [popover, setPopover] = useState(null); // 'stamps' | 'options' | null
  const [bpmf, setBpmf] = useState(() => store.get('skyrail-bpmf', false) === true);
  const [soundOn, setSoundOnState] = useState(sound.enabled);
  const [timeMode, setTimeModeState] = useState(() => store.get('skyrail-time', 'auto'));
  const [autoKey, setAutoKey] = useState(autoTime);

  const phaseRef = useRef('welcome');
  const currentRef = useRef(current);
  currentRef.current = current;
  const visitedRef = useRef(visited);
  visitedRef.current = visited;
  const entryRef = useRef(entry);
  entryRef.current = entry;
  const travelId = useRef(0);
  const timers = useRef([]);
  const setPhase = (p) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // 注音：整站換成內建注音的粉圓體
  useEffect(() => {
    document.documentElement.classList.toggle('bpmf', bpmf);
    store.set('skyrail-bpmf', bpmf);
  }, [bpmf]);

  // 自動時段：每分鐘依台灣時間檢查一次
  useEffect(() => {
    const id = setInterval(() => setAutoKey(autoTime()), 60000);
    return () => clearInterval(id);
  }, []);
  const timeKey = timeMode === 'auto' ? autoKey : timeMode;
  const setTimeMode = (t) => {
    setTimeModeState(t);
    store.set('skyrail-time', t);
  };
  const setSoundOn = (v) => {
    sound.setEnabled(v);
    if (v) {
      sound.unlock();
      sound.tap();
    }
    setSoundOnState(v);
  };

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

  const flash = (msg, ms = 4200) => {
    setAnnounce(msg);
    setToast(msg);
    later(() => setToast((t) => (t === msg ? null : t)), ms);
  };

  const arrive = useCallback(
    (id) => {
      const s = byId[id];
      setPhase('arrived');
      setCurrent(id);
      setTravel(null);
      setSheetOpen(true);
      setHash(id);
      sound.rumble(false);
      sound.chime();
      const fresh = !visitedRef.current.includes(id);
      const fieldNow = entryRef.current === id;
      flash(fieldNow ? ui.fieldGot(s.name) : ui.arrived(s.no, s.name), fieldNow ? 5200 : 4200);
      later(() => {
        setDoorsOpen(true);
        sound.doors();
      }, reduced ? 0 : 600);
      if (fresh || fieldNow) later(() => sound.stamp(), reduced ? 200 : 1300);
      if (fresh) {
        const n = [...visitedRef.current, id];
        visitedRef.current = n;
        setVisited(n);
        store.set('skyrail-visited', n);
      }
      if (fieldNow) {
        setEntry(null);
        setField((f) => {
          if (f.includes(id)) return f;
          const n = [...f, id];
          store.set('skyrail-field', n);
          return n;
        });
      }
    },
    [reduced], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const onIntroDone = useCallback(() => {
    if (phaseRef.current === 'intro') arrive(currentRef.current);
  }, [arrive]);
  const onArrive = useCallback(
    (id) => {
      if (phaseRef.current === 'traveling') arrive(id);
    },
    [arrive],
  );

  const start = () => {
    sound.unlock();
    sound.depart();
    if (reduced) arrive(current);
    else setPhase('intro');
  };

  const travelTo = useCallback(
    (id) => {
      if (phaseRef.current !== 'arrived' || id === currentRef.current) return;
      const route = findRoute(edges, currentRef.current, id);
      if (route.length < 2) return;
      phaseRef.current = 'departing';
      speech.stop();
      sound.doors();
      setDoorsOpen(false);
      setPopover(null);
      setAnnounce(ui.departing(byId[id].name));
      setTravel({ id: ++travelId.current, route, pending: true });
      later(() => {
        setPhase('traveling');
        setTravel({ id: travelId.current, route });
        sound.depart();
        sound.rumble(true);
      }, reduced ? 0 : 700);
    },
    [reduced, speech], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const travelRef = useRef(travelTo);
  travelRef.current = travelTo;

  /** 切換畫面：3d／text／qr。離開 3D 時若還在路上，直接當作已經到站 */
  const switchMode = (m) => {
    speech.stop();
    setPopover(null);
    if (m !== '3d') {
      if (phaseRef.current === 'intro') arrive(currentRef.current);
      if ((phaseRef.current === 'traveling' || phaseRef.current === 'departing') && travel) arrive(travel.route.at(-1));
      sound.rumble(false);
      setHash(m);
    } else {
      setNotice('');
      setHash(phaseRef.current === 'welcome' ? '' : currentRef.current);
    }
    setMode(m);
  };

  // 使用者在同一個分頁改網址（或再掃一次 QR code）
  useEffect(() => {
    const onHash = () => {
      const h = readHash();
      if (h === 'text' || !webgl) return setMode('text');
      if (h === 'qr') return setMode('qr');
      setMode('3d');
      if (byId[h]) {
        setEntry(h);
        if (phaseRef.current === 'arrived') travelRef.current(h);
        else if (phaseRef.current === 'welcome') setCurrent(h);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [webgl]);

  // 鍵盤：左右方向鍵切換上一站／下一站，Esc 關閉小視窗
  useEffect(() => {
    if (mode !== '3d') return;
    const onKey = (e) => {
      if (e.key === 'Escape') return setPopover(null);
      if (e.target.closest?.('input, textarea, select') || phaseRef.current !== 'arrived') return;
      const s = byId[currentRef.current];
      const to = e.key === 'ArrowRight' ? stations.find((x) => x.no === s.no + 1) : e.key === 'ArrowLeft' ? stations.find((x) => x.no === s.no - 1) : null;
      if (to) travelRef.current(to.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

  const station = byId[current];
  const busy = phase === 'traveling' || !!travel;
  const target = travel ? byId[travel.route.at(-1)] : null;
  const viaStops = travel ? travel.route.slice(1, -1).map((id) => byId[id].name) : [];
  const allDone = visited.length === stations.length;
  const entryStation = entry ? byId[entry] : null;

  if (mode === 'qr') {
    return (
      <Suspense fallback={<div className="loading dark">站牌準備中…</div>}>
        <Posters onBack={() => switchMode(webgl ? '3d' : 'text')} />
      </Suspense>
    );
  }

  if (mode === 'text') {
    return (
      <>
        <TextMode
          current={current}
          visited={visited}
          field={field}
          notice={notice}
          canGo3d={webgl}
          onBack={() => switchMode('3d')}
          onQr={() => switchMode('qr')}
          speech={speech}
          bpmf={bpmf}
          setBpmf={setBpmf}
        />
        <div className="sr-only" aria-live="polite">{announce}</div>
      </>
    );
  }

  const optionsProps = { bpmf, setBpmf, soundOn, setSoundOn, timeMode, setTimeMode, onQr: () => switchMode('qr') };

  return (
    <div className="app" data-time={timeKey}>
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
              timeKey={timeKey}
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
            <div className="pop-wrap">
              <button type="button" className="btn chip" aria-expanded={popover === 'stamps'} onClick={() => setPopover((p) => (p === 'stamps' ? null : 'stamps'))}>
                {ui.stamps} {visited.length}/{stations.length}
              </button>
              {popover === 'stamps' && (
                <div className="stamps" role="dialog" aria-label={ui.stamps}>
                  <ul>
                    {stations.map((s) => {
                      const got = visited.includes(s.id);
                      const live = field.includes(s.id);
                      return (
                        <li key={s.id} className={got ? 'got' : ''}>
                          <span className="stamp">
                            {got ? s.stamp.slice(0, 2) : s.no}
                            {live && <i className="field-badge">{ui.fieldStamp.slice(0, 2)}</i>}
                          </span>
                          <span>{s.short}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <p>{allDone ? ui.allStamps : '每到一站，就能蓋一個印章。'}</p>
                  <p className="stamps-field">在學校掃描真正的站牌，還能蓋「{ui.fieldStamp}」：{field.length} / {stations.length}</p>
                </div>
              )}
            </div>
          )}
          <div className="pop-wrap">
            <button
              type="button"
              className="btn chip icon"
              aria-label={ui.options}
              aria-expanded={popover === 'options'}
              onClick={() => setPopover((p) => (p === 'options' ? null : 'options'))}
            >
              <GearIcon />
              <span className="wide-only">{ui.options}</span>
            </button>
            {popover === 'options' && <Options {...optionsProps} />}
          </div>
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
            <div className="welcome-top">
              <p className="welcome-kicker">{entryStation ? ui.fromQr(entryStation.no, entryStation.name) : siteInfo.audience}</p>
              <button type="button" className={`bpmf-chip${bpmf ? ' is-on' : ''}`} aria-pressed={bpmf} onClick={() => setBpmf((b) => !b)}>
                <b aria-hidden="true">ㄅ</b>
                {bpmf ? ui.bpmfOff : ui.bpmfOn}
              </button>
            </div>
            <h1 id="welcome-title">{siteInfo.title}</h1>
            <p className="welcome-sub">{siteInfo.subtitle}。一共 5 站，第 3 站可以轉乘兩條路線！</p>
            <ol className="welcome-stops">
              {stations.map((s) => (
                <li key={s.id} className={s.id === current && entryStation ? 'is-entry' : ''}>
                  <b>{s.no}</b>
                  {s.short}
                </li>
              ))}
            </ol>
            <div className="welcome-actions">
              <button type="button" className="btn primary big" onClick={start} autoFocus>
                {entryStation ? ui.startAt(entryStation.no) : ui.start}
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
          <span>穿過雲層，前往第 {station.no} 站…</span>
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
