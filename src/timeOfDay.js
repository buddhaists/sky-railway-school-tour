/** 時段判斷（不依賴 Three.js，主程式也能用） */
export const TIME_KEYS = ['dawn', 'day', 'dusk', 'night'];

/** 依台灣時間決定時段 */
export function autoTime(date = new Date()) {
  let h = date.getHours();
  try {
    h = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Taipei' }).format(date));
  } catch {
    /* 沒有時區資料時用裝置時間 */
  }
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 17) return 'day';
  if (h >= 17 && h < 19) return 'dusk';
  return 'night';
}

