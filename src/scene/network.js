import * as THREE from 'three';

/** 軌道離島面的高度：高架鐵道，下方的小朋友與建築都不會被擋住 */
export const TRACK_H = 2.6;
const STRAIGHT = 3.2; // 月台前後的直線段長度

const flat = (v) => new THREE.Vector3(v.x, 0, v.z).normalize();

/**
 * 依照站點與軌道資料，建出每段軌道的曲線，以及每一站月台的方向（axis）。
 */
export function buildNetwork(stations, edges) {
  const byId = Object.fromEntries(stations.map((s) => [s.id, s]));
  const point = {};
  for (const s of stations) {
    point[s.id] = new THREE.Vector3(s.island.x, s.island.y + TRACK_H, s.island.z);
  }
  const neighbors = {};
  for (const e of edges) {
    (neighbors[e.a] ||= []).push(e.b);
    (neighbors[e.b] ||= []).push(e.a);
  }
  const dirTo = (a, b) => flat(point[b].clone().sub(point[a]));

  // 每站的月台方向：終點站朝向唯一鄰站；中間站取「進站方向」與「出站方向」的平均；轉乘站讓兩條支線共用同一側出口
  const axis = {};
  for (const s of stations) {
    const nb = neighbors[s.id] || [];
    if (nb.length === 1) axis[s.id] = dirTo(s.id, nb[0]);
    else if (nb.length === 2) axis[s.id] = dirTo(s.id, nb[1]).sub(dirTo(s.id, nb[0])).normalize();
    else {
      const [first, ...rest] = nb;
      const out = rest.reduce((acc, id) => acc.add(dirTo(s.id, id)), new THREE.Vector3()).normalize();
      axis[s.id] = out.sub(dirTo(s.id, first)).normalize();
    }
  }

  const exitDir = (from, to) => {
    const ax = axis[from].clone();
    return ax.dot(dirTo(from, to)) >= 0 ? ax : ax.negate();
  };

  const curves = {};
  const edgeList = edges.map((e, i) => {
    const a = point[e.a];
    const b = point[e.b];
    const mid = a.clone().lerp(b, 0.5);
    mid.y += 2.4 + (i % 2) * 1.2;
    const pts = [
      a.clone(),
      a.clone().add(exitDir(e.a, e.b).multiplyScalar(STRAIGHT)),
      mid,
      b.clone().add(exitDir(e.b, e.a).multiplyScalar(STRAIGHT)),
      b.clone(),
    ];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    curves[`${e.a}>${e.b}`] = curve;
    curves[`${e.b}>${e.a}`] = new THREE.CatmullRomCurve3([...pts].reverse(), false, 'centripetal');
    return { ...e, curve };
  });

  // 終點站：月台外側的短軌與車擋
  const stubs = stations
    .filter((s) => (neighbors[s.id] || []).length === 1)
    .map((s) => ({ id: s.id, from: point[s.id], dir: axis[s.id].clone().negate() }));

  return {
    byId,
    point,
    axis,
    neighbors,
    edgeList,
    stubs,
    curve: (a, b) => curves[`${a}>${b}`],
  };
}
