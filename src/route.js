/** 找出兩站之間的路線（廣度優先搜尋） */
export function findRoute(edges, from, to) {
  const nb = {};
  for (const e of edges) {
    (nb[e.a] ||= []).push(e.b);
    (nb[e.b] ||= []).push(e.a);
  }
  const prev = { [from]: null };
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur === to) break;
    for (const n of nb[cur] || []) {
      if (!(n in prev)) {
        prev[n] = cur;
        queue.push(n);
      }
    }
  }
  if (!(to in prev)) return [from];
  const route = [];
  for (let c = to; c; c = prev[c]) route.unshift(c);
  return route;
}
