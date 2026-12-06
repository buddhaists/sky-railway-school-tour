import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** 可重現的亂數，讓每次載入的島嶼形狀都一樣 */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const matCache = new Map();
/** 共用的低多邊形材質（平面著色） */
export function mat(color, extra) {
  const key = color + (extra ? JSON.stringify(extra) : '');
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }));
  }
  return matCache.get(key);
}

const basicCache = new Map();
export function basic(color) {
  if (!basicCache.has(color)) basicCache.set(color, new THREE.MeshBasicMaterial({ color }));
  return basicCache.get(color);
}

/** 把幾何體的頂點隨機擾動，做出岩石般的低多邊形外觀；lockY 以上的頂點保持高度不變 */
export function rough(geo, amount, seed, lockY) {
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  const g = mergeVertices(geo);
  const r = rng(seed);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const locked = lockY !== undefined && y >= lockY;
    p.setXYZ(
      i,
      p.getX(i) + (r() - 0.5) * amount,
      locked ? y : y + (r() - 0.5) * amount,
      p.getZ(i) + (r() - 0.5) * amount,
    );
  }
  g.computeVertexNormals();
  return g;
}

/** 極座標（角度、半徑）轉成島上的 x, z；角度與 atan2(dz, dx) 相同 */
export function polar(deg, r, y = 0) {
  const a = (deg * Math.PI) / 180;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}

/** 讓物件的 +z 面朝向島外（角度 deg 的方向） */
export function faceOut(deg) {
  return Math.PI / 2 - (deg * Math.PI) / 180;
}

export const FONT = '"Huninn","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';

const labelCache = new Map();
/** 用 Canvas 畫出中文招牌貼圖 */
export function labelTexture(text, { bg = '#ffffff', fg = '#1c2a4a', size = 72, pad = 26, border, dot } = {}) {
  const key = [text, bg, fg, size, border, dot].join('|');
  if (labelCache.has(key)) return labelCache.get(key);
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = `700 ${size}px ${FONT}`;
  ctx.font = font;
  const dotW = dot ? size * 1.25 : 0;
  const w = Math.ceil(ctx.measureText(text).width + pad * 2 + dotW);
  const h = Math.ceil(size + pad * 2);
  c.width = w;
  c.height = h;
  const r = h * 0.32;
  const lw = border ? size * 0.12 : 0;
  ctx.beginPath();
  ctx.moveTo(r + lw, lw);
  ctx.arcTo(w - lw, lw, w - lw, h - lw, r);
  ctx.arcTo(w - lw, h - lw, lw, h - lw, r);
  ctx.arcTo(lw, h - lw, lw, lw, r);
  ctx.arcTo(lw, lw, w - lw, lw, r);
  ctx.closePath();
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.lineWidth = lw * 2;
    ctx.strokeStyle = border;
    ctx.stroke();
  }
  if (dot) {
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(pad + size * 0.5, h / 2, size * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dot.fg || '#fff';
    ctx.font = `800 ${size * 0.72}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dot.text, pad + size * 0.5, h / 2 + size * 0.04);
  }
  ctx.font = font;
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, pad + dotW, h / 2 + size * 0.05);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const out = { tex, aspect: w / h };
  labelCache.set(key, out);
  return out;
}

/** 字型載入完成後，重畫所有招牌 */
export function refreshLabels() {
  labelCache.clear();
}

/** 瀑布用的流水條紋貼圖（所有瀑布共用一張，一起捲動） */
let waterTex;
export function waterTexture() {
  if (waterTex) return waterTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7fd3f7';
  ctx.fillRect(0, 0, 64, 128);
  const r = rng(7);
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.75)' : 'rgba(64,170,230,0.6)';
    const x = Math.floor(r() * 60);
    const y = Math.floor(r() * 128);
    ctx.fillRect(x, y, 2 + Math.floor(r() * 4), 14 + Math.floor(r() * 30));
  }
  waterTex = new THREE.CanvasTexture(c);
  waterTex.colorSpace = THREE.SRGBColorSpace;
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(1, 4);
  return waterTex;
}
