// The island: ground heights, roads, buildings, trees, props. x is east, z is south, y is up, units are metres.
const World = (() => {
const SIZE = 4500, N = 500, RIM = 1700, CELL = SIZE / N, HALF = SIZE / 2, PI = Math.PI;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); /* also falls when a > b */ return k * k * (3 - 2 * k); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---- flat areas and natural ground
// where each district was moved to: race track, airport, stunt park, harbour
const TR = [-475, 600], AP = [-265, -450], SP = [180, -760], HB = [0, 685];
const PADS = [ // x, z, half width, half depth, height
  { n: 'City', x: 0, z: 0, w: 440, d: 350, h: 9 },
  { n: 'Track', x: -780, z: 900, w: 225, d: 278, h: 6 },
  { n: 'Airport', x: -700, z: -1000, w: 345, d: 75, h: 7 },
  { n: 'Stunt', x: 120, z: -900, w: 124, d: 114, h: 8 },
  { n: 'Harbour', x: 60, z: 1535, w: 120, d: 85, h: 5 },
];
const MT = { x: 850, z: -780, r: 540, h: 150 }, DS = { x: 950, z: 850, k: 1.4 }, LAKE = { x: -800, z: -150, r: 150 };
const dune = (x, z) => Math.hypot((x - DS.x) * .85, z - DS.z) / DS.k; // under 360: desert
// the city: streets on a grid, blocks between them. use: 0 buildings, 1 park, 2 open car park, 3 garage yard
const CITY = { xs: [-420, -280, -140, 0, 140, 280, 420], zs: [-330, -220, -110, 0, 110, 220, 330], w: v => v ? 6 : 8, h: 9, use: (i, j) => i === 2 && j === 3 ? 1 : i === 3 && j === 3 ? 2 : i === 4 && j === 1 ? 3 : i === 0 && j === 5 ? 1 : i === 5 && j === 0 ? 2 : 0, blocks: [] };
for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x0 = CITY.xs[i] + CITY.w(CITY.xs[i]), x1 = CITY.xs[i + 1] - CITY.w(CITY.xs[i + 1]), z0 = CITY.zs[j] + CITY.w(CITY.zs[j]), z1 = CITY.zs[j + 1] - CITY.w(CITY.zs[j + 1]); CITY.blocks.push({ i, j, use: CITY.use(i, j), x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: (x1 - x0) / 2, d: (z1 - z0) / 2 }); }
const inCity = (x, z, m = 8) => Math.abs(x) < 420 + m && Math.abs(z) < 330 + m;
const blockAt = (x, z) => { if (!inCity(x, z, 0)) return null; const b = CITY.blocks[Math.min(5, (x + 420) / 140 | 0) * 6 + Math.min(5, (z + 330) / 110 | 0)]; return Math.abs(x - b.x) < b.w && Math.abs(z - b.z) < b.d ? b : null; };
const wob = a => 28 * Math.sin(3 * a + 1) + 16 * Math.sin(5 * a);
// crags: sharp ridges and gullies from folded noise
const lat = (i, j) => { const t = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return t - Math.floor(t); }, vnoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (lat(i, j) * (1 - u) + lat(i + 1, j) * u) * (1 - v) + (lat(i, j + 1) * (1 - u) + lat(i + 1, j + 1) * u) * v; };
const crag = (x, z) => { let s = 0, k = 1, w = 1; for (let o = 0; o < 4; o++) { const r = 1 - Math.abs(2 * vnoise(x * k + o * 17.3, z * k - o * 9.1) - 1); s += r * r * w; x += z * .31; w *= .5; k *= 2.07; } return s / 1.875; };
const bump = (x, z) => 1.1 * Math.sin(x * .061 + 2 * Math.sin(z * .023)) * Math.sin(z * .053 + 1.7 * Math.sin(x * .031)) + .55 * Math.sin(x * .13 + z * .07) * Math.sin(z * .15 - x * .05);
// The coast is ragged: capes in the south-east and north-east, deep bays between them. [bearing, distance of the coast road]
const COAST = [[0, 1540], [.25, 1500], [.42, 1700], [.6, 1960], [.76, 2080], [.93, 1880], [1.1, 1500], [1.25, 1330], [1.4, 1480], [1.52, 1760], [1.62, 1770], [1.75, 1560], [1.9, 1320], [2.05, 1360], [2.2, 1640], [2.35, 1730], [2.5, 1700], [3.1, 1700], [3.26, 1590], [3.45, 1370], [3.6, 1430], [3.78, 1720], [3.95, 1840], [4.1, 1700], [4.28, 1370], [4.45, 1250], [4.62, 1290], [4.75, 1390], [4.92, 1380], [5.08, 1370], [5.25, 1640], [5.42, 1960], [5.6, 2080], [5.78, 1900], [5.98, 1620], [6.14, 1520]];
const CM = 1440, rimT = (() => { const at = a => { let i = 0; COAST.forEach((c, k) => { if (c[0] <= a) i = k; }); const p = COAST[i], q = COAST[i + 1] || [2 * PI, COAST[0][1]]; return lp(p[1], q[1], (a - p[0]) / (q[0] - p[0])); }; let T = Array.from({ length: CM }, (_, i) => at(i / CM * 2 * PI)); for (let n = 0; n < 260; n++) T = T.map((v, i) => (T[(i + CM - 1) % CM] + 2 * v + T[(i + 1) % CM]) / 4); return T; })();
const rimR = a => { const u = ((a / (2 * PI) % 1 + 1) % 1) * CM, i = u | 0, k = u - i, P = q => rimT[(i + q + CM) % CM], a0 = P(-1), b = P(0), c = P(1), d = P(2); return b + .5 * k * (c - a0 + k * (2 * a0 - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a0))); };
const square = a => { const r = rimR(a), d = (rimR(a + .004) - rimR(a - .004)) / .008 / r; return 1 / Math.sqrt(1 + d * d); }; // turns a distance along the bearing into the distance straight to the coast
const ISLETS = [[1.27, 1800, 95, 16], [1.13, 1930, 60, 10], [1.88, 1760, 80, 13], [3.45, 1800, 100, 18], [3.56, 1960, 55, 9], [4.45, 1690, 85, 15], [4.62, 1850, 110, 21], [4.3, 1880, 50, 9], [6.2, 1940, 90, 15], [.1, 2010, 60, 10]].map(([a, r, w, h]) => ({ x: Math.cos(a) * r, z: Math.sin(a) * r, w, h }));
 // the coast road's distance from the middle of the island
// the seaside town climbs a slope behind the coast road, between two bearings. inTown is 1 inside it
const TOWN = { a0: 2.55, a1: 3.05, am: 2.8, off: [85, 150, 215, 280] };
const bearing = (x, z) => { const a = Math.atan2(z, x); return a < 0 ? a + 2 * PI : a; };
const inTown = (x, z, m = 0) => { const a = bearing(x, z), D = rimR(a) - Math.hypot(x, z), e = m / 900; return a > TOWN.a0 - .045 - e && a < TOWN.a1 + .045 + e && D > 20 - m && D < 318 + m; };
function natural(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x);
  let h = 7 + 3 * Math.sin(x / 130) * Math.cos(z / 150) + 2 * Math.sin((x + z) / 90);
  const m = Math.hypot(x - MT.x, z - MT.z); if (m < MT.r) h += MT.h * (.5 + .5 * Math.cos(PI * m / MT.r));
  { const b = bearing(x, z), D = rimR(b) - r, k = sm(2.36, 2.5, b) * sm(3.24, 3.1, b) * sm(470, 325, D); if (k > 0) h = lp(h, 5.2 + Math.max(0, D - 58) * .088, k); }
  for (const p of PADS) { const d = Math.hypot(Math.max(0, Math.abs(x - p.x) - p.w), Math.max(0, Math.abs(z - p.z) - p.d)); h = lp(p.h, h, sm(0, 90, d)); }
  h = lp(h, -5, sm(168, 118, Math.hypot(x - LAKE.x, z - LAKE.z)));
  if (r > 1200) { const b = bearing(x, z), D = (r - rimR(b)) * square(b), n = 24 * Math.sin(x / 61 + 2 * Math.sin(z / 97)) + 20 * Math.sin(z / 43 + x / 120) + 9 * Math.sin(x / 19 - z / 23); h = lp(h, -14, sm(62 + n, 262 + n, D));
    for (const o of ISLETS) { const d = Math.hypot(x - o.x, z - o.z) * (1 + .22 * Math.sin(Math.atan2(z - o.z, x - o.x) * 3 + o.x)); if (d < o.w * 1.5) h = Math.max(h, lp(o.h, -14, sm(o.w * .25, o.w * 1.5, d))); } }
  return h;
}

// ---- roads
const ring = (a, off = 0) => { const r = rimR(a) - off; return [Math.cos(a) * r, Math.sin(a) * r]; };
const spiral = k => { const a = PI / 2 + .3 - k * PI * 2 * 2.4, r = lp(444, 40, k) + Math.sin(k * 42) * 12 * (1 - k); return [MT.x + Math.cos(a) * r, MT.z + Math.sin(a) * r]; };
const desert = a => { const r = 195 + 30 * Math.sin(3 * a) + 18 * Math.sin(2 * a + 1); return [DS.x + Math.cos(a) * r * 1.15 * DS.k, DS.z + Math.sin(a) * r * DS.k]; };
const line = (f, n) => Array.from({ length: n }, (_, i) => f(i / n));
const mv = (o, l) => l.map(p => [p[0] + o[0], p[1] + o[1]]);
const raw = [
  { w: 9, closed: 1, p: line(k => ring(k * 2 * PI), 220) },
  { w: 7, p: line(k => spiral(k * 100 / 99), 100) },
  { w: 7, closed: 1, p: line(k => desert(k * 2 * PI), 48) },
  { w: 7, closed: 1, n: 'lake', p: line(k => { const a = k * 2 * PI, q = 212 + 16 * Math.sin(3 * a) + 9 * Math.sin(5 * a + 1); return [LAKE.x + Math.cos(a) * q, LAKE.z + Math.sin(a) * q]; }, 40) },
  // every place has its own road out of the city, and most have a second way out to the coast
  { w: 7, to: 'track', p: [[-280, 330], [-330, 430], [-520, 500], [-760, 520], [-915, 570], [-961, 670], [-965, 795]] },
  { w: 7, to: 'harbour', p: [[0, 330], [14, 480], [-30, 760], [70, 1080], [60, 1300], [60, 1465]] },
  { w: 7, to: 'sand', p: [[420, 330], [500, 420], [570, 600], desert(PI)] },
  { w: 7, to: 'hill', p: [[420, -330], [530, -334], [640, -348], spiral(0), spiral(.012)] },
  { w: 7, to: 'stunt', p: [[140, -330], [132, -440], [70, -610], [112, -740], [120, -795]] },
  { w: 7, to: 'run', p: [[-280, -330], [-330, -480], [-520, -620], [-600, -760], [-615, -860], [-615, -950]] },
  { w: 9, to: 'high', p: [[420, 0], [640, 6], [900, -6], [1200, 0], [1380, 6], ring(0)] },
  { w: 7, to: 'lake', p: [[-420, -110], [-500, -122], [LAKE.x + 216, LAKE.z + 4]] },
  { w: 7, p: [[60, 1615], [62, 1660], ring(PI / 2 - .036)] },
  { w: 7, p: [desert(0), [1440, 800], ring(.45)] },
  { w: 7, p: [[-1035, -1000], [-1095, -996], ring(PI + .7)] },
  { w: 7, p: [[LAKE.x - 208, LAKE.z - 4], [-1250, -190], ring(PI + .12)] },
  { w: 8, closed: 1, track: 1, p: mv(TR, [[-455, 330], [-455, 230], [-455, 130], [-420, 75], [-350, 70], [-310, 120], [-330, 190], [-300, 240], [-220, 230], [-190, 160], [-200, 90], [-150, 60], [-108, 100], [-112, 220], [-130, 330], [-190, 372], [-270, 340], [-340, 350], [-360, 410], [-310, 460], [-200, 450], [-142, 482], [-155, 530], [-230, 550], [-400, 545], [-455, 480]]) },
];
// town streets: terraces along the slope, and lanes straight down it to the railway and the sea
for (const o of TOWN.off) raw.push({ w: 5.5, town: 1, p: line(k => ring(lp(TOWN.a0, TOWN.a1, k * 24 / 23), o), 24) });
for (const [a, o] of [[2.55, 0], [2.675, 85], [2.8, 0], [2.925, 85], [3.05, 0]]) { const p = line(k => ring(a, lp(o, 280, k * 11 / 10)), 11); if (a === TOWN.am) p.push(ring(a, 340), [-1080, 400], [-820, 270], [-560, 130], [-420, 110]); raw.push({ w: 5.5, town: 1, lane: 1, p }); }
for (const x of CITY.xs) raw.push({ w: CITY.w(x), city: 1, p: [[x, -330], [x, 0], [x, 330]] });
for (const z of CITY.zs) raw.push({ w: CITY.w(z), city: 2, p: [[-420, z], [0, z], [420, z]] });
// the ford: a shallow track straight through the lake, wheels in the water
const lakeR = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z);
raw.push({ w: 7, ford: 1, n: 'ford', p: [[LAKE.x + 206, LAKE.z + 3], [LAKE.x + 150, LAKE.z + 14], [LAKE.x + 60, LAKE.z - 14], [LAKE.x - 40, LAKE.z + 20], [LAKE.x - 140, LAKE.z - 6], [LAKE.x - 203, LAKE.z - 4]] });
const TRACK = raw.findIndex(r => r.track), path = (r, ri) => {
  const cu = new THREE.CatmullRomCurve3(r.p.map(q => new THREE.Vector3(q[0], 0, q[1])), !!r.closed, 'centripetal');
  cu.arcLengthDivisions = r.p.length * 12;
  const len = cu.getLength(), n = Math.round(len / 4), pts = [];
  for (let i = 0; i <= n; i++) { const v = cu.getPointAt(i / n), t = cu.getTangentAt(i / n); pts.push({ x: v.x, z: v.z, tx: t.x, tz: t.z, w: r.w, r: ri, s: i / n * len }); }
  return { ...r, len, pts };
};
const roads = raw.map(path), rail = path({ w: 4, closed: 1, p: line(k => ring(k * 2 * PI, 40), 720) }, -1);

const LOTS = [{ x: -700, z: -1000, w: 345, d: 24 }, { x: -715, z: -950, w: 110, d: 28 }, { x: -965, z: 900, w: 28, d: 110 }, { x: 120, z: -900, w: 118, d: 108 }, { x: 60, z: 1535, w: 112, d: 78 }, { x: MT.x, z: MT.z, w: 34, d: 34 }];
// ---- ground grid: natural height, levelled beside roads
const V = N + 1, H = new Float32Array(V * V), RD = new Float32Array(V * V).fill(1e9), RH = new Float32Array(V * V);
const vi = (i, j) => j * V + i;
const hash = new Map(), HC = 24, key = (x, z) => Math.floor(x / HC) * 4096 + Math.floor(z / HC);
// the long lane runs from the top of the town down to the city in one even slope
{ const r = roads.find(q => q.lane && q.p.length > 11), P = r.pts, i0 = P.findIndex(p => rimR(bearing(p.x, p.z)) - Math.hypot(p.x, p.z) > 296), a = P[i0], b = P[P.length - 1], ha = natural(a.x, a.z), hb = natural(b.x, b.z); for (let i = i0; i < P.length; i++) P[i].h = lp(ha, hb, (P[i].s - a.s) / (b.s - a.s)); }
for (const p of roads.find(r => r.ford).pts) p.h = lp(-.42, Math.max(3, natural(LAKE.x + Math.sign(p.x - LAKE.x) * 206, p.z)), sm(126, 192, lakeR(p.x, p.z)));
for (const r of [...roads, rail]) for (const p of r.pts) {
  const h = p.h ?? Math.max(3, natural(p.x, p.z)), k = key(p.x, p.z); if (r !== rail) { if (!hash.has(k)) hash.set(k, []); hash.get(k).push(p); }
  const ci = Math.round((p.x + HALF) / CELL), cj = Math.round((p.z + HALF) / CELL);
  for (let j = cj - 7; j <= cj + 7; j++) for (let i = ci - 7; i <= ci + 7; i++) if (i >= 0 && j >= 0 && i < V && j < V) {
    const d = Math.hypot(i * CELL - HALF - p.x, j * CELL - HALF - p.z) - p.w; if (d < RD[vi(i, j)]) { RD[vi(i, j)] = d; RH[vi(i, j)] = h; }
  }
}
for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const x = i * CELL - HALF, z = j * CELL - HALF, q = vi(i, j); const pad = PADS.reduce((m, p) => Math.min(m, Math.hypot(Math.max(0, Math.abs(x - p.x) - p.w), Math.max(0, Math.abs(z - p.z) - p.d))), 1e9), open = sm(10, 50, pad) * sm(135, 190, lakeR(x, z)); H[q] = lp(RH[q], natural(x, z) + bump(x, z) * 1.3 * open, sm(12, 46, RD[q])) + (m => m < MT.r ? (crag(x / 120, z / 120) - .36) * 62 * sm(MT.r, 300, m) * sm(36, 92, RD[q]) * open * LOTS.reduce((k, p) => k * sm(8, 60, Math.hypot(Math.max(0, Math.abs(x - p.x) - p.w), Math.max(0, Math.abs(z - p.z) - p.d))), 1) : 0)(Math.hypot(x - MT.x, z - MT.z)) + open * 1.1 * sm(11, 19, RD[q]) * sm(38, 22, RD[q]) * (.5 + .5 * Math.sin(x * .03 + z * .041)); }
function grid(x, z) { // exactly the drawn triangles
  const u = cl((x + HALF) / CELL, 0, N - .001), v = cl((z + HALF) / CELL, 0, N - .001), i = u | 0, j = v | 0, a = u - i, b = v - j;
  const h00 = H[vi(i, j)], h10 = H[vi(i + 1, j)], h01 = H[vi(i, j + 1)], h11 = H[vi(i + 1, j + 1)];
  return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}
function nearRoad(x, z, reach = 1, skip) {
  let best = null, bd = 1e9; const ci = Math.floor(x / HC), cj = Math.floor(z / HC);
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) for (const p of hash.get((ci + i) * 4096 + cj + j) || []) { if (p.r === skip) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
  return best && { p: best, d: bd };
}
const onRail = (x, z, m) => { const a = bearing(x, z); return Math.abs(rimR(a) - 40 - Math.hypot(x, z)) * square(a) < m; };
// the railway stands on a low bank, so a car rises and drops as it crosses; the rails themselves are two hard edges
const railD = (x, z) => { const r = Math.hypot(x, z); if (r < 1200) return 99; const a = bearing(x, z), d = rimR(a) - 40 - r; return Math.abs(d) > 90 ? 99 : d * square(a); };
const mound = (x, z) => { const d = Math.abs(railD(x, z)); return d > 6 ? 0 : .3 * sm(6, 2.1, d); };
const rough = (x, z, road) => { const d = Math.abs(railD(x, z)); if (d < 2.4) { const e = Math.abs(d - .54); return e < .22 ? .075 : d > 1.9 ? .03 : 0; } return road ? .004 * Math.sin(x * 3.1 + z * 2.3) : .035 * Math.sin(x * 1.7 + 2 * Math.sin(z * .6)) * Math.sin(z * 1.9 + x * .4) + .022 * Math.sin(x * 4.3 - z * 3.7); };
const inRect = (p, x, z, m = 0) => Math.abs(x - p.x) < p.w + m && Math.abs(z - p.z) < p.d + m;
// how far the drawn surface lies above the bare ground, less the squash of the tyre
const skin = (x, z) => { if (inCity(x, z)) return blockAt(x, z) ? -.012 : .108; if (LOTS.some(p => inRect(p, x, z))) return .155; const n = nearRoad(x, z); if (n && n.d < n.p.w + .4) { const r = roads[n.p.r]; return r?.ford ? 0 : r?.lane ? .115 : .088; } return -.02; };
const onRoad = (x, z) => { if (inCity(x, z)) { const b = blockAt(x, z); return !b || b.use !== 1; } return LOTS.some(p => inRect(p, x, z)) || (n => !!n && n.d < n.p.w + .8)(nearRoad(x, z)); };

// where roads meet the railway: place, road direction, half width, distance along the rails
const crossings = []; for (const r of roads) { let best = null; for (const p of r.pts) for (const q of rail.pts) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < 3 && (!best || d < best.d)) best = { d, x: q.x, z: q.z, tx: p.tx, tz: p.tz, w: r.w, s: q.s, road: r }; } if (best) crossings.push(best); }

// ---- ramps, heading a over length l. up: a wedge, kick: a curved jump, table: up, flat and down, wave: a row of humps
const RAMPS = [[-865, -1000, PI / 2], [-565, -1000, -PI / 2], [115, 1575, -PI / 2], [1230, 1010, -2.4], [680, 1010, 2.3]].map(([x, z, a]) => ({ x, z, a, l: 13, w: 4, h: 2.8, k: 'up' }));
RAMPS.push(...[{ x: -92, z: -222, a: PI / 2, l: 20, w: 6, h: 5, k: 'kick' }, { x: 2, z: -222, a: -PI / 2, l: 24, w: 7, h: 4.4, k: 'up' }, // over the row of buses
  { x: -128, z: -168, a: PI / 2, l: 42, w: 6, h: 11, k: 'kick' }, // the big one
  { x: -60, z: -62, a: PI / 2, l: 46, w: 7, h: 4, k: 'table' }, { x: 34, z: -128, a: 0, l: 64, w: 6, h: 1.3, k: 'wave' },
  { x: 8, z: -128, a: PI, l: 13, w: 5, h: 3, k: 'up' }, { x: -160, z: -88, a: 0, l: 15, w: 5, h: 3.4, k: 'kick' }].map(q => ({ ...q, x: q.x + SP[0], z: q.z + SP[1] })));
const shape = (k, u) => k === 'up' ? u : k === 'kick' ? u * u * .8 + u * .2 : k === 'table' ? cl(Math.min(u, 1 - u) * 3.4) : .5 - .5 * Math.cos(u * 2 * PI * 5);
const HOOPS = [[-42, 17, -222, PI / 2], [-62, 27, -168, PI / 2], [-60, 17.5, -62, PI / 2], [8, 15.5, -150, 0]].map(([x, y, z, a]) => ({ x: x + SP[0], y, z: z + SP[1], a, r: 4.6 }));
const base = (x, z) => { let h = grid(x, z) + mound(x, z); const b = blockAt(x, z); if (b && b.use !== 2) h += .15; return h; };
function ground(x, z) {
  let h = base(x, z);
  for (const r of RAMPS) { const dx = x - r.x, dz = z - r.z; if (dx > 36 || dx < -36 || dz > 36 || dz < -36) continue; const f = dx * Math.sin(r.a) + dz * Math.cos(r.a), s = dx * Math.cos(r.a) - dz * Math.sin(r.a); if (Math.abs(f) < r.l / 2 && Math.abs(s) < r.w) h += shape(r.k, f / r.l + .5) * r.h; }
  return h;
}

// ---- things to hit
const solid = new Map(), SC = 40;
function addSolid(o) { const e = o.r || 0, t = o.a ? Math.hypot(o.w, o.d) : 0, w = Math.max(t, o.w || 0) + e, d = Math.max(t, o.d || 0) + e; if (o.a) { o.sn = Math.sin(o.a); o.cs = Math.cos(o.a); } for (let i = Math.floor((o.x - w) / SC); i <= Math.floor((o.x + w) / SC); i++) for (let j = Math.floor((o.z - d) / SC); j <= Math.floor((o.z + d) / SC); j++) { const k = i * 4096 + j; if (!solid.has(k)) solid.set(k, []); solid.get(k).push(o); } }
function solids(x, z) { const out = new Set(), i = Math.floor(x / SC), j = Math.floor(z / SC); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const o of solid.get((i + a) * 4096 + j + b) || []) out.add(o); return out; }

// ---- drawing helpers
// these pictures are kept in ordinary memory: a browser empties canvases kept on the graphics card when the card resets, and roads and leaves would vanish
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true }), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.encoding = THREE.sRGBEncoding; return t; };
class Geo { // collects coloured, textured quads into one mesh
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(v, n, uv, col) { const b = this.p.length / 3; for (let k = 0; k < 4; k++) { this.p.push(...v[k]); this.n.push(...n); this.u.push(...uv[k]); this.c.push(col.r, col.g, col.b); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  box(x, y, z, w, h, d, col, o = {}) { // centre x,z; base y; half w,d; o.a turns it, o.t is texture metres per tile
    const co = new THREE.Color(col), t = o.t || 0, s = Math.sin(o.a || 0), c = Math.cos(o.a || 0), P = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c], D = (a, b, e) => [a * c + e * s, b, -a * s + e * c];
    const U = (l, g) => t ? [[0, 0], [Math.round(l / t) / 4, 0], [Math.round(l / t) / 4, Math.round(g / t) / 4], [0, Math.round(g / t) / 4]] : [[0, 0], [0, 0], [0, 0], [0, 0]];
    this.quad([P(-w, 0, d), P(w, 0, d), P(w, h, d), P(-w, h, d)], D(0, 0, 1), U(2 * w, h), co); this.quad([P(w, 0, -d), P(-w, 0, -d), P(-w, h, -d), P(w, h, -d)], D(0, 0, -1), U(2 * w, h), co);
    this.quad([P(w, 0, d), P(w, 0, -d), P(w, h, -d), P(w, h, d)], D(1, 0, 0), U(2 * d, h), co); this.quad([P(-w, 0, -d), P(-w, 0, d), P(-w, h, d), P(-w, h, -d)], D(-1, 0, 0), U(2 * d, h), co);
    if (!o.noTop) this.quad([P(-w, h, d), P(w, h, d), P(w, h, -d), P(-w, h, -d)], [0, 1, 0], U(0, 0), co);
  }
  mesh(mat) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; return m; }
}
const lam = (o, kind) => Gfx.std(o, kind);

// a surface drawn three times at once: colour, height (turned into a normal map) and roughness + metal
function surface(w, h, draw, depth = 2.2) {
  const C = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); }), [a, b, m] = C;
  // put(x, y, w, h, colour, height 0..1, roughness, metal); null leaves that layer alone
  const put = (x, y, e, f, col, hi, ro, me = 0) => { if (col) { a.fillStyle = col; a.fillRect(x, y, e, f); } if (hi != null) { b.fillStyle = `rgb(${hi * 255 | 0},0,0)`; b.fillRect(x, y, e, f); } if (ro != null) { m.fillStyle = `rgb(0,${ro * 255 | 0},${me * 255 | 0})`; m.fillRect(x, y, e, f); } };
  draw(put, a, b, m); const d = b.getImageData(0, 0, w, h), s = d.data, H = new Float32Array(w * h); for (let i = 0; i < H.length; i++) H[i] = s[i * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const g = (i, j) => H[((j + h) % h) * w + (i + w) % w], dx = (g(x - 1, y) - g(x + 1, y)) * depth, dy = (g(x, y + 1) - g(x, y - 1)) * depth, l = Math.hypot(dx, dy, 1), k = (y * w + x) * 4; s[k] = 127.5 + 127.5 * dx / l; s[k + 1] = 127.5 + 127.5 * dy / l; s[k + 2] = H[y * w + x] * 255; s[k + 3] = 255; } b.putImageData(d, 0, 0); // blue holds the height: the shader works the third part of the normal out by itself
  // ambient occlusion: how far each point lies below its surroundings, in the red part of the roughness picture
  { const blur = (A, n, m, st, ot) => { const o = new Float32Array(A.length), r = 5; for (let j = 0; j < m; j++) { let q = 0; for (let i = -r; i <= r; i++) q += A[j * ot + (i + n) % n * st]; for (let i = 0; i < n; i++) { o[j * ot + i * st] = q / (2 * r + 1); q += A[j * ot + (i + r + 1) % n * st] - A[j * ot + (i - r + n) % n * st]; } } return o; }, B = blur(blur(H, w, h, 1, w), h, w, w, 1), q = m.getImageData(0, 0, w, h); for (let i = 0; i < H.length; i++) { q.data[i * 4] = 255 * Math.max(.25, 1 - Math.max(0, B[i] - H[i]) * 2.2); q.data[i * 4 + 3] = 255; } m.putImageData(q, 0, 0); }
  const [map, normalMap, rm] = C.map((c, i) => { const t = new THREE.CanvasTexture(c.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (!i) t.encoding = THREE.sRGBEncoding; return t; }); return { map, normalMap, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 };
}
let seed2 = 99; const rn2 = () => (seed2 = (seed2 * 48271) % 2147483647) / 2147483647; // for details, so that they never move the island about
const mergeG = list => { const P = [], N = [], T = [], C = []; for (let [g, c = '#fff'] of list) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, k = new THREE.Color(c); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); T.push(...g.attributes.uv.array); for (let i = 0; i < n; i++) C.push(k.r, k.g, k.b); } const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g; };

function build(scene) {
  const ctxLake = [];
  const night = []; // materials that light up after dark
  // ground, in chunks so that what is behind you is skipped
  const C = { sea: '#8f7f5c', sand: '#8f7a55', grass: '#59623a', dark: '#3d4a2b', dune: '#8a6a48', rock: '#7a6a5a', soil: '#5f5436', high: '#86745f', yard: '#8f8468' }; for (const k in C) C[k] = new THREE.Color(C[k]);
  const FIELD = ['#6e6236', '#56642f', '#5e5034', '#746838'].map(c => new THREE.Color(c)), col = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3), q = new THREE.Color();
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const k = vi(i, j), x = i * CELL - HALF, z = j * CELL - HALF, h = H[k], dx = (H[vi(Math.min(N, i + 1), j)] - H[vi(Math.max(0, i - 1), j)]) / (2 * CELL), dz = (H[vi(i, Math.min(N, j + 1))] - H[vi(i, Math.max(0, j - 1))]) / (2 * CELL), l = Math.hypot(dx, 1, dz);
    nor.set([-dx / l, 1 / l, -dz / l], k * 3);
    q.copy(C.grass).lerp(C.dark, sm(-.4, .8, Math.sin(x / 70) * Math.cos(z / 60) + sm(30, 80, h)));
    { const u = Math.floor(x / 130 + .3 * Math.sin(z / 210)), v = Math.floor(z / 100), t = Math.abs(Math.sin(u * 12.99 + v * 78.23) * 43758.5) % 1; if (t < .42 && h < 24 && Math.hypot(x, z) < 1500) q.lerp(FIELD[t * 9.5 | 0], .7); } // farm fields
    q.lerp(C.dune, 1 - sm(300, 420, dune(x, z))); q.lerp(C.high, sm(105, 145, h)); q.lerp(C.rock, sm(.32, .55, Math.hypot(dx, dz)));
    if (inTown(x, z)) q.lerp(C.yard, .45 + .35 * Math.sin(x * .09) * Math.sin(z * .11));
    q.lerp(rimR(bearing(x, z)) - Math.hypot(x, z) < 190 || lakeR(x, z) < 260 || dune(x, z) < 420 ? C.sand : C.soil, 1 - sm(2.2, 4.5, h)); /* pale sand only by the water; low land inside the island is dry earth */ q.lerp(C.sea, 1 - sm(-3, 0, h)); q.multiplyScalar(.96 + .07 * rnd()); col.set([q.r, q.g, q.b], k * 3);
  }
  const gm = lam({ vertexColors: true, roughness: .96 }, 'land'), CH = 25;
  for (let cj = 0; cj < N; cj += CH) for (let ci = 0; ci < N; ci += CH) {
    const p = [], n = [], c = [], id = []; let top = -99;
    for (let j = cj; j <= cj + CH; j++) for (let i = ci; i <= ci + CH; i++) { const k = vi(i, j); p.push(i * CELL - HALF, H[k], j * CELL - HALF); n.push(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]); c.push(col[k * 3], col[k * 3 + 1], col[k * 3 + 2]); top = Math.max(top, H[k]); }
    if (top < -8) continue;
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { const a = j * (CH + 1) + i, b = a + 1, d = a + CH + 1; id.push(a, d, b, b, d, d + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id);
    const m = new THREE.Mesh(g, gm); m.receiveShadow = true; scene.add(m);
  }
  const sea = new THREE.Mesh(new THREE.CircleGeometry(6400, 48), lam({ color: '#0d4a5c', roughness: .07, metalness: .1 }, 'sea')); sea.rotation.x = -PI / 2; scene.add(sea);
  // depth of the water everywhere, for foam, caustics and waves; and the patch of moving water around you, finest in the middle
  { const d = new Uint8Array(V * V * 4); for (let i = 0; i < V * V; i++) { const x = i % V * CELL - HALF, z = (i / V | 0) * CELL - HALF, g = RD[i] < 0 ? [.09, .09, .095] : inCity(x, z, 14) ? [.17, .165, .155] : H[i] < -.3 ? [.03, .06, .065] : [col[i * 3], col[i * 3 + 1], col[i * 3 + 2]]; d.set([...g.map(v => Math.sqrt(cl(v)) * 255), cl((H[i] + 20) / 200) * 255], i * 4); } const t = new THREE.DataTexture(d, V, V); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; Gfx.U.uAlb.value = t; } // colour and height of the land, for light thrown back up
  { const d = new Uint8Array(V * V * 4); for (let i = 0; i < V * V; i++) d.set([cl((H[i] + 14) / 20) * 255, 0, 0, 255], i * 4); const t = new THREE.DataTexture(d, V, V); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; Gfx.U.uHM.value = t; }
  const wvG = new THREE.PlaneGeometry(2, 2, 116, 116).rotateX(-PI / 2); { const p = wvG.attributes.position, k = v => Math.sign(v) * Math.pow(Math.abs(v), 1.7) * 450; for (let i = 0; i < p.count; i++) p.setXYZ(i, k(p.getX(i)), 0, k(p.getZ(i))); wvG.computeBoundingSphere(); }
  const waves = new THREE.Mesh(wvG, lam({ color: '#0d4a5c', roughness: .07, metalness: .1, transparent: true }, 'waves')); waves.frustumCulled = false; waves.renderOrder = -1; scene.add(waves);
  { const n = 72, r = 184, p = [], d = [], id = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = LAKE.x - r + 2 * r * i / n, z = LAKE.z - r + 2 * r * j / n; p.push(x, .02, z); d.push(cl(.02 - grid(x, z), -2, 9)); if (i && j) { const b = j * (n + 1) + i, a = b - n - 1; if (Math.min(Math.hypot(x - LAKE.x, z - LAKE.z), Math.hypot(x - 2 * r / n - LAKE.x, z - 2 * r / n - LAKE.z)) < 182) id.push(a - 1, b - 1, a, a, b - 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('dep', new THREE.Float32BufferAttribute(d, 1)); g.setIndex(id); const m = new THREE.Mesh(g, lam({ color: '#fff', roughness: .06, transparent: true, depthWrite: true }, 'lake')); m.renderOrder = -1; m.receiveShadow = true; scene.add(m); ctxLake.push(m); }

  // roads laid on the ground
  const asphalt = '#575a5f', flat = (o) => lam({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .95, ...o }, 'road');
  const tar = (w, h, draw) => canvasTex(w * 2, h * 2, c => { c.scale(2, 2); c.fillStyle = asphalt; c.fillRect(0, 0, w, h); for (let i = 0; i < w * h / 34; i++) { c.fillStyle = i % 2 ? '#ffffff0b' : '#00000014'; c.fillRect(rn2() * w, rn2() * h, 2, 2); } for (const x of [.2, .34, .64, .79]) { const g = c.createLinearGradient(w * x - w * .07, 0, w * x + w * .07, 0); g.addColorStop(0, '#0000'); g.addColorStop(.5, '#0a0a1038'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(w * x - w * .07, 0, w * .14, h); }
    for (let i = 0; i < h / 90; i++) { c.strokeStyle = '#1c1d2088'; c.lineWidth = 1.2; c.beginPath(); let x = rn2() * w, y = rn2() * h; c.moveTo(x, y); for (let k = 0; k < 9; k++) c.lineTo(x += (rn2() - .5) * 22, y += (rn2() - .3) * 20); c.stroke(); } draw(c, w, h); });
  const worn = (c, x, y, w, h, col, n = .1) => { c.fillStyle = col; c.fillRect(x, y, w, h); c.fillStyle = asphalt; for (let i = 0; i < w * h * n / 5; i++) c.fillRect(x + rn2() * w, y + rn2() * h, 1 + rn2() * 3, 1 + rn2() * 5); };
  const patchOf = (c, x, y, w, h) => { c.fillStyle = '#3f424899'; c.fillRect(x, y, w, h); c.strokeStyle = '#26282caa'; c.lineWidth = 2; c.strokeRect(x, y, w, h); }, cover = (c, x, y, sy) => { c.save(); c.translate(x, y); c.scale(1, sy); for (const [q, r] of [['#8a8b88', 15], ['#2c2e31', 11]]) { c.fillStyle = q; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); } c.strokeStyle = '#5a5d60'; c.lineWidth = 1.5; for (const r of [4, 8]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } c.restore(); };
  const rtOpen = tar(256, 1024, (c, w, h) => { patchOf(c, 140, 610, 96, 190); patchOf(c, 0, 120, 256, 26); worn(c, 10, 0, 7, h, '#e4e0d2'); worn(c, w - 17, 0, 7, h, '#e4e0d2'); for (let k = 0; k < 4; k++) worn(c, w / 2 - 4, k * 256, 7, 140, '#f2bf2e'); });
  const rtTown = tar(256, 1024, (c, w, h) => { patchOf(c, 0, 300, 256, 30); patchOf(c, 135, 560, 90, 150); patchOf(c, 20, 820, 70, 60); cover(c, 176, 420, 1); cover(c, 80, 700, 1); cover(c, 196, 930, 1); worn(c, 12, 0, 8, h, '#ece9df', .16); worn(c, w - 20, 0, 8, h, '#ece9df', .16);
    c.save(); c.translate(128, 200); c.scale(1, 1.35); c.font = '62px L'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#d9a32a'; c.fillText('30', 0, 0); c.fillStyle = asphalt; for (let i = 0; i < 210; i++) c.fillRect(-45 + rn2() * 90, -34 + rn2() * 68, 3, 2); c.restore(); });
  const rtTrack = tar(256, 1024, (c, w, h) => { for (let i = 0; i < 26; i++) { c.strokeStyle = '#0a0a0c30'; c.lineWidth = 5; c.beginPath(); const x = 50 + rn2() * 156, y = rn2() * h; c.moveTo(x, y); c.quadraticCurveTo(x + (rn2() - .5) * 90, y + 90, x + (rn2() - .5) * 60, y + 200); c.stroke(); } worn(c, 4, 0, 7, h, '#f0eee6', .05); worn(c, w - 11, 0, 7, h, '#f0eee6', .05); });
  // close to the railway bank a road needs more cross-sections
  const fine = r => r.pts[0].r < 0 ? r.pts : r.pts.flatMap((p, i) => { const q = r.pts[i + 1]; if (!q || Math.abs(railD(p.x, p.z)) > 12) return [p]; return [0, 1, 2, 3, 4].map(k => ({ ...p, x: lp(p.x, q.x, k / 5), z: lp(p.z, q.z, k / 5), tx: lp(p.tx, q.tx, k / 5), tz: lp(p.tz, q.tz, k / 5), s: lp(p.s, q.s, k / 5) })); });
  // a strip of surface following a road from offset a to b across, one texture length every len metres
  const ribbon = (list, a, b, y, len, mat, keep) => { const pos = [], uv = [], id = [], CR = Math.max(1, Math.round(Math.abs(b(9) - a(9)) / 3)); for (const r of list) for (const sd of keep === 'both' ? [-1, 1] : [1]) { let live = false; fine(r).forEach((p, i) => { const ok = keep !== 'both' || (q => !q || q.d > q.p.w + .3)(nearRoad(p.x - p.tz * sd * (p.w + .5), p.z + p.tx * sd * (p.w + .5), 1, p.r)), b0 = pos.length / 3; for (let k = 0; k <= CR; k++) { const o = lp(a(p.w), b(p.w), k / CR) * sd, x = p.x - p.tz * o, z = p.z + p.tx * o; pos.push(x, grid(x, z) + mound(x, z) + y, z); uv.push(k / CR, p.s / len); if (i && k && ok && live) { const e = b0 + k, f = e - CR - 1; sd > 0 ? id.push(f - 1, f, e - 1, f, e, e - 1) : id.push(f, f - 1, e - 1, f, e - 1, e); } } live = ok; }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m; };
  const L0 = w => -w, L1 = w => w, two = o => flat({ side: THREE.DoubleSide, ...o });
  ribbon(roads.filter(r => !r.town && !r.track && !r.city && !r.ford), L0, L1, .1, 56, two({ map: rtOpen })); ribbon(roads.filter(r => r.town && !r.lane), L0, L1, .1, 48, two({ map: rtTown })); ribbon(roads.filter(r => r.lane), L0, L1, .13, 48, two({ map: rtTown })); ribbon([roads[TRACK]], L0, L1, .11, 60, two({ map: rtTrack, roughness: .74 }));
  // the ford's bed: pebbles, packed by wheels
  { const n0 = scene.children.length; ribbon(roads.filter(r => r.ford), L0, L1, .1, 14, lam({ color: '#e8dfd0', side: THREE.DoubleSide, ...surface(256, 256, put => { put(0, 0, 256, 256, '#b09a74', .2, .95); for (let i = 0; i < 9000; i++) { const t = rn2(), g = 135 + t * 85, w = 1 + rn2() * 3.4; put(rn2() * 256, rn2() * 256, w, w * .8, `rgb(${g | 0},${g * .87 | 0},${g * .68 | 0})`, .3 + t * .6, .6 + rn2() * .35); } }, 2.4) }, 'ground')); ctxLake.push(...scene.children.slice(n0)); }
  const rtCity = tar(256, 1024, (c, w, h) => { patchOf(c, 24, 200, 80, 130); patchOf(c, 150, 640, 84, 90); cover(c, 90, 520, 1); cover(c, 180, 860, 1); worn(c, w / 2 - 6, 0, 4, h, '#e9e5d8', .12); worn(c, w / 2 + 3, 0, 4, h, '#e9e5d8', .12); worn(c, 14, 0, 4, h, '#d9b43a', .2); worn(c, w - 18, 0, 4, h, '#d9b43a', .2); });
  for (const k of [1, 2]) ribbon(roads.filter(r => r.city === k), L0, L1, .1 + k * .012, 44, two({ map: rtCity, roughness: .86 }));
  const gutter = surface(128, 256, put => { put(0, 0, 128, 256, '#a9a59b', .7, .85); for (let i = 0; i < 900; i++) put(rn2() * 128, rn2() * 256, 3, 3, i % 2 ? '#00000014' : '#ffffff18', .6 + rn2() * .15, null); put(0, 0, 16, 256, '#8d8a82', .95, .8); for (let k = 0; k < 4; k++) { put(0, k * 64, 128, 3, '#55534e', .2, .95); if (k % 2) put(40, k * 64 + 12, 60, 40, '#6d6b66', .5, .7); } });
  ribbon(roads.filter(r => r.town), w => w - .05, w => w + 1.7, .16, 10, two({ ...gutter }), 'both');
  const curb = canvasTex(32, 128, c => { for (let k = 0; k < 2; k++) { c.fillStyle = k ? '#e9e6de' : '#b3261f'; c.fillRect(0, k * 64, 32, 64); } for (let i = 0; i < 260; i++) { c.fillStyle = '#00000022'; c.fillRect(rn2() * 32, rn2() * 128, 3, 2); } }); ribbon([roads[TRACK]], w => w - .05, w => w + 1.3, .17, 5, two({ map: curb, roughness: .6 }), 'both');
  const lots = new Geo(), up = [0, 1, 0], z4 = [[0, 0], [0, 0], [0, 0], [0, 0]], tile = (x, z, w, d, c, y = .16) => { const co = new THREE.Color(c), nx = Math.ceil(w / 5), nz = Math.ceil(d / 5); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = x - w + 2 * w * i / nx, x1 = x0 + 2 * w / nx, a = z - d + 2 * d * j / nz, b = a + 2 * d / nz, P = (u, v) => [u, grid(u, v) + y, v]; lots.quad([P(x0, b), P(x1, b), P(x1, a), P(x0, a)], up, z4, co); } };
  for (const p of LOTS) tile(p.x, p.z, p.w, p.d, asphalt);
  for (let x = -1025; x < -365; x += 36) tile(x, -1000, 9, .6, '#dcd8cc', .2);
  for (const e of [-1033, -365]) for (let k = -4; k < 5; k++) tile(e, -1000 + k * 4.6, 9, 1.2, '#dcd8cc', .2);
  for (let i = 0; i < 13; i++) tile(-30 + i * 15, 1609, .25, 4, '#dcd8cc', .2);
  const lm = lots.mesh(flat({ vertexColors: true })); lm.receiveShadow = true; scene.add(lm);

  const solidG = new Geo(), lamps = [], trees = [], cityTrees = [], ctx = { scene, night, solidG, lamps, asphalt, tile, flat, two, ribbon, cityTrees, tar, worn };
  // airport: tower and hangars; the terminal is made with the town's walls
  { const box = (x, y, z, ...q) => solidG.box(x + AP[0], y, z + AP[1], ...q), solid1 = e => addSolid({ ...e, x: e.x + AP[0], z: e.z + AP[1] });
  box(-262, 7, -478, 5, 36, 5, '#c7b28a'); box(-262, 43.5, -478, 8, 5, 8, '#2a4650'); box(-262, 48.5, -478, 8.6, .6, 8.6, '#b9b4a8'); solid1({ x: -262, z: -478, w: 5, d: 5 });
  for (const x of [-700, -640, -580]) { box(x, 7, -492, 22, 13, 16, '#8d959b'); for (let k = -20; k <= 20; k += 4) box(x + k, 7, -492, .18, 13.1, 16.12, '#7b8389'); box(x, 7, -508.2, 16, 10, .4, '#3b4263'); solid1({ x, z: -492, w: 22, d: 16 }); }
  }
  // harbour: containers and a crane
  { const box = (x, y, z, ...q) => solidG.box(x + HB[0], y, z + HB[1], ...q), solid1 = e => addSolid({ ...e, x: e.x + HB[0], z: e.z + HB[1] });
  const cc = ['#9c3a30', '#2c6a78', '#b98a2c', '#3c7a58', '#a8582f'];
  for (const [x, z, k] of [[-30, 790, 2], [-30, 799, 1], [-14, 790, 1], [140, 800, 3], [140, 809, 2], [150, 840, 1], [-35, 880, 2], [-35, 910, 1]]) { for (let l = 0; l < k; l++) { box(x, 5 + l * 3.4, z, 6.5, 3.3, 1.9, cc[(l + Math.abs(x + z)) % 5]); for (let r = -5; r < 6; r += 2) box(x + r, 5.2 + l * 3.4, z, .12, 2.9, 2, '#1d1b3a'); } solid1({ x, z, w: 6.5, d: 1.9 }); }
  for (const [x, z] of [[152, 870], [152, 900]]) { box(x, 5, z, 1.2, 34, 1.2, '#b0452f'); solid1({ x, z, w: 1.2, d: 1.2 }); } box(152, 39, 885, 2, 3, 40, '#b0452f');
  }
  // ramps
  for (const r of RAMPS) { const s = Math.sin(r.a), c = Math.cos(r.a), w = r.w, n = r.k === 'wave' ? 60 : r.k === 'up' ? 6 : 16, at0 = (a, f) => [r.x + a * c + f * s, r.z - a * s + f * c], P = (a, f, top) => { const [x, z] = at0(a, f), e = r.k === 'up' ? f / r.l + .5 : f / r.l + .5; return [x, top === 0 ? grid(x, z) - .3 : grid(x, z) + shape(r.k, e) * r.h + .1, z]; }, dark = new THREE.Color('#3b4263'), big = r.h > 4;
    for (let k = 0; k < n; k++) { const f0 = (k / n - .5) * r.l, f1 = ((k + 1) / n - .5) * r.l, g = (shape(r.k, (k + 1) / n) - shape(r.k, k / n)) * r.h * n / r.l, q = Math.hypot(g, 1), nn = [-s * g / q, 1 / q, -c * g / q]; solidG.quad([P(-w, f1), P(-w, f0), P(w, f0), P(w, f1)], nn, z4, new THREE.Color(r.k === 'wave' ? '#77797c' : big ? (k % 4 < 2 ? '#8b8d90' : '#83858a') : k % 2 ? '#d9d5c8' : '#b8382e')); if (big) for (const e of [-1, 1]) solidG.quad([P(e * w, f1), P(e * w, f0), P(e * (w - .7), f0), P(e * (w - .7), f1)].map(v => [v[0], v[1] + .03, v[2]]), nn, z4, new THREE.Color(k % 2 ? '#e9b21e' : '#17181c'));
      for (const e of [-w, w]) solidG.quad([P(e, f0, 0), P(e, f1, 0), P(e, f1), P(e, f0)], [c * Math.sign(e), 0, -s * Math.sign(e)], z4, dark); }
    const l = r.l / 2; if (r.k !== 'wave' && r.k !== 'table') { solidG.quad([P(w, l, 0), P(w, l), P(-w, l), P(-w, l, 0)], [s, 0, c], z4, dark); } }
  // guard rail on the outer side of the mountain road
  roads[1].pts.forEach((p, i) => { if (i % 2 || i > roads[1].pts.length - 14 || i < 12) return; const o = [-1, 1].map(s => [p.x - p.tz * (p.w + 1.6) * s, p.z + p.tx * (p.w + 1.6) * s]).sort((a, b) => Math.hypot(b[0] - MT.x, b[1] - MT.z) - Math.hypot(a[0] - MT.x, a[1] - MT.z))[0]; const nr = nearRoad(o[0], o[1]); if (nr.d < nr.p.w + .9) return; const y = grid(o[0], o[1]); solidG.box(o[0], y, o[1], .15, .8, .15, '#59627f'); solidG.box(o[0], y + .5, o[1], .12, .45, 4.2, i % 8 ? '#a9adb3' : '#b8382e', { a: Math.atan2(p.tx, p.tz) }); addSolid({ x: o[0], z: o[1], r: .9, rail: 1 }); });

  // instanced things: every kind is one mesh repeated, split into squares so far or hidden ones are skipped
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const chunks = [], inst = (g, m, list, f, shadow = true, far = 1e9, near = 0) => { const cs = (g.index ? g.index.count : g.attributes.position.count) < 360 && far > 400 ? 480 : far === 140 || near === 140 || near === 75 || far < 170 ? 120 : 240, cells = new Map(); list.forEach((e, i) => { const r = f(e, i), k = Math.floor(r.p[0] / cs) * 99 + Math.floor(r.p[2] / cs); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(r); }); const all = [];
    for (const rs of cells.values()) { const bb = new THREE.Box3(); rs.forEach(r => bb.expandByPoint(v3(...r.p))); const gg = new THREE.BufferGeometry(); gg.index = g.index; for (const k in g.attributes) gg.setAttribute(k, g.attributes[k]); gg.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); gg.boundingSphere.radius += 16;
      const o = new THREE.InstancedMesh(gg, m, rs.length); rs.forEach((r, i) => { Q.setFromEuler(E.set(0, r.a || 0, 0)); o.setMatrixAt(i, M.compose(v3(...r.p), Q, r.s.length ? v3(...r.s) : v3(r.s, r.s, r.s))); if (r.c) o.setColorAt(i, q.set(r.c)); }); o.castShadow = shadow; o.receiveShadow = shadow; o.matrixAutoUpdate = false; scene.add(o); all.push(o); if (far < 1e9 || near) chunks.push({ o, c: gg.boundingSphere.center, r: gg.boundingSphere.radius, far, near, h: cs / 2 }); } return all; };
  Object.assign(ctx, { inst });
  City.build(ctx); // downtown, its street furniture, wind turbines
  Town.build(ctx); Lake.build(ctx); // houses, railway, crossings, race track and stunt park furniture
  const bigs = ctx.bigs || [];
  const sm1 = solidG.mesh(lam({ vertexColors: true, side: THREE.DoubleSide, roughness: .75 })); for (const m of [sm1]) { m.castShadow = m.receiveShadow = true; scene.add(m); }

  const pines = [], cacti = [], rocks = [], palms = [], bales = [], sakura = ctx.sakura.concat(ctx.parkPink || []), citrus = ctx.citrus, gold = ctx.gold;
  const free = (x, z, m) => { if (inTown(x, z, 6) || onRail(x, z, 9) || inCity(x, z, 26)) return false; { const b = bearing(x, z); if (b > 2.4 && b < 3.2 && Math.hypot(x, z) > rimR(b) - 40) return false; } /* the town keeps its view of the sea */ const n = nearRoad(x, z); return (!n || n.d > n.p.w + m) && lakeR(x, z) > 262 && !PADS.some(p => inRect(p, x, z, 12)) && !LOTS.some(p => inRect(p, x, z, 8)) && !RAMPS.some(r => Math.hypot(x - r.x, z - r.z) < 45); };
  for (let k = 0; k < 50000; k++) {
    const x = (rnd() * 2 - 1) * 2080, z = (rnd() * 2 - 1) * 2080, h = grid(x, z), s = .8 + rnd() * .6; if (h < 2.6 || !free(x, z, 5)) continue;
    const sandy = dune(x, z) < 360, hill = Math.hypot(x - MT.x, z - MT.z) < 500;
    if (sandy) { if (rnd() < .06) (rnd() < .6 ? cacti : rocks).push([x, z, s]); } else if (h < 5 && Math.hypot(x, z) > rimR(bearing(x, z)) - 65) { if (rnd() < .22) palms.push([x, z, s]); } else if (hill) { if (rnd() < .8 && h < 120) pines.push([x, z, s * 1.1]); } else if (Math.sin(x / 110 + 1) * Math.cos(z / 95) > .12) { if (rnd() < .95) pines.push([x, z, s * 1.15]); } else if (rnd() < .15) trees.push([x, z, s * 1.1]); else if (rnd() < .02) bales.push([x, z, s]);
  }
  trees.push(...cityTrees); for (const t of bales) addSolid({ x: t[0], z: t[1], r: .9 });
  for (const l of [trees, pines, palms, cacti, sakura, citrus, gold]) for (const t of l) addSolid({ x: t[0], z: t[1], r: .55 }); for (const t of rocks) addSolid({ x: t[0], z: t[1], r: 1.7 * t[2] });
  const at = (dy, s = 1) => t => ({ p: [t[0], base(t[0], t[1]) + dy * t[2], t[1]], s: t[2] * s, a: t[0] }), trunk = lam({ ...surface(128, 256, put => { put(0, 0, 128, 256, '#3c2c20', .2, .95); for (let i = 0; i < 520; i++) { const t = rn2(); put(rn2() * 128, rn2() * 256, 3 + rn2() * 6, 12 + rn2() * 34, `rgb(${74 + t * 52 | 0},${54 + t * 42 | 0},${40 + t * 32 | 0})`, .4 + t * .6, .8 + rn2() * .2); } }, 3), metalness: 0 }), facet = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
  const tint = (f, cs) => (t, i) => ({ ...f(t), c: cs[i % cs.length] });
  const cards = (list) => { const g = new Geo(), w = new THREE.Color('#fff'); for (const e of list) g.quad(e.v, e.n, [[0, 0], [1, 0], [1, 1], [0, 1]], w); return g.mesh().geometry; }, leafM = (map, cut = .42) => lam({ map, alphaTest: cut, side: THREE.DoubleSide, roughness: .8 }, 'leaf');
  // pine branch, broad-leaf clump, palm frond and grass pictures
  const spray = canvasTex(512, 512, c => { c.lineCap = 'round'; const N = ['#1d291b', '#283823', '#36482d', '#465938', '#596b46'], tw = (x, y, a, l, w, lo, hi) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; c.strokeStyle = '#3b2c1f'; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); for (let d = 0; d < l; d += 2.1) for (const s of [-1, 1]) { const t = d / l, b = a + s * (.5 + rn2() * .55), n = (11 + rn2() * 9) * (1 - .45 * t), px = lp(x, X, t), py = lp(y, Y, t); c.strokeStyle = N[lo + rn2() * (hi - lo) | 0]; c.lineWidth = 1.9 + rn2() * .9; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(b) * n, py + Math.sin(b) * n); c.stroke(); } };
    for (const [lo, hi, n, q] of [[0, 2, 9, .8], [1, 5, 13, 1]]) { for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const u = (k + rn2() * .7) / n, y = 486 - u * 440, l = 215 * Math.pow(1 - u * .93, .85) * (u < .1 ? .6 : 1) * (.62 + rn2() * .42) * q, a = -PI / 2 + s * (.8 + rn2() * .3); tw(256, y, a, l, 3, lo, hi); if (l > 80) for (const f of [.4, .68]) tw(256 + Math.cos(a) * l * f, y + Math.sin(a) * l * f, a + (rn2() < .5 ? -1 : 1) * (.55 + rn2() * .25), l * (.42 - f * .22), 2, lo, hi); } tw(256, 508, -PI / 2, 480, 5, lo, hi); }
    c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 512, 0, 0); g.addColorStop(0, 'rgba(6,10,6,.72)'); g.addColorStop(.5, 'rgba(6,10,6,.18)'); g.addColorStop(.75, 'rgba(150,175,105,.04)'); g.addColorStop(1, 'rgba(160,185,110,.24)'); c.fillStyle = g; c.fillRect(0, 0, 512, 512); });
  const clumpOf = (cols, n, fruit) => canvasTex(512, 512, c => { c.scale(2, 2); for (let i = 0; i < n * 2.4; i++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * 108; c.save(); c.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); c.rotate(rnd() * 7); c.fillStyle = cols[rnd() * 4 | 0]; c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-1, -5.4, 8.5, 0); c.quadraticCurveTo(-1, 5.4, -8, 0); c.fill(); c.globalAlpha = .28; c.fillStyle = rnd() < .5 ? '#000' : '#fff'; c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-1, 5.4, 8.5, 0); c.fill(); c.globalAlpha = 1; c.restore(); } for (let i = 0; i < fruit; i++) { const a = rnd() * 7, d = 20 + rnd() * 74, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, g = c.createRadialGradient(x - 3, y - 4, 1, x, y, 11); g.addColorStop(0, '#ffc04a'); g.addColorStop(1, '#d9730e'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); } });
  const clump = clumpOf(['#56702f', '#6b8538', '#465d27', '#7f9644'], 520, 0), blossom = clumpOf(['#d98ba3', '#e6a2b7', '#c4748f', '#eab0c1'], 430, 0), orange = clumpOf(['#3f6128', '#527a31', '#2f4d20', '#64903b'], 560, 6);
  const frond = canvasTex(256, 128, c => { c.lineCap = 'round'; c.strokeStyle = '#7c7a3e'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 64); c.lineTo(250, 64); c.stroke(); for (let i = 0; i < 60; i++) for (const s of [-1, 1]) { const x = 8 + i * 4; c.strokeStyle = ['#5c7a34', '#6f8c3e', '#4c6a2c'][i % 3]; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, 64); c.lineTo(Math.min(254, x + 26), 64 + s * 58 * Math.sin(PI * (.12 + .84 * i / 60))); c.stroke(); } });
  // a spruce: branches of uneven length all the way up, hanging low down and reaching up near the top, each a flat spray with twigs hanging under it
  const pc = [], br = []; for (let i = 0; i < 92; i++) { const t = (i + .5) / 92, y = 1.15 + Math.pow(t, 1.08) * 10, L = (3.15 * Math.pow(1 - t, .82) + .42) * (.74 + .42 * rn2()), a = i * 2.39996 + rn2() * .5, d = lp(.42, -.95, t * t * t) + (rn2() - .5) * .16, c = Math.cos(a), e = Math.sin(a), w = L * .39 + .08, ro = (rn2() - .5) * .5 * w, P = (o, s, h) => [c * o - e * s, h, e * o + c * s], y1 = y - L * d; br.push([P(-.1, -w, y - ro), P(-.1, w, y + ro), P(L, w, y1 + ro), P(L, -w, y1 - ro)], [P(-.1, 0, y - w * .75), P(-.1, 0, y + w * .45), P(L, 0, y1 + w * .45), P(L, 0, y1 - w * .75)]); for (const v of i % 2 ? br.slice(-2) : br.slice(-2, -1)) pc.push({ v, n: [c * .68, .62, e * .68] }); }
  // far away it is a picture of that same tree on three crossed cards
  const pineT = canvasTex(256, 512, c => { const X = p => 128 + p[0] * 32, Y = p => 512 - p[1] * 42; c.strokeStyle = '#33261b'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 512); c.lineTo(128, 120); c.stroke(); const L = br.map(v => [v, v[2][2] + v[3][2]]).sort((a, b) => a[1] - b[1]); L.forEach(([v], i) => { if (i === L.length >> 1) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(5,9,5,.5)'; c.fillRect(0, 0, 256, 512); c.globalCompositeOperation = 'source-over'; } const [A, B, , D] = v, ux = X(B) - X(A), uy = Y(B) - Y(A), wx = X(D) - X(A), wy = Y(D) - Y(A); c.setTransform(ux / 512, uy / 512, -wx / 512, -wy / 512, X(A) + wx, Y(A) + wy); c.drawImage(spray.image, 0, 0); }); c.setTransform(1, 0, 0, 1, 0, 0); });
  const needle = (map, cut) => lam({ map, alphaTest: cut, side: THREE.DoubleSide, roughness: .85 }, 'needle'), green = ['#ffffff', '#dde6d2', '#c6d3bd', '#efe6cf'], pineF = []; for (const a of [0, 1.05, 2.1]) { const c = Math.cos(a) * 4, e = Math.sin(a) * 4; pineF.push({ v: [[-c, 0, -e], [c, 0, e], [c, 12.19, e], [-c, 12.19, -e]], n: [-e * .12, .8, c * .12] }); }
  inst(cards(pc), needle(spray, .34), pines, tint(at(0), green), true, 75); inst(cards(pineF), needle(pineT, .3), pines, tint(at(0), green), false, 1150, 75);
  { const g = new THREE.CylinderGeometry(.035, .27, 11, 9, 4, true); g.translate(0, 5.3, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * 6); inst(g, lam({ map: MODELS.tex('bark'), roughness: .95, color: '#9a7f6c' }), pines, at(0), true, 75); }
  const trG = new THREE.CylinderGeometry(.16, .34, 5, 12); for (let i = 0; i < trG.attributes.uv.count; i++) trG.attributes.uv.setXY(i, trG.attributes.uv.getX(i) * 2, trG.attributes.uv.getY(i) * 3); inst(trG, trunk, sakura.concat(citrus, gold), at(2.3), true, 260);
  const tc = []; for (let i = 0; i < 34; i++) { const y = 1 - 2 * (i + .5) / 34, a = i * 2.4, r = Math.sqrt(1 - y * y), n = [Math.cos(a) * r, y, Math.sin(a) * r], o = v3(n[0] * 1.9, 5.2 + y * 1.5, n[2] * 1.9), u = v3(rnd() - .5, rnd() - .5, rnd() - .5).cross(v3(...n)).normalize(), w = v3(...n).multiplyScalar(.55).add(v3(rnd() - .5, rnd() - .5, rnd() - .5)).normalize().cross(u).normalize(), S = 1.35, V = (p, k) => o.clone().addScaledVector(u, p * S).addScaledVector(w, k * S).toArray(); tc.push({ v: [V(-1, -1), V(1, -1), V(1, 1), V(-1, 1)], n: [n[0], n[1] * .8 + .35, n[2]] }); }
  const lobes = []; for (const [cx, cy, cz, S0] of [[0, 6.1, 0, 1], [1.7, 5, .5, .85], [-1.5, 5.1, .9, .85], [.2, 5, -1.7, .85], [-.4, 4.7, 1.9, .75]]) for (let i = 0; i < 20; i++) { const y = 1 - 2 * (i + .5) / 20, a = i * 2.4 + cx, r = Math.sqrt(1 - y * y), n = v3(Math.cos(a) * r, y, Math.sin(a) * r), o = v3(cx + n.x * 1.5 * S0, cy + y * 1.05 * S0, cz + n.z * 1.5 * S0), u = v3(rn2() - .5, rn2() - .5, rn2() - .5).cross(n).normalize(), w = n.clone().multiplyScalar(.5).add(v3(rn2() - .5, rn2() - .5, rn2() - .5)).normalize().cross(u).normalize(), S = 1.12 * S0, V = (p, k) => o.clone().addScaledVector(u, p * S).addScaledVector(w, k * S).toArray(), m = v3(o.x, (o.y - 4.4) * .9, o.z).normalize(); lobes.push({ v: [V(-1, -1), V(1, -1), V(1, 1), V(-1, 1)], n: [m.x, m.y * .8 + .3, m.z] }); }
  const crown = cards(lobes); { const lm = leafM(MODELS.tex('leaf'), .4), bm = lam({ map: MODELS.tex('bark'), roughness: .95 }), cs = ['#8f9a6e', '#7d8f5c', '#a39c62', '#8a9a62'], bc = () => '#b9ab9c'; for (const k of [0, 1]) { const L = trees.filter((_, i) => i % 2 === k), f = at(0, .95), m = n => MODELS.get(`tree${k}.${n}`), b = (t, i) => ({ ...f(t), c: bc() }); inst(m('bark'), bm, L, b, true, 140); inst(m('leaf'), lm, L, tint(f, cs), true, 140); }
    // far away one shape does for all: fewer, larger leaves, and a trunk coloured by the twig in the leaf picture
    const A = MODELS.get('tree0.leaf2'), B = MODELS.get('tree0.bark2'), g = new THREE.BufferGeometry(), nA = A.attributes.position.count; for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array((nA + B.attributes.position.count) * n); a.set(A.attributes[k].array); if (k === 'uv') for (let i = nA * 2; i < a.length; i += 2) { a[i] = .5; a[i + 1] = .04; } else a.set(B.attributes[k].array, nA * n); g.setAttribute(k, new THREE.BufferAttribute(a, n)); } g.setIndex([...A.index.array, ...Array.from(B.index.array, i => i + nA)]); inst(g, lm, trees, tint(at(0, .95), cs), false, 800, 140); } inst(crown, leafM(blossom), sakura, tint(at(0), ['#ffffff', '#ffe9f0', '#f7d5e0']), true, 1000); inst(crown, leafM(orange), citrus, at(0), true, 700); inst(crown, leafM(clumpOf(['#b9781a', '#cf9426', '#a8641a', '#ddb043'], 500, 0)), gold, tint(at(0), ['#ffffff', '#ffe2b8', '#f2d79a']), true, 1000);
  inst(new THREE.CylinderGeometry(.18, .32, 7, 7), trunk, palms, at(3.4)); const fc = []; for (let k = 0; k < 11; k++) { const a = k / 11 * 2 * PI, c = Math.cos(a), e = Math.sin(a), up = k % 2 ? .5 : -.1, P = (o, s, h) => [c * o - e * s, h, e * o + c * s]; const g0 = [[0, 6.9], [1.7, 7.4 + up], [3.3, 6.5 + up]]; for (let j = 0; j < 2; j++) fc.push({ v: [P(g0[j][0], -.8, g0[j][1]), P(g0[j + 1][0], -.8, g0[j + 1][1]), P(g0[j + 1][0], .8, g0[j + 1][1]), P(g0[j][0], .8, g0[j][1])], n: [c * .3, .9, e * .3], j }); }
  const fg = cards(fc), fu = fg.attributes.uv; fc.forEach((e, i) => { for (let k = 0; k < 4; k++) fu.setX(i * 4 + k, (e.j + fu.getX(i * 4 + k)) / 2); }); inst(fg, leafM(frond), palms, at(0));
  // a saguaro: ribbed round trunk, arms that leave it sideways and turn up
  const rib = (r, pts) => { const P = [], I = [], m = 56, L = new THREE.CatmullRomCurve3(pts.map(p => v3(...p)), false, 'catmullrom', .35), n = 22, side = v3(0, 0, 1), p = v3(0, 0, 0), t = v3(0, 0, 0); for (let i = 0; i <= n; i++) { const u = i / n; L.getPointAt(u, p); L.getTangentAt(u, t); const b = t.clone().cross(side).normalize(), e = u * L.getLength(), cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - (L.getLength() - e) / r), 2))), R = r * Math.max(.02, cap); for (let k = 0; k <= m; k++) { const a = k / m * 2 * PI, q = R * (1 + .17 * Math.abs(Math.cos(a * 7)) - .1); P.push(p.x + (b.x * Math.cos(a) + side.x * Math.sin(a)) * q, p.y + (b.y * Math.cos(a) + side.y * Math.sin(a)) * q, p.z + (b.z * Math.cos(a) + side.z * Math.sin(a)) * q); if (i && k) { const o = (i - 1) * (m + 1) + k - 1, w = o + m + 1; I.push(o, w, o + 1, o + 1, w, w + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return [g, '#fff']; };
  const cactus = mergeG([rib(.38, [[0, -.2, 0], [.03, 2, 0], [0, 4.1, 0]]), rib(.25, [[.2, 1.5, 0], [.85, 1.55, 0], [1.25, 1.95, 0], [1.28, 3.3, 0]]), rib(.22, [[-.2, 2.1, 0], [-.8, 2.15, 0], [-1.12, 2.5, 0], [-1.12, 3.4, 0]])]);
  inst(cactus, lam({ color: '#3c5230', roughness: .8, side: THREE.DoubleSide }), cacti, at(0), true, 500); const rkG = new THREE.IcosahedronGeometry(1.9, 4), rp = rkG.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = 1 + .2 * Math.sin(x * 2.1 + 1) * Math.cos(z * 1.9) + .13 * Math.sin(y * 4 + x * 3); rp.setXYZ(i, x * k * 1.15, y * k * .8, z * k); } { const n = rkG.attributes.normal, q = v3(0, 0, 0), e = .02, f = (x, y, z) => { const l = 1.9 / Math.hypot(x, y, z); x *= l; y *= l; z *= l; const k = 1 + .2 * Math.sin(x * 2.1 + 1) * Math.cos(z * 1.9) + .13 * Math.sin(y * 4 + x * 3); return v3(x * k * 1.15, y * k * .8, z * k); }, base0 = new THREE.IcosahedronGeometry(1.9, 4).attributes.position; for (let i = 0; i < n.count; i++) { q.fromBufferAttribute(base0, i); const t = v3(q.y, -q.x, q.z * .1 + .3).cross(q).normalize(), b = t.clone().cross(q).normalize(), o = f(q.x, q.y, q.z), A = f(q.x + t.x * e, q.y + t.y * e, q.z + t.z * e).sub(o), B = f(q.x + b.x * e, q.y + b.y * e, q.z + b.z * e).sub(o); A.cross(B).normalize(); if (A.dot(q) < 0) A.negate(); n.setXYZ(i, A.x, A.y, A.z); } } inst(rkG, lam({ color: '#96694a', roughness: .95 }, 'land'), rocks, at(.5));
  { const g = new THREE.CylinderGeometry(.8, .8, 1.3, 18); g.rotateZ(PI / 2); inst(g, lam({ color: '#a88f4e', roughness: 1 }, 'ground'), bales, at(.75), true, 420); }
  // grass near the camera: the same tufts are moved ahead as you drive
  const gc = []; for (let k = 0; k < 4; k++) { const a = k * .785, c = Math.cos(a) * .62, e = Math.sin(a) * .62, lx = -Math.sin(a) * .16 * (k % 2 ? 1 : -1), lz = Math.cos(a) * .16 * (k % 2 ? 1 : -1); gc.push({ v: [[-c, -.06, -e], [c, -.06, e], [c + lx, .62, e + lz], [-c + lx, .62, -e + lz]], n: [0, 1, 0] }); }
  const GN = 7600, GR = 92, grass = new THREE.InstancedMesh(cards(gc), lam({ map: MODELS.tex('grass'), alphaTest: .3, side: THREE.DoubleSide, roughness: .8 }, 'tuft'), GN), gp = Array.from({ length: GN }, () => { const u = rnd(); return { x: rnd() * GR, z: rnd() * GR, cx: 1e9, cz: 0, s: u < .1 ? 1.15 + rnd() * .5 : .5 + rnd() * .5 }; }), gT = new THREE.Color(); gp.forEach((g, i) => grass.setColorAt(i, gT.setHSL(.16 + rnd() * .08, .1 + rnd() * .12, .46 + rnd() * .2))); grass.frustumCulled = false; grass.receiveShadow = true; scene.add(grass);
  // right around the car every blade is a real bent mesh
  const bldG = []; for (let k = 0; k < 11; k++) { const a = rn2() * 7, d = Math.sqrt(rn2()) * .3, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .2 + rn2() * .34, b = rn2() * 7, w = .013 + rn2() * .009, l = h * (.15 + rn2() * .4), c = Math.cos(b), e = Math.sin(b), P = (o, u, q) => [x - e * o + c * q, u, z + c * o + e * q]; bldG.push([P(-w, -.05, 0), P(w, -.05, 0), P(w * .8, h * .55, l * .35), P(-w * .8, h * .55, l * .35), P(0, h, l)]); }
  const bladeG = new THREE.BufferGeometry(); { const p = [], c = [], n = [], ix = [], A = new THREE.Color('#1f2a10'), B = new THREE.Color('#5d6b30'), D = new THREE.Color('#99995a'); bldG.forEach((v, k) => { const o = k * 5; v.forEach((q, i) => { p.push(...q); n.push(q[0] * .9, 1, q[2] * .9); const t = i < 2 ? A : i < 4 ? B : D; c.push(t.r, t.g, t.b); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 3, o + 2, o + 4); }); bladeG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); bladeG.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); bladeG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); bladeG.setIndex(ix); }
  const BN = 2400, BR = 29, blades = new THREE.InstancedMesh(bladeG, lam({ vertexColors: true, side: THREE.DoubleSide, roughness: .75 }, 'blade'), BN), bp = Array.from({ length: BN }, () => ({ x: rn2() * BR, z: rn2() * BR, cx: 1e9, cz: 0, s: .7 + rn2() * .8 })); bp.forEach((g, i) => blades.setColorAt(i, gT.setHSL(.14 + rn2() * .1, .25, .62 + rn2() * .3))); blades.frustumCulled = false; blades.receiveShadow = true; scene.add(blades); let bx0 = 1e9, bz0 = 0;
  function growOne(grass, gp, GR, cx, cz) { let ch = false; gp.forEach((g, i) => { if (i >= grass.count) return; const x = Math.floor((cx - g.x) / GR + .5) * GR + g.x, z = Math.floor((cz - g.z) / GR + .5) * GR + g.z; if (x === g.cx && z === g.cz) return; g.cx = x; g.cz = z; ch = true; const h = grid(x, z), ok = h > 4.4 && h < 90 && Math.abs(grid(x + 2, z) - h) + Math.abs(grid(x, z + 2) - h) < .85 && dune(x, z) > 380 && (!inCity(x, z, 14) || blockAt(x, z)?.use === 1) && !onRail(x, z, 3.4) && !LOTS.some(p => inRect(p, x, z, 2)) && (n => !n || n.d > n.p.w + 2)(nearRoad(x, z)); Q.setFromEuler(E.set(0, x * 7, 0)); grass.setMatrixAt(i, M.compose(v3(x, h + (inCity(x, z) ? .15 : 0), z), Q, ok ? v3(g.s, g.s, g.s) : v3(0, 0, 0))); }); if (ch) grass.instanceMatrix.needsUpdate = true; }
  function grow(cx, cz, x, z) { growOne(grass, gp, GR, cx, cz); if (Math.hypot(x - bx0, z - bz0) > .8) { bx0 = x; bz0 = z; growOne(blades, bp, BR, x, z); } }
  for (const l of lamps) addSolid({ x: l[0], z: l[1], r: .25 });
  // street lamps: cast base, tapered pole with a rust-prone zinc finish, curved arm, die-cast head, glass lens
  const cyl = (a, b, h, x, y, z, n = 10) => { const g = new THREE.CylinderGeometry(a, b, h, n); g.translate(x, y, z); return g; }, bxg = (w, h, d, x, y, z, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.translate(x, y, z); return g; }, face = (l, y = l[4], o = 0) => ({ p: [l[0], y, l[1]], s: 1, a: Math.atan2(l[2], l[3]) + o });
  const steel = lam({ color: '#ffffff', vertexColors: true, roughness: .42, metalness: .85 }, 'metal'), arm = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(0, 6.6, 0), v3(0, 7.75, .1), v3(0, 7.72, 1.15)), 7, .055, 5);
  inst(mergeG([[cyl(.26, .3, .16, 0, .08, 0, 12), '#4a4d50'], [cyl(.17, .24, .85, 0, .58, 0, 12), '#4a4d50'], [cyl(.2, .2, .08, 0, 1.03, 0, 12), '#7d8286'], [cyl(.065, .13, 5.7, 0, 3.8, 0, 8), '#8b9094'], [cyl(.1, .1, .12, 0, 6.6, 0), '#6d7276'], [arm, '#8b9094'], [bxg(.42, .12, .95, 0, 7.76, 1.5, -.06), '#55595d'], [bxg(.3, .1, .5, 0, 7.85, 1.42, -.06), '#6d7276'], [bxg(.2, .34, .06, 0, 1.6, .13), '#3c5a48']]), steel, lamps, l => face(l), true, 300);
  const beam = Gfx.beamMat('#ffdca8', 1.1), bg = new THREE.ConeGeometry(4.2, 7.4, 20, 1, true); const cones = inst(bg, beam, lamps, l => ({ p: [l[0] + l[2] * 1.5, l[4] + 3.9, l[1] + l[3] * 1.5], s: 1 }), false, 260);
  const bulb = new THREE.MeshBasicMaterial({ color: '#fff4dc' }); inst(bxg(.34, .05, .8, 0, 7.68, 1.52, -.06), bulb, lamps, l => face(l), false);
  const pool = new THREE.MeshBasicMaterial({ color: '#ffd97a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const pq = new THREE.PlaneGeometry(18, 18); pq.rotateX(-PI / 2); const pools = inst(pq, pool, lamps, l => ({ p: [l[0] + l[2] * 4, grid(l[0] + l[2] * 4, l[1] + l[3] * 4) + .3, l[1] + l[3] * 4], s: 1 }), false);
  night.push(v => { pool.color.set('#ffc47a').multiplyScalar(1.3); pool.opacity = v * .8; for (const o of [...pools, ...cones]) { o.userData.off = v < .5; o.visible = v >= .5; } });

  // the channel's question mark, giant, in the city plaza
  const mark = questionMark(2.6); mark.position.set(CITY.blocks[15].x, 9 + 7.2, CITY.blocks[15].z); scene.add(mark); const stand = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 1.6, 20), lam({ color: '#8d8677', roughness: .5 })); stand.position.set(CITY.blocks[15].x, 9.9, CITY.blocks[15].z); stand.castShadow = true; scene.add(stand); addSolid({ x: CITY.blocks[15].x, z: CITY.blocks[15].z, r: 7 });
  // parked airliner, and one circling the island
  const plane = airliner(); plane.position.set(-735, 10.8, -947); plane.rotation.y = PI / 2; scene.add(plane); addSolid({ x: -735, z: -947, w: 17, d: 2.6 });
  const flyer = airliner(); scene.add(flyer);
  clear = (x, z, m) => roads.every(r => r.pts.every(p => Math.hypot(p.x - x, p.z - z) > p.w + m)); // no post stands in any lane
  // power lines beside the open roads: weathered concrete poles, crossarms, insulators, sagging wires
  const poles = [], wp = [], line3 = []; for (const r of roads) { let last = -99, prev = null; for (let i = 0; i < r.pts.length; i++) { const p = r.pts[i], T = r.town; if (r.track || r.city || inCity(p.x, p.z, 14) || p.s - last < (T ? 30 : 44)) continue; const o = (p.w + (T ? .95 : 4.6)) * (r.lane ? -1 : 1), x = p.x - p.tz * o, z = p.z + p.tx * o, h = grid(x, z), n = nearRoad(x, z); if (h < 3 || (n && n.d < n.p.w + (T ? .5 : 3.8)) || !clear(x, z, T ? .55 : 3.2) || onRail(x, z, T ? 8 : 14) || (!T && inTown(x, z, 10)) || PADS.some(q => inRect(q, x, z, 24)) || LOTS.some(q => inRect(q, x, z, 6)) || RAMPS.some(q => Math.hypot(x - q.x, z - q.z) < 45) || Math.hypot(x - MT.x, z - MT.z) < 455) { prev = T ? prev : null; last = p.s - (T ? 26 : 30); continue; } last = p.s; const a = Math.atan2(p.tx, p.tz), t = [x, z, p.tx, p.tz, h, poles.length % 5 === 2, T]; poles.push(t); addSolid({ x, z, r: .3 });
      if (prev && Math.hypot(prev[0] - x, prev[1] - z) < 90) for (const [off, y] of [[-1.05, 8.72], [0, 9.3], [1.05, 8.72], ...(T ? [[.25, 6.7], [.3, 6.45], [.2, 6.2]] : [])]) { const A = [prev[0] + prev[3] * off, prev[4] + y, prev[1] - prev[2] * off], B = [x + t[3] * off, h + y, z - t[2] * off]; for (let k = 0; k < 8; k++) for (const f of [k / 8, (k + 1) / 8]) wp.push(lp(A[0], B[0], f), lp(A[1], B[1], f) - 4 * f * (1 - f) * 1.15, lp(A[2], B[2], f)); } prev = t; } }
  const post = lam({ color: '#fff', vertexColors: true, roughness: .88 }), pg = [[cyl(.13, .21, 9.3, 0, 4.5, 0, 9), '#9b958a'], [bxg(2.5, .14, .14, 0, 8.5, 0), '#5b5148'], [bxg(.06, .9, .06, .45, 8.1, .1), '#6d7276'], [bxg(.06, .9, .06, -.45, 8.1, .1), '#6d7276'], ...[[-1.05, 8.64], [0, 9.2], [1.05, 8.64]].flatMap(([x, y]) => [[cyl(.05, .09, .12, x, y, 0, 8), '#6b3a26'], [cyl(.04, .07, .1, x, y + .1, 0, 8), '#7c4630']])];
  inst(mergeG(pg), post, poles, l => face(l, l[4]), true, 600); inst(mergeG([0, 1, 2, 3, 4, 5].map(k => [cyl(.222, .222, .3, 0, .75 + k * .3, 0, 12), k % 2 ? '#e8b414' : '#17181b'])), post, poles.filter(p => p[6]), l => face(l, l[4]), false, 260); inst(mergeG([[bxg(.95, 1.25, .7, 0, 7, .5), '#6f7a7c'], [bxg(.1, 1, .8, -.55, 7, .5), '#5d6668'], [bxg(.1, 1, .8, .55, 7, .5), '#5d6668'], [cyl(.05, .08, .35, -.25, 7.8, .5), '#7c4630'], [cyl(.05, .08, .35, .25, 7.8, .5), '#7c4630'], [bxg(.3, .22, .02, 0, 7, .86), '#d9b81f']]), lam({ color: '#fff', vertexColors: true, roughness: .5, metalness: .4 }, 'metal'), poles.filter(p => p[5]), l => face(l, l[4]), true, 400);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); const wires = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#0c0d0f', transparent: true, opacity: .75 })); scene.add(wires);
  // hills across the water
  const hn = 420, hr = 12, hp = [], hc = [], hi = [], k1 = new THREE.Color('#3f4d2c'), k2 = new THREE.Color('#5d5f42'), hk = new THREE.Color(); for (let i = 0; i <= hn; i++) { const a = i % hn / hn * 2 * PI, e = 130 + 300 * Math.pow(.5 + .5 * Math.sin(a * 3 + 1) * Math.cos(a * 5), 1.3) + 40 * Math.sin(a * 17); for (let j = 0; j <= hr; j++) { const t = j / hr, r = 3150 + 1350 * t, x = Math.cos(a) * r, z = Math.sin(a) * r, h = -14 + sm(0, .12, t) * 22 + e * sm(.05, .8, t) * (.3 + 1.05 * crag(x / 620, z / 620)); hp.push(x, h, z); hk.copy(k1).lerp(k2, sm(60, 260, h)); hc.push(hk.r, hk.g, hk.b); if (i && j) { const b = i * (hr + 1) + j, d = b - hr - 1; hi.push(d - 1, b - 1, d, b - 1, b, d); } } }
  const hillG = new THREE.BufferGeometry(); hillG.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hillG.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hillG.setIndex(hi); hillG.computeVertexNormals(); if (hillG.attributes.normal.getY(hr * 2) < 0) { hi.reverse(); hillG.setIndex(hi); hillG.computeVertexNormals(); } const hill = new THREE.Mesh(hillG, lam({ vertexColors: true, roughness: .96 }, 'land')); scene.add(hill);
  // only what is close enough is drawn, with simpler pines far away
  const farOnes = []; // left out of mirror pictures
  function lod(p, k = 1) { farOnes.length = 0; for (const c of chunks) { const d = Math.hypot(c.c.x - p.x, c.c.z - p.z); if (d - c.r > 130 || c.far <= 190) farOnes.push(c.o); c.o.visible = !c.o.userData.off && d - (c.near ? 0 : c.h || 120) < (c.far > 1200 || c.far === 190 ? c.far : c.far * k) && (!c.near || d - (c.h || 120) >= c.near); } }
  for (const o of bigs) chunks.push(o);
  return { mark, flyer, farOnes, spin: ctx.spin, signals: ctx.signals, small: chunks.filter(c => c.far <= 260).map(c => c.o), grow, grass, blades, lod, lamps, floods: ctx.floods, trains: ctx.trains, gates: ctx.gates, hoops: ctx.hoops, counts: { pines: pines.length, trees: trees.length, sakura: sakura.length, lamps: lamps.length, poles: poles.length, houses: ctx.houses }, setNight: v => { night.forEach(f => f(v)); bulb.color.set('#ffe2b0').multiplyScalar(.6 + 4.4 * cl(v * 1.6)); }, seaMat: sea.material, waves, lake: ctxLake[0], bed: ctxLake.slice(1) };
}
function questionMark(s, mat) {
  const m = mat || lam({ color: '#ffb21c', emissive: '#6a3c00', roughness: .25, metalness: .6 }), g = new THREE.Group(), pts = [[-1.5, 1.4], [-1.2, 2.5], [0, 3], [1.3, 2.5], [1.5, 1.3], [.6, .3], [0, -.4], [0, -1.1]].map(p => new THREE.Vector3(p[0], p[1], 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, .5, 8), m), new THREE.Mesh(new THREE.SphereGeometry(.62, 12, 8), m)); g.children[1].position.y = -2.3; for (const e of [pts[0], pts[7]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 6), m); b.position.copy(e); g.add(b); }
  g.children.forEach(c => c.castShadow = true); g.scale.setScalar(s); return g;
}
function airliner() {
  const g = new THREE.Group(), w = lam({ color: '#e6e8ea', roughness: .3, metalness: .2 }), r = lam({ color: '#b8262a', roughness: .3 }), add = (ge, m, x, y, z, f) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); f && f(o); o.castShadow = true; g.add(o); };
  add(new THREE.CylinderGeometry(2.3, 2.3, 26, 14), w, 0, 0, 0, o => o.rotation.x = PI / 2); add(new THREE.SphereGeometry(2.3, 14, 10), w, 0, 0, 13, o => o.scale.z = 1.7); add(new THREE.ConeGeometry(2.3, 8, 14), w, 0, .4, -16.9, o => o.rotation.x = -PI / 2);
  add(new THREE.BoxGeometry(32, .5, 4.5), w, 0, -.8, 0); add(new THREE.BoxGeometry(11, .4, 2.6), w, 0, 1, -17); add(new THREE.BoxGeometry(.5, 6, 4), r, 0, 4, -17, o => o.rotation.x = -.35);
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(1, 1, 3.6, 10), r, s * 6, -2, 1.4, o => o.rotation.x = PI / 2); add(new THREE.BoxGeometry(.1, .8, 22), lam({ color: '#3b4a7a' }), s * 2.27, .6, 0); }
  return g;
}
return { lakeR, TR, AP, SP, HB, RIM, CITY, DS, LAKE, dune, inCity, blockAt, railD, mound, rough, base, desert, Geo, surface, mergeG, addSolid, inTown, bearing, rimR, TOWN, TRACK, rail, crossings, HOOPS, shape, onRail, inRect, rn2, bump, build, ground, grid, onRoad, nearRoad, solids, roads, skin, questionMark, LOTS, RAMPS, MT, PADS, SIZE, HALF, sm, cl, lp, H, V, CELL, vi, spiral, desert, ring, canvasTex, lam };
})();
