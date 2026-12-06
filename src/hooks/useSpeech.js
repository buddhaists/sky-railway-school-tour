import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

/** 媒體查詢（例如：是否為手機、是否偏好減少動態） */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** 用瀏覽器內建的語音朗讀（中文）。不支援的裝置會自動隱藏按鈕。 */
export function useSpeech() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speakingId, setSpeakingId] = useState(null);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, [supported]);

  const speak = useCallback(
    (id, text) => {
      if (!supported) return;
      try {
        const synth = window.speechSynthesis;
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'zh-TW';
        u.rate = 0.9;
        u.pitch = 1.1;
        const voices = synth.getVoices();
        const v = voices.find((x) => /zh[-_]TW/i.test(x.lang)) || voices.find((x) => /^zh/i.test(x.lang));
        if (v) u.voice = v;
        u.onend = u.onerror = () => setSpeakingId((cur) => (cur === id ? null : cur));
        setSpeakingId(id);
        synth.speak(u);
      } catch {
        setSpeakingId(null);
      }
    },
    [supported],
  );

  useEffect(() => () => supported && window.speechSynthesis.cancel(), [supported]);
  return { supported, speakingId, speak, stop };
}

/** 把一站的內容組成朗讀用的文字 */
export function stationSpeech(s) {
  return [
    `第${s.no}站，${s.name}。`,
    s.greeting,
    ...s.spots.map((p) => `${p.title}。${p.text}`),
    `小提醒：${s.tips.join('')}`,
  ].join('\n');
}
