// The island: ground heights, roads, buildings, trees, props. x is east, z is south, y is up, units are metres.
const World = (() => {
const SIZE = 2700, N = 300, CELL = SIZE / N, HALF = SIZE / 2, PI = Math.PI;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---- flat areas and natural ground
const PADS = [ // x, z, half width, half depth, height
  { n: 'City', x: -350, z: 300, w: 300, d: 300, h: 6 },
  { n: 'Airport', x: -450, z: -550, w: 370, d: 75, h: 7 },
  { n: 'Harbour', x: 60, z: 850, w: 120, d: 85, h: 5 },
];
const MT = { x: 480, z: -420, r: 430, h: 120 };
const wob = a => 28 * Math.sin(3 * a + 1) + 16 * Math.sin(5 * a);
function natural(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x);
  let h = 7 + 3 * Math.sin(x / 130) * Math.cos(z / 150) + 2 * Math.sin((x + z) / 90);
  const m = Math.hypot(x - MT.x, z - MT.z); if (m < MT.r) h += MT.h * (.5 + .5 * Math.cos(PI * m / MT.r));
  for (const p of PADS) { const d = Math.hypot(Math.max(0, Math.abs(x - p.x) - p.w), Math.max(0, Math.abs(z - p.z) - p.d)); h = lp(p.h, h, sm(0, 90, d)); }
  return lp(h, -14, sm(1075, 1290, r + wob(a) * .5));
}

// ---- roads
const ring = a => { const r = 1015 + wob(a) * .5; return [Math.cos(a) * r, Math.sin(a) * r]; };
const spiral = k => { const a = PI - k * PI * 2 * 2.4, r = lp(355, 40, k) + Math.sin(k * 42) * 12 * (1 - k); return [MT.x + Math.cos(a) * r, MT.z + Math.sin(a) * r]; };
const desert = a => { const r = 215 + 45 * Math.sin(3 * a) + 25 * Math.sin(2 * a + 1); return [530 + Math.cos(a) * r * 1.15, 440 + Math.sin(a) * r]; };
const line = (f, n) => Array.from({ length: n }, (_, i) => f(i / n));
const south = spiral(.5 / 4.8); // where the spiral first faces south
const raw = [
  { w: 9, closed: 1, p: line(k => ring(k * 2 * PI), 90) },
  { w: 7, p: line(k => spiral(k * 100 / 99), 100) },
  { w: 7, closed: 1, p: line(k => desert(k * 2 * PI), 48) },
  { w: 7, p: [[-350, 30], [-390, -140], [-290, -320], [-350, -500]] },
  { w: 7, p: [[-620, 300], [-760, 330], [-880, 260], ring(PI - .25)] },
  { w: 7, p: [[-80, 300], [60, 335], [180, 290], desert(PI)] },
  { w: 7, p: [[-80, 570], [-10, 650], [60, 690], [60, 780]] },
  { w: 7, p: [[60, 930], [62, 975], ring(PI / 2 - .06)] },
  { w: 7, p: [[-85, -550], [0, -540], [70, -460], spiral(0)] },
  { w: 7, p: [south, [545, -84], [610, -45], [640, 40], [610, 130], desert(-PI / 2 + .2)] },
  { w: 7, p: [desert(0), [860, 400], ring(.4)] },
  { w: 7, p: [[-815, -550], [-850, -545], ring(PI + .58)] },
];
const GX = [...Array(7)].map((_, i) => -620 + i * 90), GZ = [...Array(7)].map((_, i) => 30 + i * 90);
for (const x of GX) raw.push({ w: 7, city: 1, p: [[x, 23], [x, 300], [x, 577]] });
for (const z of GZ) raw.push({ w: 7, city: 1, p: [[-627, z], [-350, z], [-73, z]] });
const roads = raw.map(r => {
  const cu = new THREE.CatmullRomCurve3(r.p.map(q => new THREE.Vector3(q[0], 0, q[1])), !!r.closed, 'centripetal');
  cu.arcLengthDivisions = r.p.length * 12;
  const len = cu.getLength(), n = Math.round(len / 4), pts = [];
  for (let i = 0; i <= n; i++) { const v = cu.getPointAt(i / n), t = cu.getTangentAt(i / n); pts.push({ x: v.x, z: v.z, tx: t.x, tz: t.z, w: r.w, s: i / n * len }); }
  return { ...r, len, pts };
});

// ---- ground grid: natural height, levelled beside roads
const V = N + 1, H = new Float32Array(V * V), RD = new Float32Array(V * V).fill(1e9), RH = new Float32Array(V * V);
const vi = (i, j) => j * V + i;
const hash = new Map(), HC = 24, key = (x, z) => Math.floor(x / HC) * 4096 + Math.floor(z / HC);
for (const r of roads) for (const p of r.pts) {
  const h = Math.max(3, natural(p.x, p.z)), k = key(p.x, p.z); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(p);
  const ci = Math.round((p.x + HALF) / CELL), cj = Math.round((p.z + HALF) / CELL);
  for (let j = cj - 7; j <= cj + 7; j++) for (let i = ci - 7; i <= ci + 7; i++) if (i >= 0 && j >= 0 && i < V && j < V) {
    const d = Math.hypot(i * CELL - HALF - p.x, j * CELL - HALF - p.z) - p.w; if (d < RD[vi(i, j)]) { RD[vi(i, j)] = d; RH[vi(i, j)] = h; }
  }
}
for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const x = i * CELL - HALF, z = j * CELL - HALF, q = vi(i, j); H[q] = lp(RH[q], natural(x, z), sm(12, 46, RD[q])); }
function grid(x, z) { // exactly the drawn triangles
  const u = cl((x + HALF) / CELL, 0, N - .001), v = cl((z + HALF) / CELL, 0, N - .001), i = u | 0, j = v | 0, a = u - i, b = v - j;
  const h00 = H[vi(i, j)], h10 = H[vi(i + 1, j)], h01 = H[vi(i, j + 1)], h11 = H[vi(i + 1, j + 1)];
  return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}
function nearRoad(x, z, reach = 1) {
  let best = null, bd = 1e9; const ci = Math.floor(x / HC), cj = Math.floor(z / HC);
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) for (const p of hash.get((ci + i) * 4096 + cj + j) || []) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
  return best && { p: best, d: bd };
}
const inRect = (p, x, z, m = 0) => Math.abs(x - p.x) < p.w + m && Math.abs(z - p.z) < p.d + m;
const LOTS = [{ x: -450, z: -550, w: 370, d: 24 }, { x: -450, z: -500, w: 110, d: 28 }, { x: 60, z: 850, w: 112, d: 78 }, { x: MT.x, z: MT.z, w: 34, d: 34 }, { x: -305, z: 345, w: 38, d: 38 }];
const onRoad = (x, z) => LOTS.some(p => inRect(p, x, z)) || (n => !!n && n.d < n.p.w + .8)(nearRoad(x, z));

// ---- ramps: solid wedges, heading a, rising to h over length l
const RAMPS = [[-600, -550, PI / 2], [-300, -550, -PI / 2], [115, 890, -PI / 2], [745, 560, -2.4], [330, 560, 2.3]].map(([x, z, a]) => ({ x, z, a, l: 13, w: 4, h: 2.8 }));
function ground(x, z) {
  let h = grid(x, z);
  for (const r of RAMPS) { const dx = x - r.x, dz = z - r.z, f = dx * Math.sin(r.a) + dz * Math.cos(r.a), s = dx * Math.cos(r.a) - dz * Math.sin(r.a); if (Math.abs(f) < r.l / 2 && Math.abs(s) < r.w) h += (f / r.l + .5) * r.h; }
  return h;
}

// ---- things to hit
const solid = new Map(), SC = 40;
function addSolid(o) { const e = o.r || 0, w = (o.w || 0) + e, d = (o.d || 0) + e; for (let i = Math.floor((o.x - w) / SC); i <= Math.floor((o.x + w) / SC); i++) for (let j = Math.floor((o.z - d) / SC); j <= Math.floor((o.z + d) / SC); j++) { const k = i * 4096 + j; if (!solid.has(k)) solid.set(k, []); solid.get(k).push(o); } }
function solids(x, z) { const out = new Set(), i = Math.floor(x / SC), j = Math.floor(z / SC); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const o of solid.get((i + a) * 4096 + j + b) || []) out.add(o); return out; }

// ---- drawing helpers
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
class Geo { // collects coloured, textured quads into one mesh
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(v, n, uv, col) { const b = this.p.length / 3; for (let k = 0; k < 4; k++) { this.p.push(...v[k]); this.n.push(...n); this.u.push(...uv[k]); this.c.push(col.r, col.g, col.b); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  box(x, y, z, w, h, d, col, o = {}) { // centre x,z; base y; half w,d; o.a turns it, o.t is texture metres per tile
    const co = new THREE.Color(col), t = o.t || 0, s = Math.sin(o.a || 0), c = Math.cos(o.a || 0), P = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c], D = (a, b, e) => [a * c + e * s, b, -a * s + e * c];
    const U = (l, g) => t ? [[0, 0], [Math.round(l / t), 0], [Math.round(l / t), Math.round(g / t)], [0, Math.round(g / t)]] : [[0, 0], [0, 0], [0, 0], [0, 0]];
    this.quad([P(-w, 0, d), P(w, 0, d), P(w, h, d), P(-w, h, d)], D(0, 0, 1), U(2 * w, h), co); this.quad([P(w, 0, -d), P(-w, 0, -d), P(-w, h, -d), P(w, h, -d)], D(0, 0, -1), U(2 * w, h), co);
    this.quad([P(w, 0, d), P(w, 0, -d), P(w, h, -d), P(w, h, d)], D(1, 0, 0), U(2 * d, h), co); this.quad([P(-w, 0, -d), P(-w, 0, d), P(-w, h, d), P(-w, h, -d)], D(-1, 0, 0), U(2 * d, h), co);
    if (!o.noTop) this.quad([P(-w, h, d), P(w, h, d), P(w, h, -d), P(-w, h, -d)], [0, 1, 0], U(0, 0), co);
  }
  mesh(mat) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; return m; }
}
const lam = (o = {}) => new THREE.MeshLambertMaterial(o);

function build(scene) {
  const night = []; // materials that light up after dark
  // ground, in chunks so that what is behind you is skipped
  const C = { sea: '#d9b87a', sand: '#f0d596', grass: '#86b356', dark: '#4f9058', dune: '#eda75f', rock: '#9a8577', high: '#c9b9a6', city: '#b9b3a4' }; for (const k in C) C[k] = new THREE.Color(C[k]);
  const col = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3), q = new THREE.Color();
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const k = vi(i, j), x = i * CELL - HALF, z = j * CELL - HALF, h = H[k], dx = (H[vi(Math.min(N, i + 1), j)] - H[vi(Math.max(0, i - 1), j)]) / (2 * CELL), dz = (H[vi(i, Math.min(N, j + 1))] - H[vi(i, Math.max(0, j - 1))]) / (2 * CELL), l = Math.hypot(dx, 1, dz);
    nor.set([-dx / l, 1 / l, -dz / l], k * 3);
    q.copy(C.grass).lerp(C.dark, sm(-.4, .8, Math.sin(x / 70) * Math.cos(z / 60) + sm(30, 80, h)));
    q.lerp(C.dune, 1 - sm(300, 420, Math.hypot((x - 530) * .85, z - 440))); q.lerp(C.high, sm(85, 115, h)); q.lerp(C.rock, sm(.32, .55, Math.hypot(dx, dz)));
    if (inRect(PADS[0], x, z, -10)) q.copy(C.city);
    q.lerp(C.sand, 1 - sm(2.2, 4.5, h)); q.lerp(C.sea, 1 - sm(-3, 0, h)); q.multiplyScalar(.96 + .07 * rnd()); col.set([q.r, q.g, q.b], k * 3);
  }
  const gm = lam({ vertexColors: true }), CH = 25;
  for (let cj = 0; cj < N; cj += CH) for (let ci = 0; ci < N; ci += CH) {
    const p = [], n = [], c = [], id = []; let top = -99;
    for (let j = cj; j <= cj + CH; j++) for (let i = ci; i <= ci + CH; i++) { const k = vi(i, j); p.push(i * CELL - HALF, H[k], j * CELL - HALF); n.push(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]); c.push(col[k * 3], col[k * 3 + 1], col[k * 3 + 2]); top = Math.max(top, H[k]); }
    if (top < -8) continue;
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { const a = j * (CH + 1) + i, b = a + 1, d = a + CH + 1; id.push(a, d, b, b, d, d + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id);
    const m = new THREE.Mesh(g, gm); m.receiveShadow = true; scene.add(m);
  }
  const sea = new THREE.Mesh(new THREE.CircleGeometry(4200, 40), new THREE.MeshLambertMaterial({ color: '#27a3c4' })); sea.rotation.x = -PI / 2; scene.add(sea);

  // roads laid on the ground
  const asphalt = '#4a4b60', rt = canvasTex(128, 256, (c, w, h) => { c.fillStyle = asphalt; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? '#ffffff0a' : '#00000012'; c.fillRect(rnd() * w, rnd() * h, 3, 3); } c.fillStyle = '#fff4dc'; c.fillRect(5, 0, 4, h); c.fillRect(w - 9, 0, 4, h); c.fillStyle = '#ffcf33'; c.fillRect(w / 2 - 2, 0, 4, h * .5); });
  const flat = (o) => lam({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
  const pos = [], uv = [], id = [], CR = 6;
  for (const r of roads) { const b0 = pos.length / 3; r.pts.forEach((p, i) => { for (let k = 0; k <= CR; k++) { const o = (k / CR * 2 - 1) * p.w, x = p.x - p.tz * o, z = p.z + p.tx * o; pos.push(x, grid(x, z) + .1, z); uv.push(k / CR, p.s / 14); if (i && k) { const a = b0 + i * (CR + 1) + k, e = a - CR - 1; id.push(e - 1, e, a - 1, e, a, a - 1); } } }); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(id); rg.computeVertexNormals();
  const rm = new THREE.Mesh(rg, flat({ map: rt, side: THREE.DoubleSide })); rm.receiveShadow = true; scene.add(rm);
  const lots = new Geo(), up = [0, 1, 0], z4 = [[0, 0], [0, 0], [0, 0], [0, 0]], tile = (x, z, w, d, c, y = .16) => { const co = new THREE.Color(c), nx = Math.ceil(w / 5), nz = Math.ceil(d / 5); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = x - w + 2 * w * i / nx, x1 = x0 + 2 * w / nx, a = z - d + 2 * d * j / nz, b = a + 2 * d / nz, P = (u, v) => [u, grid(u, v) + y, v]; lots.quad([P(x0, b), P(x1, b), P(x1, a), P(x0, a)], up, z4, co); } };
  for (const p of LOTS) tile(p.x, p.z, p.w, p.d, p.x === -305 ? '#d8c9a8' : asphalt);
  for (const x of GX) for (const z of GZ) tile(x, z, 7, 7, asphalt);
  for (let x = -790; x < -100; x += 36) tile(x, -550, 9, .6, '#fff4dc', .2);
  for (const e of [-805, -95]) for (let k = -4; k < 5; k++) tile(e, -550 + k * 4.6, 9, 1.2, '#fff4dc', .2);
  for (let i = 0; i < 13; i++) tile(-30 + i * 15, 924, .25, 4, '#fff4dc', .2);
  const lm = lots.mesh(flat({ vertexColors: true })); lm.receiveShadow = true; scene.add(lm);

  // city blocks
  const wall = new Geo(), solidG = new Geo();
  const paints = ['#ffb38a', '#ffd97a', '#8fd3d8', '#f2efe6', '#e98074', '#a9b7e8', '#c9e2b3', '#e7c3e0'];
  const house = (x, z, w, d, h, c) => { const y = grid(x, z); wall.box(x, y, z, w, h, d, c, { t: 4, noTop: 1 }); solidG.box(x, y + h, z, w + .5, .9, d + .5, '#fff4dc'); if (h > 20) solidG.box(x + w * .3, y + h, z - d * .2, 2.4, 3.6, 2.4, '#8d97b8'); addSolid({ x, z, w, d }); };
  const lamps = [], trees = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const x = GX[i] + 45, z = GZ[j] + 45, park = (i * 7 + j * 3) % 9 === 4, plaza = i === 3 && j === 3; if (plaza) continue;
    solidG.box(x, 6, z, 37, .14, 37, park ? '#8cc152' : '#d8d0bf');
    for (const [a, b] of [[-36, 0], [36, 0], [0, -36], [0, 36]]) lamps.push([x + a, z + b, a ? Math.sign(a) : 0, b ? Math.sign(b) : 0]);
    if (park) { for (let k = 0; k < 9; k++) trees.push([x - 24 + (k % 3) * 24 + rnd() * 6, z - 24 + (k / 3 | 0) * 24 + rnd() * 6, .8 + rnd() * .4, 0]); continue; }
    const core = 1 - Math.hypot(i - 2.5, j - 2.5) / 4;
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const w = 11 + rnd() * 3.5, d = 11 + rnd() * 3.5; house(x + a * 17.5, z + b * 17.5, w, d, 4 * Math.round(2 + rnd() * 3 + core * 13 * (.4 + rnd())), paints[rnd() * 8 | 0]); }
  }
  // airport: terminal, tower, hangars
  house(-450, -455, 80, 10, 12, '#f2efe6'); house(-262, -478, 5, 5, 36, '#ffd97a'); solidG.box(-262, 43.5, -478, 8, 5, 8, '#22b8c7');
  for (const x of [-700, -640, -580]) { solidG.box(x, 7, -492, 22, 13, 16, '#ff8a5c'); solidG.box(x, 7, -508.2, 16, 10, .4, '#3b4263'); addSolid({ x, z: -492, w: 22, d: 16 }); }
  // harbour: containers and a crane
  const cc = ['#ff4d4d', '#22b8c7', '#ffcf33', '#35c98a', '#ff8a5c'];
  for (const [x, z, k] of [[-30, 790, 2], [-30, 799, 1], [-14, 790, 1], [140, 800, 3], [140, 809, 2], [150, 840, 1], [-35, 880, 2], [-35, 910, 1]]) { for (let l = 0; l < k; l++) { solidG.box(x, 5 + l * 3.4, z, 6.5, 3.3, 1.9, cc[(l + Math.abs(x + z)) % 5]); for (let r = -5; r < 6; r += 2) solidG.box(x + r, 5.2 + l * 3.4, z, .12, 2.9, 2, '#1d1b3a'); } addSolid({ x, z, w: 6.5, d: 1.9 }); }
  for (const [x, z] of [[152, 870], [152, 900]]) { solidG.box(x, 5, z, 1.2, 34, 1.2, '#ff4d4d'); addSolid({ x, z, w: 1.2, d: 1.2 }); } solidG.box(152, 39, 885, 2, 3, 40, '#ff4d4d');
  // ramps
  for (const r of RAMPS) { const y = grid(r.x, r.z), s = Math.sin(r.a), c = Math.cos(r.a), P = (a, b, f) => [r.x + a * c + f * s, y + b, r.z - a * s + f * c], l = r.l / 2, w = r.w, n = Math.hypot(r.h, r.l), nn = [-s * r.h / n, r.l / n, -c * r.h / n];
    for (let k = 0; k < 6; k++) { const f0 = k / 6, f1 = (k + 1) / 6, F = f => -l + f * r.l; solidG.quad([P(-w, f1 * r.h + .1, F(f1)), P(-w, f0 * r.h + .1, F(f0)), P(w, f0 * r.h + .1, F(f0)), P(w, f1 * r.h + .1, F(f1))], nn, z4, new THREE.Color(k % 2 ? '#fff4dc' : '#ff4d4d')); }
    const k = new THREE.Color('#3b4263'); solidG.quad([P(w, 0, l), P(w, r.h, l), P(-w, r.h, l), P(-w, 0, l)], [s, 0, c], z4, k); for (const e of [-w, w]) solidG.quad([P(e, 0, -l), P(e, 0, l), P(e, r.h, l), P(e, 0, -l)], [c * Math.sign(e), 0, -s * Math.sign(e)], z4, k); }
  // guard rail on the outer side of the mountain road
  roads[1].pts.forEach((p, i) => { if (i % 2 || i > roads[1].pts.length - 14 || i < 6) return; const o = [-1, 1].map(s => [p.x - p.tz * (p.w + 1.6) * s, p.z + p.tx * (p.w + 1.6) * s]).sort((a, b) => Math.hypot(b[0] - MT.x, b[1] - MT.z) - Math.hypot(a[0] - MT.x, a[1] - MT.z))[0]; const nr = nearRoad(o[0], o[1]); if (nr.d < nr.p.w + .9) return; const y = grid(o[0], o[1]); solidG.box(o[0], y, o[1], .15, .8, .15, '#59627f'); solidG.box(o[0], y + .5, o[1], .12, .45, 4.2, i % 8 ? '#e8ecf5' : '#ff4d4d', { a: Math.atan2(p.tx, p.tz) }); addSolid({ x: o[0], z: o[1], r: .9, rail: 1 }); });

  const wt = canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#3b4a7a'; c.fillRect(16, 14, 32, 34); c.fillStyle = '#7fb4d8'; c.fillRect(16, 14, 32, 12); });
  const we = canvasTex(256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) if (rnd() > .4) { c.fillStyle = ['#ffd97a', '#ffb45c', '#bfe9ff'][i % 3]; c.fillRect((i % 4) * 64 + 16, (i / 4 | 0) * 64 + 14, 32, 34); } });
  // the lit-window picture spans 4x4 windows, so its coordinates are a quarter of the wall's
  const wm = lam({ map: wt, vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: we });
  wm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= texture2D(emissiveMap, vUv * .25).rgb;'); };
  night.push(v => { wm.emissiveIntensity = v; });
  const sm1 = solidG.mesh(lam({ vertexColors: true, side: THREE.DoubleSide })), wl = wall.mesh(wm); for (const m of [sm1, wl]) { m.castShadow = m.receiveShadow = true; scene.add(m); }

  // instanced plants, rocks and lamps
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const inst = (g, m, list, f, shadow = true) => { const o = new THREE.InstancedMesh(g, m, list.length); list.forEach((e, i) => { const r = f(e, i); Q.setFromEuler(E.set(0, r.a || 0, 0)); o.setMatrixAt(i, M.compose(v3(...r.p), Q, r.s.length ? v3(...r.s) : v3(r.s, r.s, r.s))); if (r.c) o.setColorAt(i, q.set(r.c)); }); o.castShadow = shadow; o.frustumCulled = false; scene.add(o); return o; };
  const pines = [], cacti = [], rocks = [], palms = [];
  const free = (x, z, m) => { const n = nearRoad(x, z); return (!n || n.d > n.p.w + m) && !PADS.some(p => inRect(p, x, z, 12)) && !LOTS.some(p => inRect(p, x, z, 8)) && !RAMPS.some(r => Math.hypot(x - r.x, z - r.z) < 45); };
  for (let k = 0; k < 5200; k++) {
    const x = (rnd() * 2 - 1) * 1180, z = (rnd() * 2 - 1) * 1180, h = grid(x, z), s = .8 + rnd() * .6; if (h < 2.6 || !free(x, z, 5)) continue;
    const dune = Math.hypot((x - 530) * .85, z - 440) < 360, hill = Math.hypot(x - MT.x, z - MT.z) < 400;
    if (dune) { if (rnd() < .16) (rnd() < .6 ? cacti : rocks).push([x, z, s]); } else if (h < 5 && Math.hypot(x, z) > 950) { if (rnd() < .5) palms.push([x, z, s]); } else if (hill) { if (rnd() < .55) pines.push([x, z, s * 1.15]); } else if (Math.sin(x / 70) * Math.cos(z / 60) > .15 || rnd() < .12) (rnd() < .3 ? pines : trees).push([x, z, s]);
  }
  for (const l of [trees, pines, palms, cacti]) for (const t of l) addSolid({ x: t[0], z: t[1], r: .55 }); for (const t of rocks) addSolid({ x: t[0], z: t[1], r: 1.7 * t[2] });
  const at = (dy, s = 1) => t => ({ p: [t[0], grid(t[0], t[1]) + dy * t[2], t[1]], s: t[2] * s, a: t[0] }), trunk = lam({ color: '#8a5a3a' }), leaf = lam(), facet = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
  const tint = (f, cs) => (t, i) => ({ ...f(t), c: cs[i % cs.length] });
  inst(new THREE.CylinderGeometry(.35, .5, 3, 5), trunk, trees.concat(pines), at(1.4));
  inst(facet(new THREE.IcosahedronGeometry(2.5, 1)), leaf, trees, tint(at(4.6), ['#5fae4e', '#79bd4c', '#4b9a55', '#ff9e57']));
  inst(facet(new THREE.ConeGeometry(2.5, 4.6, 7)), leaf, pines, tint(at(4), ['#2f8060', '#3b9168', '#2a7258'])); inst(facet(new THREE.ConeGeometry(1.8, 3.8, 7)), leaf, pines, tint(at(6.4), ['#3b9168', '#4aa374', '#35856a']));
  inst(new THREE.CylinderGeometry(.22, .38, 7, 5), trunk, palms, at(3.4));
  const pg = facet(new THREE.ConeGeometry(3.3, 1.3, 7)); inst(pg, leaf, palms, tint(at(7), ['#4aa35a', '#5fb552']));
  const cg = new Geo(); cg.box(0, 0, 0, .4, 4, .4, '#fff'); cg.box(1, 1.6, 0, .9, .5, .3, '#fff'); cg.box(1.6, 1.6, 0, .3, 1.6, .3, '#fff'); cg.box(-1, 2.2, 0, .8, .45, .3, '#fff'); cg.box(-1.5, 2.2, 0, .28, 1.2, .28, '#fff');
  inst(cg.mesh().geometry, lam({ color: '#4c9a62' }), cacti, at(0)); inst(facet(new THREE.DodecahedronGeometry(1.9)), lam({ color: '#c9794e' }), rocks, at(.5));
  for (const l of lamps) addSolid({ x: l[0], z: l[1], r: .25 });
  inst(new THREE.CylinderGeometry(.12, .18, 7.5, 5), lam({ color: '#3b4263' }), lamps, l => ({ p: [l[0], 9.8, l[1]], s: 1 }));
  const bulb = new THREE.MeshBasicMaterial({ color: '#fff4dc' }); inst(new THREE.BoxGeometry(1.5, .3, 1.5), bulb, lamps, l => ({ p: [l[0] + l[2] * .7, 13.5, l[1] + l[3] * .7], s: 1 }), false);
  const pool = new THREE.MeshBasicMaterial({ color: '#ffd97a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const pq = new THREE.PlaneGeometry(22, 22); pq.rotateX(-PI / 2); const pools = inst(pq, pool, lamps, l => ({ p: [l[0] + l[2] * 5, 6.26, l[1] + l[3] * 5], s: 1 }), false);
  night.push(v => { pool.opacity = v * .4; pools.visible = v > 0; });

  // the channel's question mark, giant, in the city plaza
  const mark = questionMark(2.6); mark.position.set(-305, 13, 345); scene.add(mark); const base = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 1.6, 20), lam({ color: '#22b8c7' })); base.position.set(-305, 6.8, 345); base.castShadow = true; scene.add(base); addSolid({ x: -305, z: 345, r: 7 });
  // parked airliner, and one circling the island
  const plane = airliner(); plane.position.set(-470, 10.8, -497); plane.rotation.y = PI / 2; scene.add(plane); addSolid({ x: -470, z: -497, w: 17, d: 2.6 });
  const flyer = airliner(); scene.add(flyer);
  // clouds
  const cl1 = []; for (let i = 0; i < 26; i++) { const a = rnd() * 7, r = 500 + rnd() * 1500, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 210 + rnd() * 130, s = 14 + rnd() * 16; for (let k = -1; k < 2; k++) cl1.push([x + k * s * 1.1, y - Math.abs(k) * s * .2, z + k * 5, s * (1 - Math.abs(k) * .35)]); }
  const cm = new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#555' }); inst(new THREE.IcosahedronGeometry(1, 2), cm, cl1, e => ({ p: e.slice(0, 3), s: [e[3] * 1.5, e[3] * .6, e[3]] }), false);

  return { mark, flyer, setNight: v => { night.forEach(f => f(v)); bulb.color.set(v ? '#fff2b8' : '#fff4dc'); cm.emissive.set(v ? '#1b2050' : '#666'); }, seaMat: sea.material };
}
function questionMark(s, mat) {
  const m = mat || lam({ color: '#ffcf33', emissive: '#7a5a00' }), g = new THREE.Group(), pts = [[-1.5, 1.4], [-1.2, 2.5], [0, 3], [1.3, 2.5], [1.5, 1.3], [.6, .3], [0, -.4], [0, -1.1]].map(p => new THREE.Vector3(p[0], p[1], 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, .5, 8), m), new THREE.Mesh(new THREE.SphereGeometry(.62, 12, 8), m)); g.children[1].position.y = -2.3; for (const e of [pts[0], pts[7]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 6), m); b.position.copy(e); g.add(b); }
  g.children.forEach(c => c.castShadow = true); g.scale.setScalar(s); return g;
}
function airliner() {
  const g = new THREE.Group(), w = lam({ color: '#fff' }), r = lam({ color: '#ff4d4d' }), add = (ge, m, x, y, z, f) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); f && f(o); o.castShadow = true; g.add(o); };
  add(new THREE.CylinderGeometry(2.3, 2.3, 26, 14), w, 0, 0, 0, o => o.rotation.x = PI / 2); add(new THREE.SphereGeometry(2.3, 14, 10), w, 0, 0, 13, o => o.scale.z = 1.7); add(new THREE.ConeGeometry(2.3, 8, 14), w, 0, .4, -16.9, o => o.rotation.x = -PI / 2);
  add(new THREE.BoxGeometry(32, .5, 4.5), w, 0, -.8, 0); add(new THREE.BoxGeometry(11, .4, 2.6), w, 0, 1, -17); add(new THREE.BoxGeometry(.5, 6, 4), r, 0, 4, -17, o => o.rotation.x = -.35);
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(1, 1, 3.6, 10), r, s * 6, -2, 1.4, o => o.rotation.x = PI / 2); add(new THREE.BoxGeometry(.1, .8, 22), lam({ color: '#3b4a7a' }), s * 2.27, .6, 0); }
  return g;
}
return { build, ground, grid, onRoad, nearRoad, solids, roads, questionMark, LOTS, RAMPS, MT, PADS, SIZE, HALF, sm, cl, lp, H, V, CELL, vi, spiral, desert, ring, canvasTex, lam };
})();
