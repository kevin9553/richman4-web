// Isometric board layouts: each map is a winding closed road of 36 cells.
// Every road cell gets an adjacent "lot" cell where houses / special buildings stand,
// in the spirit of the classic 45° Richman 4 city maps.

const PATH_SPECS = {
  taiwan: 'R5 D2 R3 D6 L3 D2 L5 U10',
  china: 'R3 D2 R3 D2 R3 D5 L9 U9',
  japan: 'R8 D2 L3 D2 R3 D3 L8 U7',
  usa: 'R3 U2 R3 D2 R3 D7 L9 U7'
};

const DIRS = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
const cache = {};

function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return ((h >>> 0) % 10000) / 10000;
}

export function getBoardLayout(mapId, tileCount = 36) {
  const key = `${mapId}_${tileCount}`;
  if (cache[key]) return cache[key];

  const spec = PATH_SPECS[mapId] || PATH_SPECS.taiwan;
  let x = 0;
  let y = 0;
  const road = [[0, 0]];
  for (const tok of spec.split(' ')) {
    const d = DIRS[tok[0]];
    const n = parseInt(tok.slice(1), 10);
    for (let i = 0; i < n; i++) {
      x += d[0];
      y += d[1];
      road.push([x, y]);
    }
  }
  road.pop(); // closed loop, last == first
  while (road.length < tileCount) road.push(road[road.length - 1]);
  road.length = tileCount;

  const ck = (cx, cy) => `${cx},${cy}`;
  const roadSet = new Map(road.map((c, i) => [ck(c[0], c[1]), i]));
  const lotSet = new Map();
  const lots = new Array(tileCount);

  // Clockwise loop (screen y down): the outside lies to the left of travel direction.
  for (let i = 0; i < tileCount; i++) {
    const prev = road[(i - 1 + tileCount) % tileCount];
    const cur = road[i];
    const next = road[(i + 1) % tileCount];
    const dIn = [cur[0] - prev[0], cur[1] - prev[1]];
    const dOut = [next[0] - cur[0], next[1] - cur[1]];
    const outIn = [dIn[1], -dIn[0]];
    const outOut = [dOut[1], -dOut[0]];
    const cands = [outOut, outIn, [-outOut[0], -outOut[1]], [-outIn[0], -outIn[1]],
      [1, 0], [-1, 0], [0, 1], [0, -1]];
    let chosen = null;
    for (const c of cands) {
      const lx = cur[0] + c[0];
      const ly = cur[1] + c[1];
      const k = ck(lx, ly);
      if (!roadSet.has(k) && !lotSet.has(k)) {
        chosen = [lx, ly];
        break;
      }
    }
    if (!chosen) chosen = [cur[0] + outOut[0] * 2, cur[1] + outOut[1] * 2];
    lots[i] = chosen;
    lotSet.set(ck(chosen[0], chosen[1]), i);
  }

  const all = [...road, ...lots];
  const minX = Math.min(...all.map(c => c[0])) - 2;
  const maxX = Math.max(...all.map(c => c[0])) + 2;
  const minY = Math.min(...all.map(c => c[1])) - 2;
  const maxY = Math.max(...all.map(c => c[1])) + 2;

  // Interior detection via ray casting against the road polygon (cell centers)
  const inside = (px, py) => {
    let c = false;
    for (let i = 0, j = tileCount - 1; i < tileCount; j = i++) {
      const [xi, yi] = road[i];
      const [xj, yj] = road[j];
      if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) c = !c;
    }
    return c;
  };

  // Free cells (not road, not lot)
  const free = [];
  for (let gy = minY; gy <= maxY; gy++) {
    for (let gx = minX; gx <= maxX; gx++) {
      const k = ck(gx, gy);
      if (roadSet.has(k) || lotSet.has(k)) continue;
      let dist = 99;
      for (const r of road) dist = Math.min(dist, Math.abs(r[0] - gx) + Math.abs(r[1] - gy));
      free.push({ gx, gy, inner: inside(gx, gy), dist });
    }
  }

  // Landmark: interior free cell farthest from the road
  let landmark = null;
  for (const f of free) {
    if (!f.inner) continue;
    if (!landmark || f.dist > landmark.dist) landmark = f;
  }
  if (!landmark) landmark = { gx: Math.round((minX + maxX) / 2), gy: Math.round((minY + maxY) / 2), dist: 0 };

  const seed = mapId.length * 97 + mapId.charCodeAt(0);
  const decor = [];
  for (const f of free) {
    if (Math.abs(f.gx - landmark.gx) <= 1 && Math.abs(f.gy - landmark.gy) <= 1) continue;
    const r = hash2(f.gx, f.gy, seed);
    const r2 = hash2(f.gy, f.gx, seed + 7);
    const edge = f.gx === minX || f.gx === maxX || f.gy === minY || f.gy === maxY;
    if (edge && r < 0.55) continue;
    if (r < 0.42) decor.push({ gx: f.gx, gy: f.gy, kind: 'tree', v: r2 });
    else if (r < 0.52) decor.push({ gx: f.gx, gy: f.gy, kind: f.inner ? 'flower' : 'bush', v: r2 });
    else if (r < 0.58 && f.inner) decor.push({ gx: f.gx, gy: f.gy, kind: 'pond', v: r2 });
    else if (r < 0.64 && !f.inner && f.dist >= 2) decor.push({ gx: f.gx, gy: f.gy, kind: 'npchouse', v: r2 });
  }

  const layout = { road, lots, roadSet, lotSet, minX, maxX, minY, maxY, landmark, decor, free };
  cache[key] = layout;
  return layout;
}
