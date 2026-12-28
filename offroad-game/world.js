// World: height field, roads, biomes, scenery, colliders. Units are metres; +x east, +z south.
const SIZE = 2000, N = 500, CELL = SIZE / N, HALF = SIZE / 2, WATER = -3;
const LAKE = { x: 480, z: 520, r: 190 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

let seed = 20261;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const perm = new Uint8Array(512);
{ const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
const GX = [1, -1, 1, -1, 1.4, -1.4, 0, 0], GZ = [1, 1, -1, -1, 0, 0, 1.4, -1.4];
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, X = xi & 255, Z = zi & 255;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const g = (a, b, dx, dz) => { const h = perm[perm[X + a] + Z + b] & 7; return GX[h] * dx + GZ[h] * dz; };
  return lerp(lerp(g(0, 0, fx, fz), g(1, 0, fx - 1, fz), u), lerp(g(0, 1, fx, fz - 1), g(1, 1, fx - 1, fz - 1), u), v);
}
const fbm = (x, z, o) => { let s = 0, a = 1; for (let i = 0; i < o; i++) { s += a * noise(x, z); x = x * 2 + 17; z = z * 2 + 31; a *= .5; } return s; };

function biome(x, z) {
  const w = noise(x / 170, z / 170) * 90;
  const mtn = smooth(-330, -640, z + w), desert = smooth(-110, -330, x + w) * (1 - mtn);
  return { mtn, desert, green: 1 - mtn - desert, forest: smooth(120, 420, x + w) * (1 - mtn) };
}

const H = new Float32Array((N + 1) * (N + 1));   // heights
const RD = new Float32Array(H.length).fill(1e3); // distance to the nearest road
const at = (i, j) => H[clamp(j, 0, N) * (N + 1) + clamp(i, 0, N)];

function heightAt(x, z) {
  const gx = clamp((x + HALF) / CELL, 0, N - .001), gz = clamp((z + HALF) / CELL, 0, N - .001);
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, o = j * (N + 1) + i;
  const a = H[o], b = H[o + 1], c = H[o + N + 1], d = H[o + N + 2];
  return fx + fz < 1 ? a + fx * (b - a) + fz * (c - a) : d + (1 - fx) * (c - d) + (1 - fz) * (b - d);
}
function normalAt(x, z, out) {
  const e = 1.2;
  return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
}
const roadDist = (x, z) => RD[Math.round(clamp((z + HALF) / CELL, 0, N)) * (N + 1) + Math.round(clamp((x + HALF) / CELL, 0, N))];
const inLake = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 50;

const PLACES = {
  village: { name: 'Rampur village', x: 0, z: 60, r: 85, lift: 0 },
  pump: { name: 'Sharma Garage', x: 262, z: 118, r: 26, lift: 0 },
  dhaba: { name: 'Highway Dhaba', x: 455, z: 222, r: 26, lift: 0 },
  fort: { name: 'Old fort', x: -500, z: -470, r: 48, lift: 14 },
  summit: { name: 'Snow summit', x: 150, z: -760, r: 24, lift: 22 },
  dunes: { name: 'Dune jump park', x: -610, z: 400, r: 105, lift: 0, below: true }
};
const ROADS = [
  { name: 'loop', w: 9, closed: true, p: [[0, 90], [-200, 140], [-430, 230], [-640, 255], [-790, 60], [-700, -180], [-480, -300], [-260, -330], [0, -330], [230, -300], [480, -320], [700, -200], [760, 60], [700, 260], [430, 245], [235, 150]] },
  { name: 'south', w: 8, p: [[-430, 230], [-410, 470], [-250, 700], [40, 760], [215, 640], [200, 420], [235, 150]] },
  { name: 'lake', w: 7, p: [[700, 260], [775, 510], [700, 750], [420, 810], [200, 790], [40, 760]] },
  { name: 'link', w: 8, p: [[0, 90], [30, -110], [0, -330]] },
  { name: 'summit', w: 8, p: [[0, -330], [60, -430], [-90, -520], [-60, -640], [110, -610], [270, -670], [250, -790], [150, -760]] },
  { name: 'fort', w: 7, p: [[-480, -300], [-590, -385], [-585, -455], [-535, -470], [-505, -470]] },
  { name: 'park', w: 7, p: [[-640, 255], [-640, 330], [-610, 400]] }
];
const KICKERS = [[-690, 370, 0], [-600, 430, 0], [-530, 370, Math.PI], [-640, 460, Math.PI / 2]].map(([x, z, a]) => ({ x, z, a, len: 22, wide: 14, high: 4.6 }));

const maskCanvas = document.createElement('canvas');
const mapCanvas = document.createElement('canvas');

function buildHeights() {
  for (let j = 0, o = 0; j <= N; j++) for (let i = 0; i <= N; i++, o++) {
    const x = i * CELL - HALF, z = j * CELL - HALF, b = biome(x, z);
    let h = 7 + fbm(x / 260, z / 260, 3) * 9 + noise(x / 14, z / 14) * .45;
    h += b.forest * (12 + fbm(x / 190 + 9, z / 190, 3) * 26);
    if (b.desert > 0) { const d = 1 - Math.abs(noise(x / 95 + z / 400, z / 190)) * 1.7; h += b.desert * (d * d * 15 - 2 + noise(x / 30, z / 30) * 1.6); }
    if (b.mtn > 0) { const r = 1 - Math.abs(fbm(x / 330 + 4, z / 330 + 2, 4)); h += b.mtn * (r * r * 125 + fbm(x / 60, z / 60, 3) * 9) * smooth(-300, -760, z); }
    const ld = Math.hypot(x - LAKE.x, z - LAKE.z) + noise(x / 60, z / 60) * 34;
    h = lerp(-15, Math.max(h, WATER + 4), smooth(LAKE.r * .45, LAKE.r + 65, ld));
    h += smooth(905, 995, Math.max(Math.abs(x), Math.abs(z))) * 95;
    H[o] = h;
  }
  for (const p of Object.values(PLACES)) {
    p.y = heightAt(p.x, p.z) + p.lift;
    stamp(p.x, p.z, p.r + 60 + p.lift * 2, (d, o) => { H[o] = lerp(p.y, H[o], smooth(p.r, p.r + 55 + p.lift * 2, d)); });
  }
  for (const r of ROADS) {
    const c = new THREE.CatmullRomCurve3(r.p.map(q => new THREE.Vector3(q[0], 0, q[1])), !!r.closed, 'centripetal');
    r.len = c.getLength();
    const n = Math.round(r.len / 3), pts = r.pts = [];
    for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n); pts.push({ x: q.x, z: q.z, y: Math.max(heightAt(q.x, q.z), WATER + 2.2) }); }
    const fixed = r.closed ? -1 : 5;
    for (let pass = 0; pass < 50; pass++) for (let i = 0; i <= n; i++) {
      if (!r.closed && (i < fixed || i > n - fixed)) continue;
      const g = k => pts[r.closed ? (k + n) % n : clamp(k, 0, n)].y;
      pts[i].y = (g(i - 4) + g(i - 2) + pts[i].y + g(i + 2) + g(i + 4)) / 5;
    }
    // Relax any stretch steeper than 20%, leaving the ends where they meet other roads
    for (let pass = 0; pass < 1500; pass++) for (let i = 0; i < n; i++) {
      const d = pts[i + 1].y - pts[i].y, over = Math.abs(d) - .6; if (over <= 0) continue;
      const a = i === 0 ? 0 : i + 1 === n ? 1 : .5, k = Math.sign(d) * over; pts[i].y += k * a; pts[i + 1].y -= k * (1 - a);
    }
    // Every node near the road takes the height of its nearest road sample.
    const near = new Map();
    for (const q of pts) stamp(q.x, q.z, 30, (d, o) => { const m = near.get(o); if (!m || d < m[0]) near.set(o, [d, q.y]); });
    for (const [o, [d, y]] of near) { H[o] = lerp(y, H[o], smooth(r.w / 2 + 2, 28, d)); RD[o] = Math.min(RD[o], d); }
  }
  for (const k of KICKERS) stamp(k.x, k.z, 34, (d, o, x, z) => {
    const dx = x - k.x, dz = z - k.z, u = dx * Math.cos(k.a) + dz * Math.sin(k.a), v = -dx * Math.sin(k.a) + dz * Math.cos(k.a);
    if (u > 0 && u <= k.len && Math.abs(v) < k.wide / 2) H[o] += k.high * Math.pow(u / k.len, 1.25);
  });
}
function stamp(x, z, r, fn) {
  const i0 = Math.max(0, Math.ceil((x - r + HALF) / CELL)), i1 = Math.min(N, Math.floor((x + r + HALF) / CELL));
  const j0 = Math.max(0, Math.ceil((z - r + HALF) / CELL)), j1 = Math.min(N, Math.floor((z + r + HALF) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const px = i * CELL - HALF, pz = j * CELL - HALF, d = Math.hypot(px - x, pz - z);
    if (d <= r) fn(d, j * (N + 1) + i, px, pz);
  }
}

const COL = { grass: [.47, .56, .22], forest: [.28, .44, .18], scrub: [.72, .60, .34], sand: [.93, .69, .40], sand2: [.86, .56, .30], rock: [.46, .40, .37], snow: [.95, .97, 1], shore: [.72, .62, .42] };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function groundColor(x, z, h, ny) {
  const b = biome(x, z), n = noise(x / 45, z / 45), n2 = noise(x / 11, z / 11);
  let c = mix3(COL.scrub, COL.grass, clamp(.55 + n * .8, 0, 1));
  c = mix3(c, COL.forest, b.forest * .8);
  c = mix3(c, mix3(COL.sand, COL.sand2, clamp(.4 + n + n2 * .3, 0, 1)), b.desert);
  c = mix3(c, mix3(COL.grass, COL.rock, smooth(20, 45, h + n * 14)), b.mtn);
  c = mix3(c, COL.rock, smooth(.88, .74, ny) * (1 - b.desert * .6));
  c = mix3(c, COL.snow, b.mtn * smooth(62, 82, h + n * 22) * smooth(.6, .78, ny));
  if (inLake(x, z)) c = mix3(COL.shore, c, smooth(WATER + .5, WATER + 4, h));
  const s = 1 + n2 * .13; return [c[0] * s, c[1] * s, c[2] * s];
}
function surfaceAt(x, z) {
  if (roadDist(x, z) < 6) return 'road';
  const b = biome(x, z), h = heightAt(x, z);
  if (b.mtn > .5 && h > 70) return 'snow';
  return b.desert > .5 ? 'sand' : 'grass';
}

function drawMask() {
  const S = maskCanvas.width = maskCanvas.height = 2048, c = maskCanvas.getContext('2d'), k = S / SIZE;
  c.fillStyle = '#000'; c.fillRect(0, 0, S, S); c.lineCap = c.lineJoin = 'round';
  const line = (r, w, col) => { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); r.pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo']((q.x + HALF) * k, (q.z + HALF) * k)); c.stroke(); };
  for (const r of ROADS) line(r, r.w + 3, '#700');
  for (const p of [PLACES.village, PLACES.pump, PLACES.dhaba]) { c.fillStyle = '#900'; c.beginPath(); c.arc((p.x + HALF) * k, (p.z + HALF) * k, p.r * .72 * k, 0, 7); c.fill(); }
  for (const r of ROADS) line(r, r.w, '#e00');
  for (const r of ROADS) line(r, r.w * .5, '#ff0000');
  for (const r of ROADS) { line(r, 4.4, '#ff9000'); line(r, 1.7, '#ff0000'); }
}

function buildTerrain(scene) {
  const colors = new Float32Array(H.length * 3), norms = new Float32Array(H.length * 3);
  mapCanvas.width = mapCanvas.height = N + 1;
  const mc = mapCanvas.getContext('2d'), img = mc.createImageData(N + 1, N + 1);
  for (let j = 0, o = 0; j <= N; j++) for (let i = 0; i <= N; i++, o++) {
    let nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), ny = 2 * CELL;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    norms.set([nx, ny, nz], o * 3);
    const c = groundColor(i * CELL - HALF, j * CELL - HALF, H[o], ny);
    colors.set([c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2], o * 3);
    const wet = H[o] < WATER, s = .82 + (-nx - nz) * .5;
    img.data.set(wet ? [38, 140, 150, 255] : [c[0] * 255 * s, c[1] * 255 * s, c[2] * 255 * s, 255], o * 4);
  }
  mc.putImageData(img, 0, 0);
  const k = (N + 1) / SIZE;
  mc.lineJoin = mc.lineCap = 'round';
  for (const [w, col] of [[5, '#6b3d1d'], [3, '#ffe2a6']]) for (const r of ROADS) {
    mc.strokeStyle = col; mc.lineWidth = w; mc.beginPath();
    r.pts.forEach((q, i) => mc[i ? 'lineTo' : 'moveTo']((q.x + HALF) * k, (q.z + HALF) * k)); mc.stroke();
  }
  drawMask();
  const mask = new THREE.CanvasTexture(maskCanvas); mask.flipY = false; mask.anisotropy = 4;
  const nc = document.createElement('canvas'); nc.width = nc.height = 256;
  const nx = nc.getContext('2d'), ni = nx.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) { const v = 128 + (rnd() - .5) * 150; ni.data.set([v, v, v, 255], i * 4); }
  nx.putImageData(ni, 0, 0); nx.globalAlpha = .5; nx.drawImage(nc, 0, 0, 64, 64, 0, 0, 256, 256);
  const grain = new THREE.CanvasTexture(nc); grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = s => {
    s.uniforms.mask = { value: mask }; s.uniforms.grain = { value: grain };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;uniform sampler2D mask,grain;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 m=texture2D(mask,vW/${SIZE}.+.5).rg;
        float g=texture2D(grain,vW*.11).r*.5+texture2D(grain,vW*.013).r*.5;
        vec3 road=mix(diffuseColor.rgb*.6+vec3(.16,.085,.035),vec3(.30,.175,.085),.55);
        diffuseColor.rgb=mix(diffuseColor.rgb,road,m.r);
        diffuseColor.rgb*=1.-m.g*.42;
        diffuseColor.rgb*=.62+g*.78;`);
  };
  const C = 50;
  const index = [];
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const a = j * (C + 1) + i, b = a + 1, c = a + C + 1, d = c + 1; index.push(a, c, b, b, c, d); }
  for (let cj = 0; cj < N / C; cj++) for (let ci = 0; ci < N / C; ci++) {
    const P = [], Q = [], K = [];
    for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) {
      const gi = ci * C + i, gj = cj * C + j, o = gj * (N + 1) + gi;
      P.push(gi * CELL - HALF, H[o], gj * CELL - HALF);
      for (let q = 0; q < 3; q++) { Q.push(norms[o * 3 + q]); K.push(colors[o * 3 + q]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.setIndex(index);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  }
  const water = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 60, 48).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0x1b8f96, transparent: true, opacity: .82, shininess: 90, specular: 0x88aaaa }));
  water.position.set(LAKE.x, WATER, LAKE.z); scene.add(water);
}

// Merges coloured primitives into one geometry.
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    const col = new THREE.Color(color), P = g.attributes.position.array, Q = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(Q[i]); }
    for (let i = 0; i < P.length / 3; i++) this.c.push(col.r, col.g, col.b);
    return this;
  }
  box(w, h, d, color, ...t) { return this.add(new THREE.BoxGeometry(w, h, d), color, ...t); }
  cyl(a, b, h, s, color, ...t) { return this.add(new THREE.CylinderGeometry(a, b, h, s), color, ...t); }
  ball(r, color, ...t) { return this.add(new THREE.IcosahedronGeometry(r, 1), color, ...t); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
  mesh(mat = PROP) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = true; return m; }
}
const PROP = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

// Colliders live in 20 m buckets: circles {x,z,r} and rotated boxes {x,z,hw,hd,a}.
const buckets = new Map(), BK = 20;
function addCollider(c) {
  const R = c.r || Math.hypot(c.hw, c.hd);
  for (let i = Math.floor((c.x - R) / BK); i <= Math.floor((c.x + R) / BK); i++) for (let j = Math.floor((c.z - R) / BK); j <= Math.floor((c.z + R) / BK); j++) {
    const k = i * 1000 + j; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(c);
  }
}
// Push vector for a circle against one collider, or null.
function hit(c, x, z, r) {
  if (c.r) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || .01, pen = r + c.r - d; return pen > 0 ? { nx: dx / d, nz: dz / d, pen } : null; }
  const ca = Math.cos(c.a), sa = Math.sin(c.a), dx = x - c.x, dz = z - c.z, u = dx * ca - dz * sa, v = dx * sa + dz * ca;
  let qu = clamp(u, -c.hw, c.hw), qv = clamp(v, -c.hd, c.hd), nu = u - qu, nv = v - qv, d = Math.hypot(nu, nv), pen;
  if (d > r) return null;
  if (d > .001) { nu /= d; nv /= d; pen = r - d; }
  else if (c.hw - Math.abs(u) < c.hd - Math.abs(v)) { nu = Math.sign(u) || 1; nv = 0; pen = r + c.hw - Math.abs(u); }
  else { nu = 0; nv = Math.sign(v) || 1; pen = r + c.hd - Math.abs(v); }
  return { nx: nu * ca + nv * sa, nz: -nu * sa + nv * ca, pen };
}
const nearby = (x, z) => buckets.get(Math.floor(x / BK) * 1000 + Math.floor(z / BK)) || [];

const sectors = [];
function scatter(scene) {
  const cone = (r, h) => new THREE.ConeGeometry(r, h, 7), ico = r => new THREE.IcosahedronGeometry(r, 0);
  const pine = c => new Build().cyl(.16, .26, 1.8, 5, '#5b3a22', 0, .9).add(cone(1.9, 2.8), c, 0, 2.7).add(cone(1.5, 2.5), c, 0, 4.1).add(cone(1, 2.2), c, 0, 5.5).geo();
  const kinds = {
    pine: { g: pine('#2c5a34'), r: .45 }, snowpine: { g: new Build().cyl(.16, .26, 1.8, 5, '#5b3a22', 0, .9).add(cone(1.9, 2.8), '#7f9d92', 0, 2.7).add(cone(1.5, 2.5), '#b9cfcb', 0, 4.1).add(cone(1, 2.2), '#f2f8fa', 0, 5.5).geo(), r: .45 },
    tree: { g: new Build().cyl(.2, .32, 2.6, 6, '#6b4527', 0, 1.3).add(ico(1.9), '#4d7d2b', 0, 3.9).add(ico(1.4), '#64933a', 1.1, 3.4, .5).add(ico(1.3), '#3f6c25', -1, 3.3, -.5).geo(), r: .5 },
    acacia: { g: new Build().cyl(.12, .26, 2.8, 5, '#77502f', .2, 1.4, 0, 0, 0, -.16).add(ico(2), '#7d8b3a', .5, 3.2, 0, 0, 0, 0, 1.2, .36, 1.2).add(ico(1.3), '#93a04a', -.7, 2.7, .4, 0, 0, 0, 1.1, .36, 1.1).geo(), r: .4 },
    cactus: { g: new Build().cyl(.24, .28, 2.4, 7, '#567c3c', 0, 1.2).cyl(.15, .15, .9, 6, '#628a45', .52, 1.6).cyl(.13, .13, .5, 6, '#628a45', .32, 1.2, 0, 0, 0, 1.57).cyl(.15, .15, .7, 6, '#628a45', -.5, 1.2).cyl(.13, .13, .5, 6, '#628a45', -.3, .9, 0, 0, 0, 1.57).geo(), r: .35 },
    rock: { g: new Build().add(ico(1), '#8a7565', 0, .35, 0, .3, .5, 0, 1.2, .8, 1).add(ico(.6), '#77655a', .9, .15, .4, 1, 0, .4).geo(), r: 1.05 },
    bush: { g: new Build().add(ico(.6), '#7a8a3a', 0, .3, 0, 0, 0, 0, 1, .7, 1).add(ico(.4), '#8c9a48', .5, .25, .2, 0, .5).geo(), r: 0 }
  };
  const lists = {}, S = 250, put = (kind, x, z, s) => { const k = kind + '|' + Math.floor((x + HALF) / S) + '|' + Math.floor((z + HALF) / S); (lists[k] ||= []).push([x, z, s]); };
  const clear = (x, z) => roadDist(x, z) > 9 && heightAt(x, z) > WATER + 1.5 && !Object.values(PLACES).some(p => Math.hypot(p.x - x, p.z - z) < p.r + 4);
  const n = new THREE.Vector3();
  for (let i = 0; i < 9500; i++) {
    const x = (rnd() - .5) * 1920, z = (rnd() - .5) * 1920;
    if (!clear(x, z) || normalAt(x, z, n).y < .8) continue;
    const b = biome(x, z), h = heightAt(x, z), q = rnd(), clump = noise(x / 60 + 50, z / 60);
    let kind = null;
    if (b.mtn > .5) { if (h > 95) kind = q < .06 ? 'rock' : null; else if (clump > -.15) kind = q < .1 ? 'rock' : h > 62 ? 'snowpine' : 'pine'; }
    else if (b.desert > .5) kind = q < .06 ? 'cactus' : q < .1 ? 'acacia' : q < .15 ? 'rock' : q < .24 ? 'bush' : null;
    else if (b.forest > .5) kind = clump > -.1 ? (q < .5 ? 'tree' : q < .75 ? 'pine' : q < .9 ? 'bush' : null) : null;
    else kind = q < .1 ? 'tree' : q < .18 ? 'acacia' : q < .32 ? 'bush' : q < .35 ? 'rock' : null;
    if (kind) put(kind, x, z, .75 + rnd() * .7);
  }
  const o = new THREE.Object3D();
  for (const [key, list] of Object.entries(lists)) {
    const [kind, sx, sz] = key.split('|'), K = kinds[kind], m = new THREE.InstancedMesh(K.g, PROP, list.length);
    list.forEach(([x, z, s], i) => {
      o.position.set(x, heightAt(x, z) - .12, z); o.rotation.y = rnd() * 6.28; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      if (K.r) addCollider({ x, z, r: K.r * s });
    });
    m.castShadow = true; m.computeBoundingSphere(); scene.add(m);
    sectors.push({ m, x: (+sx + .5) * S - HALF, z: (+sz + .5) * S - HALF, small: kind === 'bush' });
  }
}

function signTexture(lines, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(8, 8, 496, 112);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 62px "Baloo 2",sans-serif'; g.fillText(lines, 256, 70, 460);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function sign(scene, text, x, y, z, ry, w = 7, bg = '#6d1423', fg = '#ffc42e') {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshLambertMaterial({ map: signTexture(text, bg, fg), side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
}

function buildPlaces(scene) {
  const block = (x, z, w, d, a) => addCollider({ x, z, hw: w / 2, hd: d / 2, a });
  const V = PLACES.village, b = new Build();
  const walls = ['#e8d3a8', '#6fb7c9', '#e79a6b', '#f0c7c0', '#d9b65e', '#a9c48e'];
  let n = 0;
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 9 + ring * 6; i++) {
    const a = i / (9 + ring * 6) * Math.PI * 2 + ring * .2, R = 36 + ring * 27, x = V.x + Math.cos(a) * R, z = V.z + Math.sin(a) * R;
    if (roadDist(x, z) < 12) continue;
    const w = 6 + rnd() * 3, d = 5 + rnd() * 2, h = 3 + rnd() * 1.3, r = -a + Math.PI / 2 + Math.PI, y = V.y, c = walls[n++ % walls.length];
    const t = (lx, lz) => [x + lx * Math.cos(r) + lz * Math.sin(r), z - lx * Math.sin(r) + lz * Math.cos(r)];
    const part = (pw, ph, pd, col, lx, ly, lz) => { const [px, pz] = t(lx, lz); b.box(pw, ph, pd, col, px, y + ly, pz, 0, r); };
    part(w, h, d, c, 0, h / 2, 0); part(w + .5, .3, d + .5, '#8c4a2f', 0, h + .1, 0); part(w + .1, .5, d + .1, '#7a3b2a', 0, .25, 0);
    part(1.1, 2.1, .12, '#1f6f78', 0, 1.05, d / 2 + .03); part(1, .9, .12, '#3f2a1f', w * .3, 1.8, d / 2 + .03); part(1, .9, .12, '#3f2a1f', -w * .3, 1.8, d / 2 + .03);
    if (n % 3 === 0) part(w * .5, 2, d * .6, c, w * .15, h + 1.2, 0);
    if (n % 2) { const [tx, tz] = t(-w * .3, 0); b.cyl(.7, .7, 1.2, 10, '#26262a', tx, y + h + .85, tz); }
    block(x, z, w, d, r);
  }
  // Temple with a stepped tower
  const tx = V.x - 16, tz = V.z - 14;
  b.box(12, .8, 12, '#d8b98a', tx, V.y + .4, tz).box(8, 4, 8, '#f3e2c0', tx, V.y + 2.8, tz);
  for (let i = 0; i < 7; i++) b.box(7 - i * .85, 1.1, 7 - i * .85, i % 2 ? '#e9a24a' : '#f2c37a', tx, V.y + 5.3 + i * 1.05, tz, 0, i % 2 ? .02 : 0);
  b.ball(.7, '#ffc42e', tx, V.y + 13, tz).cyl(.05, .05, 3, 5, '#7a4a20', tx, V.y + 14.5, tz).box(1.6, .8, .06, '#e8532c', tx + .8, V.y + 15.5, tz).box(2, 2.8, .2, '#6d2b1d', tx, V.y + 2.2, tz + 4.02);
  block(tx, tz, 12, 12, 0);
  // Pump and garage
  const G = PLACES.pump, gx = G.x + 6, gz = G.z - 6;
  b.box(16, .5, 9, '#12b5a6', gx, G.y + 5.2, gz).box(16.1, .22, 9.1, '#ffc42e', gx, G.y + 5.05, gz);
  for (const [px, pz] of [[-6, -3], [6, -3], [-6, 3], [6, 3]]) { b.box(.4, 5, .4, '#f4ead2', gx + px, G.y + 2.5, gz + pz); addCollider({ x: gx + px, z: gz + pz, r: .35 }); }
  for (const px of [-3, 3]) { b.box(1, 1.8, .7, '#c62f2b', gx + px, G.y + .9, gz).box(.7, .5, .74, '#eef', gx + px, G.y + 1.3, gz); addCollider({ x: gx + px, z: gz, r: .7 }); }
  b.box(12, 4.4, 7, '#e8d3a8', gx, G.y + 2.2, gz - 11).box(4.5, 3.2, .2, '#3a3a40', gx - 2, G.y + 1.6, gz - 7.45).box(13, .4, 8, '#8c4a2f', gx, G.y + 4.6, gz - 11); block(gx, gz - 11, 12, 7, 0);
  sign(scene, 'SHARMA GARAGE', gx, G.y + 6.6, gz + 4.6, 0, 9);
  // Dhaba
  const D = PLACES.dhaba, dx = D.x + 2, dz = D.z - 10;
  b.box(13, 3.6, 7, '#e79a6b', dx, D.y + 1.8, dz).box(15, .3, 12, '#b5533a', dx, D.y + 3.8, dz + 2, .06); block(dx, dz, 13, 7, 0);
  for (const px of [-7, 7]) b.cyl(.12, .12, 3.6, 6, '#7a4a20', dx + px, D.y + 1.8, dz + 7.6);
  for (let i = 0; i < 4; i++) { const x = dx - 5 + i * 3.4; b.box(1.1, .12, 2.2, '#f0dfb8', x, D.y + .5, dz + 5.6); for (const [u, v] of [[-.5, -1], [.5, -1], [-.5, 1], [.5, 1]]) b.box(.09, .55, .09, '#1f6f78', x + u, D.y + .27, dz + 5.6 + v); }
  sign(scene, 'HIGHWAY DHABA', dx, D.y + 5, dz + 7, 0, 9, '#ffc42e', '#6d1423');
  // Fort: walls with a gate facing the road, corner towers, central keep
  const F = PLACES.fort, st = '#c98f56', st2 = '#b47a45', s = 30;
  const wall = (x, z, w, d) => { b.box(w, 7, d, st, F.x + x, F.y + 3.2, F.z + z); block(F.x + x, F.z + z, w, d, 0); const L = Math.max(w, d); for (let u = -L / 2 + 1; u < L / 2; u += 2.4) b.box(1.3, 1.1, 1.3, st2, F.x + x + (w > d ? u : 0), F.y + 7.2, F.z + z + (w > d ? 0 : u)); };
  wall(0, -s, 2 * s, 1.8); wall(s, 0, 1.8, 2 * s); wall(0, s, 2 * s, 1.8); wall(-s, -19, 1.8, 22); wall(-s, 19, 1.8, 22);
  for (const [x, z] of [[-s, -s], [s, -s], [s, s], [-s, s]]) { b.cyl(4, 4.8, 11, 12, st2, F.x + x, F.y + 5, F.z + z).add(new THREE.SphereGeometry(4.1, 12, 6, 0, 6.3, 0, 1.57), '#e2b079', F.x + x, F.y + 10.5, F.z + z); addCollider({ x: F.x + x, z: F.z + z, r: 4.8 }); }
  b.box(13, 9, 11, '#d9a066', F.x + 15, F.y + 4.5, F.z).box(9, 4, 7, st, F.x + 15, F.y + 11, F.z).add(new THREE.SphereGeometry(3, 12, 6, 0, 6.3, 0, 1.57), '#f0cf9a', F.x + 15, F.y + 13, F.z); block(F.x + 15, F.z, 13, 11, 0);
  // Summit cairn and prayer flags
  const P = PLACES.summit; const flag = ['#e8532c', '#ffc42e', '#12b5a6', '#fff4d6', '#3f77c9'];
  b.cyl(.6, 2.2, 3, 8, '#8d8580', P.x + 9, P.y + 1.3, P.z + 6).cyl(.08, .08, 9, 5, '#6b4527', P.x + 9, P.y + 5, P.z + 6); addCollider({ x: P.x + 9, z: P.z + 6, r: 2 });
  for (let q = 0; q < 3; q++) for (let i = 1; i < 14; i++) { const a = q * 2.1, r = i, y = P.y + 9.3 - i * .63 - Math.sin(i / 14 * 3.14) * .5; b.box(.6, .55, .04, flag[i % 5], P.x + 9 + Math.cos(a) * r, y, P.z + 6 + Math.sin(a) * r, 0, -a); }
  // Jump park markers
  for (const k of KICKERS) for (const side of [-1, 1]) for (const u of [2, k.len]) { const v = side * (k.wide / 2 + 1), x = k.x + Math.cos(k.a) * u - Math.sin(k.a) * v, z = k.z + Math.sin(k.a) * u + Math.cos(k.a) * v; b.cyl(.07, .07, 4, 5, '#fff4d6', x, heightAt(x, z) + 2, z).box(1.1, .7, .05, side > 0 ? '#e8532c' : '#12b5a6', x + .55, heightAt(x, z) + 3.6, z); }
  // Milestones along the loop
  ROADS[0].pts.forEach((q, i, a) => { if (i % 40 || i + 1 >= a.length) return; const e = a[i + 1], l = Math.hypot(e.x - q.x, e.z - q.z), x = q.x + (e.z - q.z) / l * 7, z = q.z - (e.x - q.x) / l * 7; b.box(.6, .9, .35, '#f6f1e4', x, heightAt(x, z) + .4, z, 0, Math.atan2(e.x - q.x, e.z - q.z)).box(.62, .3, .37, '#ffc42e', x, heightAt(x, z) + .95, z, 0, Math.atan2(e.x - q.x, e.z - q.z)); });
  const m = b.mesh(); m.frustumCulled = false; scene.add(m);
}
