/**
 * 天空鐵道的聲音：全部用 Web Audio 即時合成，不需要任何音檔，也沒有授權問題。
 * 瀏覽器規定要使用者先點一下才能出聲，所以在按下「上車出發」時才建立。
 */
const KEY = 'skyrail-sound';
let ctx = null;
let master = null;
let noiseBuf = null;
let rumble = null;
let enabled = (() => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
})();

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? 0.8 : 0;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

const ready = () => enabled && ctx && ctx.state === 'running';

function tone(freq, start, dur, { type = 'sine', gain = 0.25, attack = 0.01 } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(master);
  o.start(start);
  o.stop(start + dur + 0.05);
}

function noise(start, dur, { from = 1200, to = 400, gain = 0.12, q = 0.8 } = {}) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, start);
  f.frequency.exponentialRampToValueAtTime(to, start + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(master);
  src.start(start, Math.random());
  src.stop(start + dur + 0.05);
}

export const sound = {
  get enabled() {
    return enabled;
  },
  setEnabled(v) {
    enabled = v;
    try {
      localStorage.setItem(KEY, v ? 'on' : 'off');
    } catch {
      /* 無法儲存時忽略 */
    }
    if (master) master.gain.value = v ? 0.8 : 0;
    if (!v) this.rumble(false);
  },
  /** 在使用者點擊時呼叫，讓瀏覽器允許播放 */
  unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  },
  /** 到站提示音：叮－咚 */
  chime() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    for (const [f, at] of [[659.25, 0], [523.25, 0.42]]) {
      tone(f, t + at, 1.5, { type: 'sine', gain: 0.24 });
      tone(f * 2, t + at, 0.8, { type: 'triangle', gain: 0.05 });
    }
  },
  /** 車門滑動聲 */
  doors() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    noise(t, 0.55, { from: 1600, to: 500, gain: 0.09 });
    tone(180, t + 0.5, 0.12, { type: 'triangle', gain: 0.08 });
  },
  /** 發車旋律：小小的上行琶音 */
  depart() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.05;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.14, 0.5, { type: 'triangle', gain: 0.12 }));
  },
  /** 行駛中的喀噠喀噠聲 */
  rumble(on) {
    if (rumble) {
      clearInterval(rumble);
      rumble = null;
    }
    if (!on || !ready()) return;
    let n = 0;
    rumble = setInterval(() => {
      if (!ready()) return;
      const t = ctx.currentTime;
      noise(t, 0.09, { from: 300, to: 160, gain: n % 2 ? 0.05 : 0.08, q: 1.2 });
      n++;
    }, 260);
  },
  /** 蓋章 */
  stamp() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    noise(t, 0.12, { from: 900, to: 200, gain: 0.18, q: 0.6 });
    tone(220, t, 0.18, { type: 'sine', gain: 0.18 });
    [783.99, 1046.5].forEach((f, i) => tone(f, t + 0.15 + i * 0.1, 0.4, { type: 'triangle', gain: 0.08 }));
  },
  right() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    [659.25, 987.77].forEach((f, i) => tone(f, t + i * 0.11, 0.45, { type: 'triangle', gain: 0.13 }));
  },
  wrong() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    tone(392, t, 0.3, { type: 'sine', gain: 0.1 });
    tone(330, t + 0.16, 0.4, { type: 'sine', gain: 0.1 });
  },
  tap() {
    if (!ready()) return;
    tone(880, ctx.currentTime + 0.01, 0.08, { type: 'sine', gain: 0.05 });
  },
};
