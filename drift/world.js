// The island: ground heights, roads, buildings, trees, props. x is east, z is south, y is up, units are metres.
const World = (() => {
const SIZE = 2700, N = 300, CELL = SIZE / N, HALF = SIZE / 2, PI = Math.PI;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); /* also falls when a > b */ return k * k * (3 - 2 * k); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---- flat areas and natural ground
const PADS = [ // x, z, half width, half depth, height
  { n: 'City', x: -350, z: 300, w: 300, d: 300, h: 6 },
  { n: 'Airport', x: -450, z: -550, w: 370, d: 75, h: 7 },
  { n: 'Harbour', x: 60, z: 850, w: 120, d: 85, h: 5 },
];
const MT = { x: 480, z: -420, r: 430, h: 120 };
const wob = a => 28 * Math.sin(3 * a + 1) + 16 * Math.sin(5 * a);
const bump = (x, z) => 1.1 * Math.sin(x * .061 + 2 * Math.sin(z * .023)) * Math.sin(z * .053 + 1.7 * Math.sin(x * .031)) + .55 * Math.sin(x * .13 + z * .07) * Math.sin(z * .15 - x * .05);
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
for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const x = i * CELL - HALF, z = j * CELL - HALF, q = vi(i, j); const pad = PADS.reduce((m, p) => Math.min(m, Math.hypot(Math.max(0, Math.abs(x - p.x) - p.w), Math.max(0, Math.abs(z - p.z) - p.d))), 1e9), open = sm(10, 50, pad); H[q] = lp(RH[q], natural(x, z) + bump(x, z) * 1.3 * open, sm(12, 46, RD[q])) + open * 1.1 * sm(11, 19, RD[q]) * sm(38, 22, RD[q]) * (.5 + .5 * Math.sin(x * .03 + z * .041)); }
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
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.encoding = THREE.sRGBEncoding; return t; };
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
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const g = (i, j) => H[((j + h) % h) * w + (i + w) % w], dx = (g(x - 1, y) - g(x + 1, y)) * depth, dy = (g(x, y + 1) - g(x, y - 1)) * depth, l = Math.hypot(dx, dy, 1), k = (y * w + x) * 4; s[k] = 127.5 + 127.5 * dx / l; s[k + 1] = 127.5 + 127.5 * dy / l; s[k + 2] = 127.5 + 127.5 / l; s[k + 3] = 255; } b.putImageData(d, 0, 0);
  const [map, normalMap, rm] = C.map((c, i) => { const t = new THREE.CanvasTexture(c.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (!i) t.encoding = THREE.sRGBEncoding; return t; }); return { map, normalMap, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 };
}
let seed2 = 99; const rn2 = () => (seed2 = (seed2 * 48271) % 2147483647) / 2147483647; // for details, so that they never move the island about
const mergeG = list => { const P = [], N = [], T = [], C = []; for (let [g, c = '#fff'] of list) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, k = new THREE.Color(c); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); T.push(...g.attributes.uv.array); for (let i = 0; i < n; i++) C.push(k.r, k.g, k.b); } const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g; };

function build(scene) {
  const night = []; // materials that light up after dark
  // ground, in chunks so that what is behind you is skipped
  const C = { sea: '#8f7f5c', sand: '#c9b184', grass: '#66733c', dark: '#43572e', dune: '#c98f58', rock: '#7a6a5a', high: '#86745f', city: '#85837c' }; for (const k in C) C[k] = new THREE.Color(C[k]);
  const col = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3), q = new THREE.Color();
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const k = vi(i, j), x = i * CELL - HALF, z = j * CELL - HALF, h = H[k], dx = (H[vi(Math.min(N, i + 1), j)] - H[vi(Math.max(0, i - 1), j)]) / (2 * CELL), dz = (H[vi(i, Math.min(N, j + 1))] - H[vi(i, Math.max(0, j - 1))]) / (2 * CELL), l = Math.hypot(dx, 1, dz);
    nor.set([-dx / l, 1 / l, -dz / l], k * 3);
    q.copy(C.grass).lerp(C.dark, sm(-.4, .8, Math.sin(x / 70) * Math.cos(z / 60) + sm(30, 80, h)));
    q.lerp(C.dune, 1 - sm(300, 420, Math.hypot((x - 530) * .85, z - 440))); q.lerp(C.high, sm(85, 115, h)); q.lerp(C.rock, sm(.32, .55, Math.hypot(dx, dz)));
    if (inRect(PADS[0], x, z, -10)) q.copy(C.city);
    q.lerp(C.sand, 1 - sm(2.2, 4.5, h)); q.lerp(C.sea, 1 - sm(-3, 0, h)); q.multiplyScalar(.96 + .07 * rnd()); col.set([q.r, q.g, q.b], k * 3);
  }
  const gm = lam({ vertexColors: true, roughness: .96 }, 'ground'), CH = 25;
  for (let cj = 0; cj < N; cj += CH) for (let ci = 0; ci < N; ci += CH) {
    const p = [], n = [], c = [], id = []; let top = -99;
    for (let j = cj; j <= cj + CH; j++) for (let i = ci; i <= ci + CH; i++) { const k = vi(i, j); p.push(i * CELL - HALF, H[k], j * CELL - HALF); n.push(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]); c.push(col[k * 3], col[k * 3 + 1], col[k * 3 + 2]); top = Math.max(top, H[k]); }
    if (top < -8) continue;
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { const a = j * (CH + 1) + i, b = a + 1, d = a + CH + 1; id.push(a, d, b, b, d, d + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id);
    const m = new THREE.Mesh(g, gm); m.receiveShadow = true; scene.add(m);
  }
  const sea = new THREE.Mesh(new THREE.CircleGeometry(4200, 40), lam({ color: '#0d4a5c', roughness: .07, metalness: .1 }, 'sea')); sea.rotation.x = -PI / 2; scene.add(sea);

  // roads laid on the ground
  const asphalt = '#686a6e', rt = canvasTex(128, 256, (c, w, h) => { c.fillStyle = asphalt; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? '#ffffff0a' : '#00000012'; c.fillRect(rnd() * w, rnd() * h, 3, 3); } for (const x of [.2, .34, .64, .79]) { const g = c.createLinearGradient(w * x - 9, 0, w * x + 9, 0); g.addColorStop(0, '#0000'); g.addColorStop(.5, '#0a0a1040'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(w * x - 9, 0, 18, h); } c.fillStyle = '#e4e0d2'; c.fillRect(5, 0, 4, h); c.fillRect(w - 9, 0, 4, h); c.fillStyle = '#ffcf33'; c.fillRect(w / 2 - 2, 0, 4, h * .5); });
  const flat = (o) => lam({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .82, ...o }, 'road');
  const pos = [], uv = [], id = [], CR = 6;
  for (const r of roads) { const b0 = pos.length / 3; r.pts.forEach((p, i) => { for (let k = 0; k <= CR; k++) { const o = (k / CR * 2 - 1) * p.w, x = p.x - p.tz * o, z = p.z + p.tx * o; pos.push(x, grid(x, z) + .1, z); uv.push(k / CR, p.s / 14); if (i && k) { const a = b0 + i * (CR + 1) + k, e = a - CR - 1; id.push(e - 1, e, a - 1, e, a, a - 1); } } }); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(id); rg.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const rm = new THREE.Mesh(rg, flat({ map: rt, side: THREE.DoubleSide })); rm.receiveShadow = true; scene.add(rm);
  const lots = new Geo(), up = [0, 1, 0], z4 = [[0, 0], [0, 0], [0, 0], [0, 0]], tile = (x, z, w, d, c, y = .16) => { const co = new THREE.Color(c), nx = Math.ceil(w / 5), nz = Math.ceil(d / 5); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = x - w + 2 * w * i / nx, x1 = x0 + 2 * w / nx, a = z - d + 2 * d * j / nz, b = a + 2 * d / nz, P = (u, v) => [u, grid(u, v) + y, v]; lots.quad([P(x0, b), P(x1, b), P(x1, a), P(x0, a)], up, z4, co); } };
  for (const p of LOTS) tile(p.x, p.z, p.w, p.d, p.x === -305 ? '#8d8677' : asphalt);
  for (const x of GX) for (const z of GZ) tile(x, z, 7, 7, asphalt);
  for (let x = -790; x < -100; x += 36) tile(x, -550, 9, .6, '#dcd8cc', .2);
  for (const e of [-805, -95]) for (let k = -4; k < 5; k++) tile(e, -550 + k * 4.6, 9, 1.2, '#dcd8cc', .2);
  for (let i = 0; i < 13; i++) tile(-30 + i * 15, 924, .25, 4, '#dcd8cc', .2);
  const lm = lots.mesh(flat({ vertexColors: true })); lm.receiveShadow = true; scene.add(lm);

  // city blocks
  const walls = [0, 1, 2, 3].map(() => new Geo()), tanks = [], solidG = new Geo();
  const paints = ['#b98f72', '#c7b28a', '#8f9ea0', '#c4bfb2', '#9c6552', '#8a90a3', '#a3a98f', '#b39c9c'], signs = [];
  const NEON = [['CHAI', '#ff9a3c'], ['DHABA', '#ff4a5e'], ['CINEMA', '#c86bff'], ['MOMOS', '#4dffb0'], ['MUSIC', '#ff5fd0'], ['PAAN', '#58ff7a'], ['HOTEL', '#55d8ff'], ['WHAT IF?', '#ffd23c']];
  const house = (x, z, w, d, h, c, out) => { const y = grid(x, z), f = h >= 36 && rn2() < .6 ? 2 : h > 24 ? [0, 3][rn2() * 2 | 0] : [0, 1, 1, 3][rn2() * 4 | 0]; walls[f].box(x, y, z, w, h, d, f === 1 ? '#ffffff' : f === 2 ? ['#ffffff', '#cfe0e6', '#d9d2c4'][rn2() * 3 | 0] : c, { t: 4, noTop: 1 });
    if (f !== 2 && h < 60) for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (rn2() < .55) { const l = sx ? d : w, n = Math.round(l * 2 / 4), o = -l + (rn2() * n | 0) * (2 * l / n) + l / n, px = x + sx * (w + .55) + sz * o, pz = z + sz * (d + .55) + sx * o, a = sx ? .55 : 1.7, b = sx ? 1.7 : .55; for (let k = 8; k < h - 2; k += 4) { solidG.box(px, y + k - .1, pz, a, .16, b, '#8f8a80'); solidG.box(px + sx * .5, y + k + .06, pz + sz * .5, sx ? .04 : 1.7, .95, sz ? .04 : 1.7, f === 1 ? '#3a3d42' : '#b5afa3'); } }
    if (out && f !== 2) { const [sx, sz] = out, k = ['#8f2f2a', '#2c6a58', '#b07a2a', '#2f4f7a'][rn2() * 4 | 0]; solidG.box(x + sx * (w + .8), y + 3, z + sz * (d + .8), sx ? .85 : w * .8, .14, sz ? .85 : d * .8, k); solidG.box(x + sx * (w + 1.6), y + 2.65, z + sz * (d + 1.6), sx ? .05 : w * .8, .4, sz ? .05 : d * .8, k); }
    for (let k = rn2() * 3 | 0; k > 0; k--) tanks.push([x + (rn2() - .5) * w * 1.3, y + h + .8, z + (rn2() - .5) * d * 1.3]); solidG.box(x, y + h, z, w + .45, .8, d + .45, '#a7a196'); solidG.box(x, y + 3.7, z, w + .35, .35, d + .35, '#6d6a66'); solidG.box(x, y, z, w + .12, .7, d + .12, '#5a5753');
    if (h > 14) { solidG.box(x + w * .3, y + h, z - d * .2, 2.2, 3.4, 2.2, '#77787c'); solidG.box(x - w * .4, y + h, z + d * .35, .12, 6, .12, '#3a3b40'); } addSolid({ x, z, w, d });
    if (out && rnd() < 1) { const n = NEON.length, k = rnd() * n | 0, flat = rnd() < .55, sx = out[0], sz = out[1]; signs.push(flat ? { x: x + sx * (w + .5), z: z + sz * (d + .5), y: y + 5.3, w: 7, h: 1.9, a: Math.atan2(sx, sz), k } : { x: x + sx * (w + 1.2) + sz * w * .7, z: z + sz * (d + 1.2) + sx * d * .7, y: y + 9.5, w: 1.7, h: 7.5, a: Math.atan2(sz, -sx), k, v: 1 }); } };
  const lamps = [], trees = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const x = GX[i] + 45, z = GZ[j] + 45, park = (i * 7 + j * 3) % 9 === 4, plaza = i === 3 && j === 3; if (plaza) continue;
    solidG.box(x, 6, z, 37, .14, 37, park ? '#5f7338' : '#96928a');
    for (const [a, b] of [[-36, 0], [36, 0], [0, -36], [0, 36]]) lamps.push([x + a, z + b, a ? Math.sign(a) : 0, b ? Math.sign(b) : 0]);
    if (park) { for (let k = 0; k < 9; k++) trees.push([x - 24 + (k % 3) * 24 + rnd() * 6, z - 24 + (k / 3 | 0) * 24 + rnd() * 6, .8 + rnd() * .4, 0]); continue; }
    const core = 1 - Math.hypot(i - 2.5, j - 2.5) / 4;
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const w = 11 + rnd() * 3.5, d = 11 + rnd() * 3.5; house(x + a * 17.5, z + b * 17.5, w, d, 4 * Math.round(2 + rnd() * 3 + core * 13 * (.4 + rnd())), paints[rnd() * 8 | 0], rnd() < .5 ? [a, 0] : [0, b]); if (rnd() < .6) signs.push({ x: x + a * 33.2, z: z + b * (12 + rnd() * 8), y: 6 + 5.2, w: 6, h: 1.7, a: a * PI / 2, k: rnd() * 8 | 0 }); }
  }
  // airport: terminal, tower, hangars
  house(-450, -455, 80, 10, 12, '#c4bfb2'); house(-262, -478, 5, 5, 36, '#c7b28a'); solidG.box(-262, 43.5, -478, 8, 5, 8, '#2a4650');
  for (const x of [-700, -640, -580]) { solidG.box(x, 7, -492, 22, 13, 16, '#8d959b'); solidG.box(x, 7, -508.2, 16, 10, .4, '#3b4263'); addSolid({ x, z: -492, w: 22, d: 16 }); }
  // harbour: containers and a crane
  const cc = ['#9c3a30', '#2c6a78', '#b98a2c', '#3c7a58', '#a8582f'];
  for (const [x, z, k] of [[-30, 790, 2], [-30, 799, 1], [-14, 790, 1], [140, 800, 3], [140, 809, 2], [150, 840, 1], [-35, 880, 2], [-35, 910, 1]]) { for (let l = 0; l < k; l++) { solidG.box(x, 5 + l * 3.4, z, 6.5, 3.3, 1.9, cc[(l + Math.abs(x + z)) % 5]); for (let r = -5; r < 6; r += 2) solidG.box(x + r, 5.2 + l * 3.4, z, .12, 2.9, 2, '#1d1b3a'); } addSolid({ x, z, w: 6.5, d: 1.9 }); }
  for (const [x, z] of [[152, 870], [152, 900]]) { solidG.box(x, 5, z, 1.2, 34, 1.2, '#b0452f'); addSolid({ x, z, w: 1.2, d: 1.2 }); } solidG.box(152, 39, 885, 2, 3, 40, '#b0452f');
  // ramps
  for (const r of RAMPS) { const y = grid(r.x, r.z), s = Math.sin(r.a), c = Math.cos(r.a), P = (a, b, f) => [r.x + a * c + f * s, y + b, r.z - a * s + f * c], l = r.l / 2, w = r.w, n = Math.hypot(r.h, r.l), nn = [-s * r.h / n, r.l / n, -c * r.h / n];
    for (let k = 0; k < 6; k++) { const f0 = k / 6, f1 = (k + 1) / 6, F = f => -l + f * r.l; solidG.quad([P(-w, f1 * r.h + .1, F(f1)), P(-w, f0 * r.h + .1, F(f0)), P(w, f0 * r.h + .1, F(f0)), P(w, f1 * r.h + .1, F(f1))], nn, z4, new THREE.Color(k % 2 ? '#d9d5c8' : '#b8382e')); }
    const k = new THREE.Color('#3b4263'); solidG.quad([P(w, 0, l), P(w, r.h, l), P(-w, r.h, l), P(-w, 0, l)], [s, 0, c], z4, k); for (const e of [-w, w]) solidG.quad([P(e, 0, -l), P(e, 0, l), P(e, r.h, l), P(e, 0, -l)], [c * Math.sign(e), 0, -s * Math.sign(e)], z4, k); }
  // guard rail on the outer side of the mountain road
  roads[1].pts.forEach((p, i) => { if (i % 2 || i > roads[1].pts.length - 14 || i < 6) return; const o = [-1, 1].map(s => [p.x - p.tz * (p.w + 1.6) * s, p.z + p.tx * (p.w + 1.6) * s]).sort((a, b) => Math.hypot(b[0] - MT.x, b[1] - MT.z) - Math.hypot(a[0] - MT.x, a[1] - MT.z))[0]; const nr = nearRoad(o[0], o[1]); if (nr.d < nr.p.w + .9) return; const y = grid(o[0], o[1]); solidG.box(o[0], y, o[1], .15, .8, .15, '#59627f'); solidG.box(o[0], y + .5, o[1], .12, .45, 4.2, i % 8 ? '#a9adb3' : '#b8382e', { a: Math.atan2(p.tx, p.tz) }); addSolid({ x: o[0], z: o[1], r: .9, rail: 1 }); });

  // facade: 4x4 windows with frames, sills, curtains and stains; glass is smooth, plaster is rough
  const each = f => { for (let i = 0; i < 16; i++) f((i % 4) * 128, (i / 4 | 0) * 128, i); };
  const win = (put, a, x, y, i, frame, o = {}) => { const X = x + (o.x || 30), Y = y + (o.y || 22), W = o.w || 68, Hh = o.h || 78; put(X, Y, W, Hh, frame, .42, .45, .5); put(X + 4, Y + 4, W - 8, Hh - 8, '#26323c', .12, .07, .25); const g = a.createLinearGradient(0, Y, 0, Y + Hh); g.addColorStop(0, '#5b6f80'); g.addColorStop(1, '#18212b'); a.fillStyle = g; a.fillRect(X + 4, Y + 4, W - 8, Hh - 8); if (i % 3 === 1) put(X + 4, Y + 4, 20, Hh - 8, '#8f8674', null, .4); if (i % 5 === 2) for (let k = 0; k < 8; k++) put(X + 4, Y + 6 + k * 6, W - 8, 3, '#8d8a80', null, .5); put(X + W / 2 - 2, Y + 4, 4, Hh - 8, frame, .42, .45, .5); put(X + 4, Y + 32, W - 8, 3, frame, .4, .45, .5); };
  const speck = (put, n, lo, hi) => { for (let i = 0; i < n; i++) put(rn2() * 512, rn2() * 512, 2 + rn2() * 9, 2 + rn2() * 6, i % 2 ? '#0000000b' : '#ffffff0d', null, null); for (let i = 0; i < n; i++) put(rn2() * 512, rn2() * 512, 2, 2, null, lo + rn2() * (hi - lo), null); };
  const skins = [
    surface(512, 512, (put, a) => { put(0, 0, 512, 512, '#e6e1d8', .6, .9); speck(put, 2600, .54, .66); for (let i = 0; i < 4; i++) put(0, i * 128 + 122, 512, 6, '#b9b2a6', .8, .85); each((x, y, i) => { put(x + 22, y + 14, 84, 92, '#d6cfc3', .78, .85); win(put, a, x, y, i, '#77736c'); put(x + 20, y + 100, 88, 8, '#cbc5b9', 1, .8); put(x + 28, y + 108, 5, 18, '#00000022', null, null); if (i % 7 === 3) { put(x + 105, y + 74, 21, 20, '#b9b9b5', 1, .4, .3); for (let k = 0; k < 5; k++) put(x + 107, y + 77 + k * 3, 17, 1.5, '#4c4f53', .7, .5, .3); } }); }),
    surface(512, 512, (put, a) => { put(0, 0, 512, 512, '#8d8378', .3, .95); for (let r = 0; r < 64; r++) for (let q = -1; q < 26; q++) { const t = rn2(); put(q * 20.48 + (r % 2) * 10.24, r * 8, 19, 6.6, `rgb(${120 + t * 48 | 0},${58 + t * 30 | 0},${42 + t * 22 | 0})`, .62 + rn2() * .3, .85 + rn2() * .1); } each((x, y, i) => { put(x + 24, y + 12, 80, 10, '#b3a897', 1, .8); win(put, a, x, y, i, '#d8d4ca'); put(x + 22, y + 100, 84, 7, '#b3a897', 1, .8); }); }),
    surface(512, 512, (put, a) => { put(0, 0, 512, 512, '#6d767c', .8, .3, .9); each((x, y, i) => { for (let k = 0; k < 2; k++) { const X = x + 3 + k * 64; put(X, y + 3, 58, 92, '#48606e', .4, .05 + rn2() * .05, .72); const g = a.createLinearGradient(X, y, X + 58, y + 92); g.addColorStop(0, '#7f9aa8'); g.addColorStop(1, '#4b6474'); a.fillStyle = g; a.fillRect(X, y + 3, 58, 92); put(X, y + 99, 58, 26, '#39454d', .45, .22, .7); if (rn2() < .3) put(X, y + 3, 58, 14 + rn2() * 40, '#a9b3b2', null, .3, .1); } }); }, 1.6),
    surface(512, 512, (put, a) => { put(0, 0, 512, 512, '#bcb6ab', .7, .82); speck(put, 2200, .64, .74); for (let i = 0; i < 8; i++) { put(0, i * 64, 512, 2, '#77716a', .3, .95); put(i * 64, 0, 2, 512, '#77716a', .3, .95); } each((x, y, i) => { win(put, a, x, y, i, '#3b3e42', { x: 12, y: 28, w: 104, h: 62 }); put(x + 10, y + 91, 108, 5, '#8f897f', 1, .7); }); }),
  ];
  const we = canvasTex(256, 256, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); each((x, y, i) => { if (rnd() > .5) return; const g = c.createLinearGradient(0, y / 2 + 13, 0, y / 2 + 48), q = ['#ffd08a', '#ffb060', '#cfe4ff', '#ffc070'][i % 4]; g.addColorStop(0, q); g.addColorStop(1, '#5a3a1c'); c.fillStyle = g; c.fillRect(x / 2 + 17, y / 2 + 13, 14, 35); c.fillRect(x / 2 + 33, y / 2 + 13, 14, 35); }); });
  const wms = skins.map(o => lam({ ...o, vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: we }, 'wall'));
  night.push(v => { wms.forEach(m => m.emissiveIntensity = v * 1.1); });
  // neon signs, each with its glow thrown on the wall behind
  const nt = canvasTex(1024, 1024, (c) => { NEON.forEach(([t, q], i) => { for (const vert of [0, 1]) { const x = vert ? 512 + (i % 4) * 128 : (i % 2) * 256, y = vert ? (i / 4 | 0) * 512 : (i / 2 | 0) * 70, w = vert ? 116 : 256, h = vert ? 512 : 70; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#0b0c12'; c.fillRect(x, y, w, h); c.strokeStyle = c.fillStyle = c.shadowColor = q; c.shadowBlur = 12; c.lineWidth = 4; c.strokeRect(x + 7, y + 7, w - 14, h - 14); c.textAlign = 'center'; c.textBaseline = 'middle'; if (vert) { const l = [...t.replace(' ', '')], z = Math.min(76, 440 / l.length); c.font = z + 'px L'; l.forEach((ch, k) => c.fillText(ch, x + w / 2, y + h / 2 + (k - (l.length - 1) / 2) * z * 1.05)); } else { c.font = '44px L'; c.fillText(t, x + w / 2, y + h / 2 + 2); } c.restore(); } }); });
  const sg = new Geo(), hg = new Geo(), w1 = new THREE.Color('#fff'); for (const e of signs) { const c = Math.cos(e.a), n = Math.sin(e.a), i = e.k, u0 = e.v ? (512 + (i % 4) * 128) / 1024 : (i % 2) / 4, u1 = u0 + (e.v ? 116 / 1024 : .25), v1 = 1 - (e.v ? (i / 4 | 0) * .5 : (i / 2 | 0) * 70 / 1024), v0 = v1 - (e.v ? .5 : 70 / 1024), P = (a, b, f) => [e.x + a * c + f * n, e.y + b, e.z - a * n + f * c], W = e.w / 2, Hh = e.h / 2, uv4 = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    sg.quad([P(-W, -Hh, .15), P(W, -Hh, .15), P(W, Hh, .15), P(-W, Hh, .15)], [n, 0, c], uv4, w1); sg.quad([P(W, -Hh, -.15), P(-W, -Hh, -.15), P(-W, Hh, -.15), P(W, Hh, -.15)], [-n, 0, -c], uv4, w1);
    const g = new THREE.Color(NEON[i][1]), gw = e.v ? 7 : W + 5, gh = Hh + 5; hg.quad([P(-gw, -gh, -.3), P(gw, -gh, -.3), P(gw, gh, -.3), P(-gw, gh, -.3)], [n, 0, c], [[0, 0], [1, 0], [1, 1], [0, 1]], g); }
  const nm = new THREE.MeshBasicMaterial({ map: nt }), glow = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#444'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const hm = new THREE.MeshBasicMaterial({ map: glow, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }), hMesh = hg.mesh(hm); scene.add(sg.mesh(nm), hMesh);
  night.push(v => { nm.color.setScalar(.8 + v * 1.5); hm.color.setScalar(v * .5); hMesh.visible = v > 0; });
  const sm1 = solidG.mesh(lam({ vertexColors: true, side: THREE.DoubleSide, roughness: .75 })), wls = walls.map((g, i) => g.mesh(wms[i])); for (const m of [sm1, ...wls]) { m.castShadow = m.receiveShadow = true; scene.add(m); }

  // instanced plants, rocks and lamps
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // every plant kind is one mesh repeated; split into squares so far or hidden ones are skipped
  const chunks = [], inst = (g, m, list, f, shadow = true, far = 1e9, near = 0) => { const cells = new Map(); list.forEach((e, i) => { const r = f(e, i), k = Math.floor(r.p[0] / 240) * 99 + Math.floor(r.p[2] / 240); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(r); }); const all = [];
    for (const rs of cells.values()) { const bb = new THREE.Box3(); rs.forEach(r => bb.expandByPoint(v3(...r.p))); const gg = new THREE.BufferGeometry(); gg.index = g.index; for (const k in g.attributes) gg.setAttribute(k, g.attributes[k]); gg.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); gg.boundingSphere.radius += 16;
      const o = new THREE.InstancedMesh(gg, m, rs.length); rs.forEach((r, i) => { Q.setFromEuler(E.set(0, r.a || 0, 0)); o.setMatrixAt(i, M.compose(v3(...r.p), Q, r.s.length ? v3(...r.s) : v3(r.s, r.s, r.s))); if (r.c) o.setColorAt(i, q.set(r.c)); }); o.castShadow = shadow; o.receiveShadow = shadow; scene.add(o); all.push(o); if (far < 1e9 || near) chunks.push({ o, c: gg.boundingSphere.center, r: gg.boundingSphere.radius, far, near }); } return all; };
  const pines = [], cacti = [], rocks = [], palms = [];
  const free = (x, z, m) => { const n = nearRoad(x, z); return (!n || n.d > n.p.w + m) && !PADS.some(p => inRect(p, x, z, 12)) && !LOTS.some(p => inRect(p, x, z, 8)) && !RAMPS.some(r => Math.hypot(x - r.x, z - r.z) < 45); };
  for (let k = 0; k < 15800; k++) {
    const x = (rnd() * 2 - 1) * 1180, z = (rnd() * 2 - 1) * 1180, h = grid(x, z), s = .8 + rnd() * .6; if (h < 2.6 || !free(x, z, 5)) continue;
    const dune = Math.hypot((x - 530) * .85, z - 440) < 360, hill = Math.hypot(x - MT.x, z - MT.z) < 400;
    if (dune) { if (rnd() < .06) (rnd() < .6 ? cacti : rocks).push([x, z, s]); } else if (h < 5 && Math.hypot(x, z) > 950) { if (rnd() < .22) palms.push([x, z, s]); } else if (hill) { if (rnd() < .8 && h < 95) pines.push([x, z, s * 1.1]); } else if (Math.sin(x / 110 + 1) * Math.cos(z / 95) > .12) { if (rnd() < .95) pines.push([x, z, s * 1.15]); } else if (rnd() < .13) trees.push([x, z, s]);
  }
  for (const l of [trees, pines, palms, cacti]) for (const t of l) addSolid({ x: t[0], z: t[1], r: .55 }); for (const t of rocks) addSolid({ x: t[0], z: t[1], r: 1.7 * t[2] });
  const at = (dy, s = 1) => t => ({ p: [t[0], grid(t[0], t[1]) + dy * t[2], t[1]], s: t[2] * s, a: t[0] }), trunk = lam({ ...surface(128, 256, put => { put(0, 0, 128, 256, '#3c2c20', .2, .95); for (let i = 0; i < 520; i++) { const t = rn2(); put(rn2() * 128, rn2() * 256, 3 + rn2() * 6, 12 + rn2() * 34, `rgb(${74 + t * 52 | 0},${54 + t * 42 | 0},${40 + t * 32 | 0})`, .4 + t * .6, .8 + rn2() * .2); } }, 3), metalness: 0 }), facet = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
  const tint = (f, cs) => (t, i) => ({ ...f(t), c: cs[i % cs.length] });
  const cards = (list) => { const g = new Geo(), w = new THREE.Color('#fff'); for (const e of list) g.quad(e.v, e.n, [[0, 0], [1, 0], [1, 1], [0, 1]], w); return g.mesh().geometry; }, leafM = (map, cut = .42) => lam({ map, alphaTest: cut, side: THREE.DoubleSide, roughness: .8 }, 'leaf');
  // pine branch, broad-leaf clump, palm frond and grass pictures
  const spray = canvasTex(256, 256, c => { c.lineCap = 'round'; const tw = (x, y, a, l, w) => { c.strokeStyle = '#4a3a2a'; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; c.lineTo(X, Y); c.stroke(); for (let k = 0; k < l / 1.7; k++) { const t = k / (l / 1.7), px = lp(x, X, t), py = lp(y, Y, t); for (const s of [-1, 1]) { c.strokeStyle = ['#3a5a30', '#4a6c38', '#5b7d42', '#314c28'][rnd() * 4 | 0]; c.lineWidth = 1.9; c.beginPath(); c.moveTo(px, py); const b = a + s * (.75 + rnd() * .35), n = 11 + rnd() * 6; c.lineTo(px + Math.cos(b) * n, py + Math.sin(b) * n); c.stroke(); } } }; tw(128, 250, -PI / 2, 226, 5); for (let k = 0; k < 9; k++) { const y = 236 - k * 23, l = (92 - k * 8); for (const s of [-1, 1]) tw(128, y, -PI / 2 + s * 1.02, l, 2.4); } });
  const clump = canvasTex(256, 256, c => { for (let i = 0; i < 520; i++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * 104; c.save(); c.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); c.rotate(rnd() * 7); c.fillStyle = ['#56702f', '#6b8538', '#465d27', '#7f9644'][rnd() * 4 | 0]; c.beginPath(); c.ellipse(0, 0, 11, 5.5, 0, 0, 7); c.fill(); c.restore(); } });
  const frond = canvasTex(256, 128, c => { c.lineCap = 'round'; c.strokeStyle = '#7c7a3e'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 64); c.lineTo(250, 64); c.stroke(); for (let i = 0; i < 60; i++) for (const s of [-1, 1]) { const x = 8 + i * 4; c.strokeStyle = ['#5c7a34', '#6f8c3e', '#4c6a2c'][i % 3]; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, 64); c.lineTo(Math.min(254, x + 26), 64 + s * 58 * Math.sin(PI * (.12 + .84 * i / 60))); c.stroke(); } });
  const pc = [{ v: [[-.2, 0, 0], [.2, 0, 0], [.2, 1, 0], [-.2, 1, 0]], n: [0, 0, 1] }]; pc.length = 0; for (let t = 0; t < 14; t++) { const y = 1.35 + t * .7, L = 3.5 * Math.pow(1 - t / 14.8, .85), n = t < 9 ? 7 : 5; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI + t * 1.1, c = Math.cos(a), e = Math.sin(a), w = L * .56, P = (o, s, h) => [c * o - e * s, h, e * o + c * s]; pc.push({ v: [P(.05, -w, y), P(.05, w, y), P(L, w, y - L * (.2 + .22 * ((k * 5 + t) % 3) / 2)), P(L, -w, y - L * (.2 + .22 * ((k * 5 + t) % 3) / 2))], n: [c * .6, .75, e * .6] }); } } for (const a of [0, PI / 2]) { const c = Math.cos(a), e = Math.sin(a); pc.push({ v: [[-c * .8, 9.4, -e * .8], [c * .8, 9.4, e * .8], [c * .8, 11.6, e * .8], [-c * .8, 11.6, -e * .8]], n: [0, 1, 0] }); }
  const green = ['#ffffff', '#dfe8cf', '#c9d6bd', '#f1ecd0'], pineG = cards(pc), pineM = leafM(spray, .36), pineF = []; for (const y of [.8, 3, 5.2, 7.4]) for (const a of [0, 1.05, 2.1]) { const w = 3.9 * (1 - y / 12.5), c = Math.cos(a + y), e = Math.sin(a + y); pineF.push({ v: [[-c * w, y, -e * w], [c * w, y, e * w], [c * w * .5, y + 4.2, e * w * .5], [-c * w * .5, y + 4.2, -e * w * .5]], n: [-e * .5, .8, c * .5] }); }
  inst(pineG, pineM, pines, tint(at(0), green), true, 190); inst(cards(pineF), pineM, pines, tint(at(0), green), false, 1500, 190);
  const trG = new THREE.CylinderGeometry(.16, .34, 5, 8); for (let i = 0; i < trG.attributes.uv.count; i++) trG.attributes.uv.setXY(i, trG.attributes.uv.getX(i) * 2, trG.attributes.uv.getY(i) * 3); inst(trG, trunk, trees.concat(pines), at(2.3), true, 260);
  const tc = []; for (let i = 0; i < 34; i++) { const y = 1 - 2 * (i + .5) / 34, a = i * 2.4, r = Math.sqrt(1 - y * y), n = [Math.cos(a) * r, y, Math.sin(a) * r], o = v3(n[0] * 1.9, 5.2 + y * 1.5, n[2] * 1.9), u = v3(rnd() - .5, rnd() - .5, rnd() - .5).cross(v3(...n)).normalize(), w = v3(...n).multiplyScalar(.55).add(v3(rnd() - .5, rnd() - .5, rnd() - .5)).normalize().cross(u).normalize(), S = 1.35, V = (p, k) => o.clone().addScaledVector(u, p * S).addScaledVector(w, k * S).toArray(); tc.push({ v: [V(-1, -1), V(1, -1), V(1, 1), V(-1, 1)], n: [n[0], n[1] * .8 + .35, n[2]] }); }
  inst(cards(tc), leafM(clump), trees, tint(at(0), ['#ffffff', '#e8f0c8', '#d9c98a', '#f2dfae']), true, 1300);
  inst(new THREE.CylinderGeometry(.18, .32, 7, 7), trunk, palms, at(3.4)); const fc = []; for (let k = 0; k < 11; k++) { const a = k / 11 * 2 * PI, c = Math.cos(a), e = Math.sin(a), up = k % 2 ? .5 : -.1, P = (o, s, h) => [c * o - e * s, h, e * o + c * s]; const g0 = [[0, 6.9], [1.7, 7.4 + up], [3.3, 6.5 + up]]; for (let j = 0; j < 2; j++) fc.push({ v: [P(g0[j][0], -.8, g0[j][1]), P(g0[j + 1][0], -.8, g0[j + 1][1]), P(g0[j + 1][0], .8, g0[j + 1][1]), P(g0[j][0], .8, g0[j][1])], n: [c * .3, .9, e * .3], j }); }
  const fg = cards(fc), fu = fg.attributes.uv; fc.forEach((e, i) => { for (let k = 0; k < 4; k++) fu.setX(i * 4 + k, (e.j + fu.getX(i * 4 + k)) / 2); }); inst(fg, leafM(frond), palms, at(0));
  const cg = new Geo(); for (const [x, y, w, h] of [[0, 0, .38, 4], [.75, 1.6, .7, .42], [1.3, 1.6, .26, 1.7], [-.75, 2.2, .7, .4], [-1.3, 2.2, .25, 1.2]]) cg.box(x, y, 0, w, h, .3, '#fff');
  inst(cg.mesh().geometry, lam({ color: '#56743f' }), cacti, at(0)); const rkG = new THREE.IcosahedronGeometry(1.9, 2), rp = rkG.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = 1 + .2 * Math.sin(x * 2.1 + 1) * Math.cos(z * 1.9) + .13 * Math.sin(y * 4 + x * 3); rp.setXYZ(i, x * k * 1.15, y * k * .8, z * k); } inst(facet(rkG), lam({ color: '#96694a', roughness: .95 }, 'ground'), rocks, at(.5));
  // grass near the camera: the same tufts are moved ahead as you drive
  const blades = canvasTex(128, 128, c => { for (let i = 0; i < 46; i++) { const x = 14 + rnd() * 100, h = 45 + rnd() * 75, b = (rnd() - .5) * 46; c.fillStyle = ['#4f5e2a', '#5d6b32', '#404f22', '#736f3a'][i % 4]; c.beginPath(); c.moveTo(x - 3, 128); c.quadraticCurveTo(x, 128 - h * .6, x + b, 128 - h); c.quadraticCurveTo(x + 4, 128 - h * .5, x + 3, 128); c.fill(); } });
  const gc = []; for (let k = 0; k < 3; k++) { const c = Math.cos(k * 1.05) * .8, e = Math.sin(k * 1.05) * .8; gc.push({ v: [[-c, -.08, -e], [c, -.08, e], [c, .85, e], [-c, .85, -e]], n: [0, 1, 0] }); }
  const GN = 3200, GR = 110, grass = new THREE.InstancedMesh(cards(gc), leafM(blades, .4), GN), gp = Array.from({ length: GN }, () => ({ x: rnd() * GR, z: rnd() * GR, cx: 1e9, cz: 0, s: .5 + rnd() * .6 })); grass.frustumCulled = false; grass.receiveShadow = true; scene.add(grass);
  function grow(cx, cz) { let ch = false; gp.forEach((g, i) => { const x = Math.floor((cx - g.x) / GR + .5) * GR + g.x, z = Math.floor((cz - g.z) / GR + .5) * GR + g.z; if (x === g.cx && z === g.cz) return; g.cx = x; g.cz = z; ch = true; const h = grid(x, z), ok = h > 4.4 && h < 90 && Math.hypot((x - 530) * .85, z - 440) > 380 && !PADS.some(p => inRect(p, x, z, p.n === 'Airport' ? -400 : 2)) && !LOTS.some(p => inRect(p, x, z, 2)) && (n => !n || n.d > n.p.w + .9)(nearRoad(x, z)); Q.setFromEuler(E.set(0, x * 7, 0)); grass.setMatrixAt(i, M.compose(v3(x, h, z), Q, ok ? v3(g.s, g.s, g.s) : v3(0, 0, 0))); }); if (ch) grass.instanceMatrix.needsUpdate = true; }
  for (const l of lamps) addSolid({ x: l[0], z: l[1], r: .25 });
  // street lamps: cast base, tapered pole with a rust-prone zinc finish, curved arm, die-cast head, glass lens
  const cyl = (a, b, h, x, y, z, n = 10) => { const g = new THREE.CylinderGeometry(a, b, h, n); g.translate(x, y, z); return g; }, bxg = (w, h, d, x, y, z, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.translate(x, y, z); return g; }, face = (l, y = 6.1, o = 0) => ({ p: [l[0], y, l[1]], s: 1, a: Math.atan2(l[2], l[3]) + o });
  const steel = lam({ color: '#ffffff', vertexColors: true, roughness: .42, metalness: .85 }, 'metal'), arm = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(0, 6.6, 0), v3(0, 7.75, .1), v3(0, 7.72, 1.15)), 7, .055, 5);
  inst(mergeG([[cyl(.26, .3, .16, 0, .08, 0, 12), '#4a4d50'], [cyl(.17, .24, .85, 0, .58, 0, 12), '#4a4d50'], [cyl(.2, .2, .08, 0, 1.03, 0, 12), '#7d8286'], [cyl(.065, .13, 5.7, 0, 3.8, 0, 8), '#8b9094'], [cyl(.1, .1, .12, 0, 6.6, 0), '#6d7276'], [arm, '#8b9094'], [bxg(.42, .12, .95, 0, 7.76, 1.5, -.06), '#55595d'], [bxg(.3, .1, .5, 0, 7.85, 1.42, -.06), '#6d7276'], [bxg(.2, .34, .06, 0, 1.6, .13), '#3c5a48']]), steel, lamps, l => face(l), true, 300);
  const beam = Gfx.beamMat('#ffdca8', 1.1), bg = new THREE.ConeGeometry(4.2, 7.4, 20, 1, true); const cones = inst(bg, beam, lamps, l => ({ p: [l[0] + l[2] * 1.5, 10, l[1] + l[3] * 1.5], s: 1 }), false, 260);
  const bulb = new THREE.MeshBasicMaterial({ color: '#fff4dc' }); inst(bxg(.34, .05, .8, 0, 7.68, 1.52, -.06), bulb, lamps, l => face(l), false);
  const pool = new THREE.MeshBasicMaterial({ color: '#ffd97a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const pq = new THREE.PlaneGeometry(22, 22); pq.rotateX(-PI / 2); const pools = inst(pq, pool, lamps, l => ({ p: [l[0] + l[2] * 5, 6.26, l[1] + l[3] * 5], s: 1 }), false);
  night.push(v => { pool.color.set('#ffc47a').multiplyScalar(1.3); pool.opacity = v * .8; for (const o of [...pools, ...cones]) { o.userData.off = v < 1; o.visible = v === 1; } });

  // the channel's question mark, giant, in the city plaza
  const mark = questionMark(2.6); mark.position.set(-305, 13, 345); scene.add(mark); const base = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 1.6, 20), lam({ color: '#8d8677', roughness: .5 })); base.position.set(-305, 6.8, 345); base.castShadow = true; scene.add(base); addSolid({ x: -305, z: 345, r: 7 });
  // parked airliner, and one circling the island
  const plane = airliner(); plane.position.set(-470, 10.8, -497); plane.rotation.y = PI / 2; scene.add(plane); addSolid({ x: -470, z: -497, w: 17, d: 2.6 });
  const flyer = airliner(); scene.add(flyer);
  // rooftop water tanks, dustbins and park benches
  inst(mergeG([[cyl(.95, .95, 1.5, 0, 1.15, 0, 12)], [cyl(.4, .95, .3, 0, 2.05, 0, 12)], [cyl(.3, .3, .14, 0, 2.25, 0, 12)], [cyl(.98, .98, .08, 0, .8, 0, 12)], [cyl(.98, .98, .08, 0, 1.4, 0, 12)], [bxg(1.8, .4, 1.8, 0, .2, 0), '#ffffff']]), lam({ color: '#1b1d20', roughness: .38 }), tanks, t => ({ p: t, s: .8 + rn2() * .35, a: rn2() * 6 }), false, 340);
  const bins = lamps.filter((_, i) => i % 3 === 1).map(l => [l[0] + l[3] * 2.2 - l[2] * .5, l[1] + l[2] * 2.2 - l[3] * .5, l[2], l[3]]); bins.forEach(b => addSolid({ x: b[0], z: b[1], r: .4 }));
  inst(mergeG([[bxg(.62, .9, .62, 0, .6, 0), '#2f6b45'], [bxg(.7, .1, .7, 0, 1.09, .02, .06), '#24543a'], [cyl(.1, .1, .7, 0, .12, -.22).rotateZ(0), '#17181a'], [bxg(.4, .16, .02, 0, .75, .32), '#d9d5c8']]), lam({ color: '#fff', vertexColors: true, roughness: .5 }), bins, l => face(l), true, 220);
  // traffic lights at the crossings, with signal lenses that glow
  const clear = (x, z, m) => roads.every(r => r.pts.every(p => Math.hypot(p.x - x, p.z - z) > p.w + m)); // no post stands in any lane
  const sig = []; GX.forEach((x, i) => GZ.forEach((z, j) => { for (const e of [-1, 1]) { const q = [x + 9.1 * e, z + 9.1 * e, 0, -e, (i + j) % 2]; if (clear(q[0], q[1], 1.6)) sig.push(q); } })); sig.forEach(q => addSolid({ x: q[0], z: q[1], r: .25 })); // the arm reaches over the road
  inst(mergeG([[cyl(.2, .22, .3, 0, .15, 0), '#4a4d50'], [cyl(.075, .11, 5.2, 0, 2.7, 0), '#8b9094'], [bxg(.09, .09, 4.4, 0, 5.2, 2.1), '#8b9094'], [bxg(.42, 1.15, .3, .12, 4.95, 4.1), '#191b1e'], [bxg(.42, 1.15, .3, 0, 3.3, .25), '#191b1e'], ...[0, 1, 2].flatMap(k => [[bxg(.1, .05, .34, .38, 5.38 - k * .35, 4.1), '#191b1e']])]), steel, sig, q => face(q), true, 270);
  const lens = c => { const l = []; for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const d = new THREE.CircleGeometry(.125, 14); d.rotateY(s * PI / 2); d.translate(.12 + s * .222, 5.3 - k * .35, 4.1); l.push([d, k === c ? ['#ff2a1a', '#ffa21a', '#22ff7a'][k] : ['#2a0806', '#2a1a05', '#062a14'][k]]); } return mergeG(l); }, lm2 = new THREE.MeshBasicMaterial({ vertexColors: true }); lm2.color.setScalar(2.6); for (const c of [0, 1]) inst(lens(c * 2), lm2, sig.filter(q => q[4] === c), q => face(q), false, 420);
  // power lines beside the open roads: weathered concrete poles, crossarms, insulators, sagging wires
  const poles = [], wp = [], line3 = []; for (const r of roads) { let last = -99, prev = null; for (let i = 0; i < r.pts.length; i++) { const p = r.pts[i]; if (p.s - last < 44) continue; const o = p.w + 4.6, x = p.x - p.tz * o, z = p.z + p.tx * o, h = grid(x, z), n = nearRoad(x, z); if (h < 3 || (n && n.d < n.p.w + 3.8) || !clear(x, z, 3.2) || PADS.some(q => inRect(q, x, z, q.n === 'City' ? 14 : 30)) || LOTS.some(q => inRect(q, x, z, 6)) || RAMPS.some(q => Math.hypot(x - q.x, z - q.z) < 45) || Math.hypot(x - MT.x, z - MT.z) < 330) { prev = null; last = p.s - 30; continue; } last = p.s; const a = Math.atan2(p.tx, p.tz), t = [x, z, p.tx, p.tz, h, poles.length % 5 === 2]; poles.push(t); addSolid({ x, z, r: .3 });
      if (prev) for (const [off, y] of [[-1.05, 8.72], [0, 9.3], [1.05, 8.72]]) { const A = [prev[0] + prev[3] * off, prev[4] + y, prev[1] - prev[2] * off], B = [x + t[3] * off, h + y, z - t[2] * off]; for (let k = 0; k < 8; k++) for (const f of [k / 8, (k + 1) / 8]) wp.push(lp(A[0], B[0], f), lp(A[1], B[1], f) - 4 * f * (1 - f) * 1.15, lp(A[2], B[2], f)); } prev = t; } }
  const post = lam({ color: '#fff', vertexColors: true, roughness: .88 }), pg = [[cyl(.13, .21, 9.3, 0, 4.5, 0, 9), '#9b958a'], [bxg(2.5, .14, .14, 0, 8.5, 0), '#5b5148'], [bxg(.06, .9, .06, .45, 8.1, .1), '#6d7276'], [bxg(.06, .9, .06, -.45, 8.1, .1), '#6d7276'], ...[[-1.05, 8.64], [0, 9.2], [1.05, 8.64]].flatMap(([x, y]) => [[cyl(.05, .09, .12, x, y, 0, 8), '#6b3a26'], [cyl(.04, .07, .1, x, y + .1, 0, 8), '#7c4630']])];
  inst(mergeG(pg), post, poles, l => face(l, l[4]), true, 600); inst(mergeG([[bxg(.95, 1.25, .7, 0, 7, .5), '#6f7a7c'], [bxg(.1, 1, .8, -.55, 7, .5), '#5d6668'], [bxg(.1, 1, .8, .55, 7, .5), '#5d6668'], [cyl(.05, .08, .35, -.25, 7.8, .5), '#7c4630'], [cyl(.05, .08, .35, .25, 7.8, .5), '#7c4630'], [bxg(.3, .22, .02, 0, 7, .86), '#d9b81f']]), lam({ color: '#fff', vertexColors: true, roughness: .5, metalness: .4 }, 'metal'), poles.filter(p => p[5]), l => face(l, l[4]), true, 400);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); const wires = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#0c0d0f', transparent: true, opacity: .75 })); scene.add(wires);
  // hills across the water
  const hn = 180, hp = [], hc = [], hi = []; for (let i = 0; i <= hn; i++) { const a = i / hn * 2 * PI, e = 90 + 190 * Math.pow(.5 + .5 * Math.sin(a * 3 + 1) * Math.cos(a * 5), 1.3) + 45 * Math.sin(a * 17) + 30 * Math.sin(a * 31 + 2) + 16 * Math.sin(a * 67); for (const [r, h, c] of [[2500, -10, '#4c5a34'], [2750, Math.max(20, e * .45) + 14 * Math.sin(a * 90), '#5c6240'], [3050, Math.max(40, e), '#74685a']]) { hp.push(Math.cos(a) * r, h, Math.sin(a) * r); const k = new THREE.Color(c); hc.push(k.r, k.g, k.b); } if (i) for (let j = 0; j < 2; j++) { const b = i * 3 + j; hi.push(b - 3, b, b - 2, b, b + 1, b - 2); } }
  const hillG = new THREE.BufferGeometry(); hillG.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hillG.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hillG.setIndex(hi); const hill = new THREE.Mesh(facet(hillG), lam({ vertexColors: true, side: THREE.DoubleSide }, 'ground')); scene.add(hill);
  // only what is close enough is drawn, with simpler pines far away
  function lod(p, k = 1) { for (const c of chunks) { const d = Math.hypot(c.c.x - p.x, c.c.z - p.z); c.o.visible = !c.o.userData.off && d - (c.near ? 0 : 120) < (c.far > 1200 || c.far === 190 ? c.far : c.far * k) && (!c.near || d - 120 >= c.near); } }
  return { mark, flyer, small: chunks.filter(c => c.far <= 260).map(c => c.o), grow, grass, lod, counts: { pines: pines.length, trees: trees.length, lamps: lamps.length, poles: poles.length, signals: sig.length, tanks: tanks.length }, setNight: v => { night.forEach(f => f(v)); bulb.color.set('#ffe2b0').multiplyScalar(v ? 5 : .6); }, seaMat: sea.material };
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
return { bump, build, ground, grid, onRoad, nearRoad, solids, roads, questionMark, LOTS, RAMPS, MT, PADS, SIZE, HALF, sm, cl, lp, H, V, CELL, vi, spiral, desert, ring, canvasTex, lam };
})();
