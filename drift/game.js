{
const $ = id => document.getElementById(id), { cl, lp, sm, lam } = World, PI = Math.PI, V3 = THREE.Vector3;
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let save = { best: 0, stars: {}, got: [], paint: 0, sky: 0, gfx: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem('drift-island') || '{}') }; } catch {}
const store = () => { try { localStorage.setItem('drift-island', JSON.stringify(save)); } catch {} };
const PAINT = [['Laal', '#c4160f'], ['Peela', '#e8a200'], ['Neela', '#0c4fb8'], ['Hara', '#0e6b3c'], ['Safed', '#e4e6e8'], ['Kaala', '#15161a']];
const SKIES = [ // sun and sky colours light everything: warm low sun, cold blue fill from above
  { n: 'Shaam', top: '#3f6ba6', mid: '#93a9c4', low: '#f0bd8a', gnd: '#6b5a48', fog: '#d3ab8a', fd: .00062, sun: '#ffb878', si: 4.2, hemi: .75, dir: [-.86, .25, -.34], sky: 1.25, env: 1, glow: 1.1, disc: 26, cloud: .5, thick: 1, atm: .4, cl: 2.6, ca: .75, haze: .0011, shade: .3, stars: 0, night: .12, wet: 0, ex: 1.12, bloom: .42, rays: 1.15, warm: 1 },
  { n: 'Din', top: '#2a68b8', mid: '#7fb0dc', low: '#cfdfe8', gnd: '#6f6a58', fog: '#b4c9d8', fd: .00042, sun: '#fff0d8', si: 3.1, hemi: .6, dir: [.48, .68, -.4], sky: .95, env: .8, glow: .6, disc: 30, cloud: .5, thick: 1.1, atm: .45, cl: 1.9, ca: .95, haze: .0004, shade: .42, stars: 0, night: 0, wet: 0, ex: .82, bloom: .35, rays: .5, warm: .7 },
  { n: 'Raat', top: '#0a1430', mid: '#16264e', low: '#3a3f63', gnd: '#15161c', fog: '#1c2440', fd: .0011, sun: '#9db8ff', si: .42, hemi: .3, dir: [.5, .5, -.55], sky: 1.5, env: 1, glow: .3, disc: 5, cloud: .42, thick: .8, atm: 0, cl: .3, ca: .5, haze: .0016, shade: 0, stars: 1, night: 1, wet: .12, ex: 1.45, bloom: .6, rays: .4, warm: .9 },
  { n: 'Baarish', top: '#0c1424', mid: '#1b2740', low: '#4c4a66', gnd: '#15161c', fog: '#2a3044', fd: .0042, sun: '#8fa6d8', si: .4, hemi: .5, dir: [.4, .6, -.5], sky: 1.9, env: 1, glow: 0, disc: 0, cloud: .9, thick: 1.5, atm: 0, cl: .15, ca: 1.25, haze: .003, shade: 0, stars: 0, night: 1, wet: 1, rain: 1, ex: 1.6, bloom: .7, rays: 0, warm: .9 },
];

// ---- renderer, light and sky
const cv = $('view'), G = Gfx.create(cv), gl = G.gl, Q = G.Q, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .3, 4200); scene.fog = new THREE.FogExp2('#d3ab8a', .0006);
const TIERS = ['Auto', 'Low', 'Medium', 'High']; let maxR = 1; Q.blur = !calm;
const sun = new THREE.DirectionalLight('#fff', 1), SH = 95; sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 10, far: 700 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; scene.add(sun, sun.target, G.dome, Gfx.points, Gfx.rain);
const hemi = new THREE.HemisphereLight('#fff', '#443c34', 0); scene.add(hemi); // extra light from the open sky for streets in shade
const lamp = new THREE.SpotLight('#ffe6bd', 0, 75, .5, .75, 1.2); scene.add(lamp, lamp.target);
function fit() { G.size(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
function quality(t) { save.gfx = t; Q.tier = t || (touch ? 2 : 3); maxR = [0, 1, 1.35, 1.75][Q.tier]; Q.ratio = Math.min(maxR, devicePixelRatio || 1); const n = [0, 1024, 2048, 2048][Q.tier]; sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.radius = Q.tier === 3 ? 2.6 : 1.8; if (world) world.grass.visible = Q.tier > 1; fit(); }
addEventListener('resize', fit);

let world, car, look; const sunDir = new V3(), snap = new V3(), sr = new V3(), su = new V3();
quality(save.gfx);
function setSky(i) { save.sky = i; const s = SKIES[i]; scene.environment = G.sky(s); scene.fog.color.set(s.fog).multiplyScalar(s.sky); scene.fog.density = s.fd; sun.color.set(s.sun); sun.intensity = s.si; hemi.color.set(s.mid).multiplyScalar(s.sky); hemi.intensity = s.hemi; sunDir.set(...s.dir).normalize(); world.setNight(s.night); lamp.intensity = s.night === 1 ? 5.5 : 0; if (look) look.beams.visible = s.night === 1; }

// ---- car model. It faces +z; wheels sit at y = 0.
// Bodies are smooth skins stretched over cross-sections, then merged so that a whole car is a handful of draws.
const spl = (P, z, k) => { let i = 0; while (i < P.length - 2 && z > P[i + 1][0]) i++; const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], t = cl((z - b[0]) / (c[0] - b[0])), m0 = (c[k] - a[k]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m1 = (d[k] - b[k]) / (d[0] - b[0] || 1) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t; return b[k] * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + c[k] * (3 * t2 - 2 * t3) + m1 * (t3 - t2); };
const skin = (f, n, m, off = 0) => { const p = [], id = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) p.push(...f(i / n, j / m)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; id.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); if (off) { const q = g.attributes.position, w = g.attributes.normal; for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) + w.getX(i) * off, q.getY(i) + w.getY(i) * off, q.getZ(i) + w.getZ(i) * off); } return g; };
// z, half width, underside, shoulder height, centre height
const HULL = [[-2.24, .7, .44, .74, .8], [-2.14, .86, .33, .86, .93], [-1.8, .945, .26, .93, .985], [-1.3, .975, .23, .92, .97], [-.6, .93, .19, .87, .92], [.2, .915, .18, .83, .89], [.9, .955, .18, .81, .885], [1.4, .965, .2, .765, .84], [1.85, .9, .22, .66, .74], [2.12, .76, .25, .55, .61], [2.24, .56, .32, .46, .5]];
const RIM = [[0, 0], [.8, 0], [.95, .1], [1, .42], [1, .7], [.96, .9], [.84, 1], [.5, 1.7], [0, 2]]; // across: 0..1 underside to shoulder, 1..2 shoulder to centre
const hull = (u, v) => { const z = lp(-2.24, 2.24, u), S = k => spl(HULL, z, k), s = v < .5 ? 1 : -1, t = Math.abs(v - .5) * 2 * (RIM.length - 1), i = Math.min(RIM.length - 2, t | 0), P = RIM.map((e, k) => [k, e[0], e[1]]), x = spl(P, t, 1), y = spl(P, t, 2), b = S(2), h = S(3), c = S(4); return [x * S(1) * -s, y <= 1 ? lp(b, h, y) : lp(h, c, y - 1), z]; };
const TOP = [[-1.95, 0], [-1.55, .17], [-1.0, .37], [-.45, .47], [0, .47], [.45, .34], [.85, .12], [1.12, 0]];
const cabin = (z, u) => { const p = Math.abs(u), h = Math.max(0, spl(TOP, z, 1)), base = spl(HULL, z, 3) - .02, top = base + h + .05, wt = .6 - .1 * sm(.2, 1.1, z), wb = .8 - .16 * sm(.4, 1.12, z) - .1 * sm(-1.2, -1.95, z), k = cl((p - .58) / .42), q = Math.min(1, p / .58); return [(p < .58 ? wt * q : lp(wt, wb, k * k * .35 + k * .65)) * Math.sign(u), p < .58 ? top - .035 * q * q * q : lp(top - .035, base, k), z]; };
const pane = (z0, z1, u0, u1) => skin((a, b) => cabin(lp(z0, z1, a), lp(u1, u0, b)), 10, 8, .009);
const merge = list => { const P = [], N = [], T = []; for (let [g, m] of list) { g = (g.index ? g.toNonIndexed() : g.clone()); if (m) g.applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); T.push(...(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2))); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); return g; };
const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(1, 1, 1)), bx = (w, h, d, x, y, z, rx, ry, rz) => [new THREE.BoxGeometry(w, h, d), mat4(x, y, z, rx, ry, rz)], cy = (r, l, x, y, z, n = 14, r2 = r) => [new THREE.CylinderGeometry(r, r2, l, n), mat4(x, y, z, PI / 2)];
const both = f => [-1, 1].flatMap(f);
const tyreG = new THREE.LatheGeometry([[.235, -.12], [.32, -.135], [.352, -.105], [.36, -.05], [.36, .05], [.352, .105], [.32, .135], [.235, .12]].map(p => new THREE.Vector2(...p)), 28); tyreG.rotateZ(PI / 2);
const rimG = merge([[new THREE.CylinderGeometry(.24, .24, .2, 24, 1, true).rotateZ(PI / 2)], [new THREE.CylinderGeometry(.055, .055, .25, 10).rotateZ(PI / 2)], ...Array.from({ length: 10 }, (_, i) => [new THREE.BoxGeometry(.035, .21, .03), new THREE.Matrix4().makeRotationX(i * PI / 5 + (i % 2 ? .16 : -.16)).multiply(mat4(.09, .125, 0))]), ...Array.from({ length: 10 }, (_, i) => [new THREE.BoxGeometry(.035, .21, .03), new THREE.Matrix4().makeRotationX(i * PI / 5 + (i % 2 ? .16 : -.16)).multiply(mat4(-.09, .125, 0))])]), discG = new THREE.CylinderGeometry(.19, .19, .06, 20).rotateZ(PI / 2);
const AX = [[-.84, 1.36], [.84, 1.36], [-.84, -1.32], [.84, -1.32]];
const CAR = {
  paint: merge([[skin(hull, 44, 32)], [skin((a, b) => cabin(lp(-1.95, 1.12, a), lp(1, -1, b)), 30, 26)], ...both(s => [bx(.2, .13, .16, s * .98, .97, .52), [new THREE.TorusGeometry(.4, .035, 8, 24, PI), mat4(s * .955, .36, 1.36, 0, PI / 2)], [new THREE.TorusGeometry(.4, .035, 8, 24, PI), mat4(s * .965, .36, -1.32, 0, PI / 2)]]), bx(1.56, .035, .3, 0, 1.2, -2.06, .14)]),
  glass: merge([[pane(-1.72, -.62, -.5, .5)], [pane(.12, .98, -.52, .52)], [pane(-.1, .62, .64, .93)], [pane(-.95, -.16, .64, .93)], [pane(-.1, .62, -.93, -.64)], [pane(-.95, -.16, -.93, -.64)]]),
  dark: merge([bx(1.5, .26, .1, 0, .43, -2.2, .12), ...[-.5, -.25, 0, .25, .5].map(x => bx(.03, .2, .34, x, .3, -2.18)), bx(1.5, .05, .4, 0, .24, 2.08), bx(1.0, .16, .06, 0, .4, 2.2), ...both(s => [bx(.05, .1, 2.0, s * .93, .24, .02), bx(.05, .24, .16, s * .55, 1.08, -2.02), bx(.34, .1, .08, s * .62, .36, 2.12, 0, s * .3), [new THREE.CircleGeometry(.4, 24), mat4(s * .952, .36, 1.36, 0, s * PI / 2)], [new THREE.CircleGeometry(.4, 24), mat4(s * .962, .36, -1.32, 0, s * PI / 2)], bx(.012, .5, .012, s * .938, .6, -.42)]), bx(1.62, .2, .05, 0, .74, -2.215, .1)]),
  metal: merge(both(s => [cy(.055, .2, s * .46, .34, -2.27, 14, .062), cy(.055, .2, s * .6, .34, -2.27, 14, .062), bx(.12, .015, .03, s * .86, .74, -.55)])),
  tail: merge([bx(1.42, .035, .03, 0, .765, -2.248, .1), ...both(s => [bx(.38, .085, .035, s * .53, .725, -2.245, .1)])]),
  head: merge(both(s => [bx(.32, .05, .1, s * .6, .57, 2.09, .3, s * .42), bx(.26, .025, .1, s * .62, .51, 2.12, .3, s * .42)])),
  wheels: merge(AX.map(([x, z]) => [tyreG, mat4(x, .36, z)])), rims: merge(AX.map(([x, z]) => [rimG, mat4(x, .36, z)])),
};
const cp1 = (o, phys) => Gfx.patch(phys ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o), phys ? 'paint' : 'car');
const CM = { glass: { color: '#0a0d10', roughness: .06, metalness: .2, envMapIntensity: 1.3 }, dark: { color: '#141518', roughness: .55, side: THREE.DoubleSide }, metal: { color: '#c8cacd', roughness: .22, metalness: 1 }, rubber: { color: '#17171a', roughness: .92 }, rim: { color: '#9a9da3', roughness: .3, metalness: .95 } };
const shared = {}; const plate = () => World.canvasTex(256, 64, c => { c.fillStyle = '#e9e9e4'; c.fillRect(0, 0, 256, 64); c.strokeStyle = '#222'; c.lineWidth = 4; c.strokeRect(4, 4, 248, 56); c.fillStyle = '#16181c'; c.font = '44px L'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WHAT IF?', 128, 35); });
function makeCar(color, hero) {
  const g = new THREE.Group(), body = new THREE.Group(), M = (n, o, phys) => hero ? cp1(o, phys) : (shared[n] = shared[n] || Gfx.std(o)), add = (ge, m, p = body, sh = true) => { const o = new THREE.Mesh(ge, m); o.castShadow = sh; o.receiveShadow = sh && hero; p.add(o); return o; };
  const po = { color, roughness: .32, metalness: .35, side: THREE.DoubleSide, envMapIntensity: 1.15 }, paint = hero ? cp1({ ...po, clearcoat: 1, clearcoatRoughness: .04 }, true) : Gfx.patch(new THREE.MeshPhysicalMaterial({ ...po, clearcoat: 1, clearcoatRoughness: .08 }), 'plain'), tail = hero ? cp1({ color: '#400', emissive: '#ff1408', emissiveIntensity: 1.4 }) : M('tail', { color: '#400', emissive: '#ff1408', emissiveIntensity: 2 });
  add(CAR.paint, paint); add(CAR.glass, M('glass', CM.glass), body, false); add(CAR.dark, M('dark', CM.dark), body, hero); add(CAR.metal, M('metal', CM.metal), body, false); add(CAR.tail, tail, body, false); add(CAR.head, M('head', { color: '#dfe6ea', emissive: '#fff1d6', emissiveIntensity: hero ? 1.6 : 3 }), body, false); g.add(body);
  const rub = M('rubber', CM.rubber), rim = M('rim', CM.rim); let wheels = [];
  if (hero) { const pl = add(new THREE.PlaneGeometry(.44, .11), cp1({ map: plate(), roughness: .5 }), body, false); pl.position.set(0, .5, -2.262); pl.rotation.set(.0, PI, 0); wheels = AX.map(([x, z]) => { const o = new THREE.Group(), q = new THREE.Group(); add(tyreG, rub, q); add(rimG, rim, q, false); const cal = add(new THREE.BoxGeometry(.09, .2, .1), M('cal', { color: '#d8590c', roughness: .35 }), o, false); cal.position.set(0, .06, -.16); add(discG, M('metal2', { ...CM.metal, roughness: .5 }), o, false); o.add(q); q.name = 'spin'; o.children.reverse(); o.position.set(x, .36, z); g.add(o); return o; }); } else { add(CAR.wheels, rub, g); add(CAR.rims, rim, g, false); }
  const beams = new THREE.Group(); { const bg = new THREE.ConeGeometry(hero ? 2.4 : 1.8, hero ? 17 : 11, 20, 1, true); bg.translate(0, hero ? -8.5 : -5.5, 0); bg.rotateX(-PI / 2 + .035); const bm = hero || !shared.beam ? Gfx.beamMat('#ffe4b4', hero ? .75 : .5) : shared.beam; if (!hero) shared.beam = bm; for (const s of [-1, 1]) { const o = new THREE.Mesh(bg, bm); o.position.set(s * .6, .56, 2.16); o.rotation.y = s * .05; beams.add(o); } g.add(beams); }
  g.rotation.order = 'YXZ'; return { g, body, wheels, paint, tail, beams };
}

// ---- state and input
const START = { x: -350, z: 480, a: PI };
const st = { x: START.x, z: START.z, y: 6, a: START.a, vx: 0, vz: 0, vy: 0, w: 0, steer: 0, air: 0, drifting: false, slip: 0, spd: 0, nos: .5, boost: false, road: true, lastRoad: { ...START }, roll: 0, pitch: 0, gas: 0, hand: false };
let playing = false, begun = false, score = 0, chain = 0, mult = 1, calmT = 0, dtime = 0, job = null, jobCool = 0, camMode = 0, clock = 0, stuck = 0;
const keys = new Set(), pad = {};
const MAPK = { KeyW: 'U', ArrowUp: 'U', KeyS: 'B', ArrowDown: 'B', KeyA: 'L', ArrowLeft: 'L', KeyD: 'R', ArrowRight: 'R', Space: 'H', ShiftLeft: 'N', ShiftRight: 'N' };
const on = k => keys.has(k) || !!pad[k];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat && begun) playing ? pause() : play(); return; }
  if (!playing) return;
  if (MAPK[e.code]) { keys.add(MAPK[e.code]); e.preventDefault(); } else if (!e.repeat) { if (e.code === 'KeyR') reset(); if (e.code === 'KeyC') camMode = (camMode + 1) % 3; if (e.code === 'KeyM') bigMap(); }
});
addEventListener('keyup', e => MAPK[e.code] && keys.delete(MAPK[e.code]));
const letGo = () => { keys.clear(); for (const k in pad) pad[k] = 0; };
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
for (const k of ['L', 'R', 'U', 'B', 'H', 'N']) { const b = $(k), up = () => { pad[k] = 0; b.classList.remove('d'); }; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} pad[k] = 1; b.classList.add('d'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; b.oncontextmenu = e => e.preventDefault(); }
// drag anywhere on the picture to look around. The finger sets where the view should go (ty, tt) and the view glides
// there (yaw, tilt); a flick carries on a little; once you drive on it swings back behind the car
const look2 = { id: null, x: 0, y: 0, ty: 0, tt: 0, yaw: 0, tilt: 0, vx: 0, vy: 0, rest: 9, live: false, rate: 0 }, TILT = [-.62, .95];
const lookEnd = e => { if (e.pointerId !== look2.id) return; look2.id = null; look2.rest = 0; if (performance.now() - look2.at > 70) look2.vx = look2.vy = 0; };
cv.onpointerdown = e => { if (look2.id !== null || !playing) return; Object.assign(look2, { id: e.pointerId, x: e.clientX, y: e.clientY, vx: 0, vy: 0, live: false, at: performance.now() }); look2.ty = look2.yaw; look2.tt = look2.tilt; try { cv.setPointerCapture(e.pointerId); } catch {} };
cv.onpointermove = e => { const L = look2; if (e.pointerId !== L.id) return; let dx = e.clientX - L.x, dy = e.clientY - L.y; if (!L.live) { const h = Math.hypot(dx, dy); if (h < 5) return; L.live = true; dx *= 1 - 5 / h; dy *= 1 - 5 / h; } // a plain touch must not nudge the view
  const now = performance.now(), t = Math.max(.008, (now - L.at) / 1000), ax = -dx * .0048, ay = dy * .003; L.ty += ax; L.tt = cl(L.tt + ay, ...TILT); L.vx = lp(L.vx, cl(ax / t, -5, 5), .5); L.vy = lp(L.vy, cl(ay / t, -2, 2), .5); L.x = e.clientX; L.y = e.clientY; L.at = now; };
cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = lookEnd; cv.oncontextmenu = e => e.preventDefault();
function lookStep(dt) {
  const L = look2, y0 = L.yaw; if (L.id === null) {
    L.rest += dt; const f = Math.exp(-dt * 6); L.ty += L.vx * dt; L.tt = cl(L.tt + L.vy * dt, ...TILT); L.vx *= f; L.vy *= f;
    if (st.spd > 3 && L.rest > .9) { const k = 1 - Math.exp(-dt * 3.2 * sm(.9, 2.1, L.rest)), turn = Math.round(L.ty / (2 * PI)) * 2 * PI; L.ty += (turn - L.ty) * k; L.tt -= L.tt * k; } // the pull starts softly and takes the short way round
  }
  const k = 1 - Math.exp(-dt * 20); L.yaw += (L.ty - L.yaw) * k; L.tilt += (L.tt - L.tilt) * k; L.rate = Math.abs(L.yaw - y0) / dt;
}
function readInput() {
  let s = (on('R') ? 1 : 0) - (on('L') ? 1 : 0), g = on('U') ? 1 : 0, b = on('B') ? 1 : 0, h = on('H'), n = on('N');
  const p = navigator.getGamepads?.()?.[0]; if (p?.connected && p.buttons.length > 7) { if (Math.abs(p.axes[0]) > .12) s = p.axes[0]; g = Math.max(g, p.buttons[7].value); b = Math.max(b, p.buttons[6].value); h = h || p.buttons[0].pressed; n = n || p.buttons[1].pressed; }
  return { s, g, b, h, n };
}

// ---- driving. Sideways speed fades quickly with grip and slowly in a drift; steering sets how fast the nose turns.
function drive(dt, I) {
  const s = st, sa = Math.sin(s.a), ca = Math.cos(s.a), G = World.ground;
  let vf = s.vx * sa + s.vz * ca, vr = -s.vx * ca + s.vz * sa; const sp0 = Math.hypot(vf, vr);
  s.steer += cl(I.s - s.steer, -dt * 5.5, dt * 5.5); s.gas = I.g; s.hand = I.h; s.boost = false;
  if (!s.air) {
    s.slip = sp0 > 3 && vf > 0 ? Math.atan2(vr, vf) : 0; const sl = Math.abs(s.slip);
    if (!s.drifting && vf > 8 && (I.h || sl > .3)) s.drifting = true;
    if (s.drifting && (sp0 < 5 || vf < 0 || (!I.h && sl < .09 && Math.abs(s.steer) < .5) || (!I.h && !I.g && sl < .2))) s.drifting = false;
    const top = s.road ? 56 : 30; let acc = I.g * (vf < 0 ? 24 : 15 * Math.max(0, 1 - vf / top) + 1.5 * (vf < top));
    if (I.n && s.nos > 0 && I.g) { s.boost = true; s.nos = Math.max(0, s.nos - dt * .3); acc += 15 * Math.max(0, 1 - vf / 78); }
    if (I.b) acc -= vf > .5 ? 27 : 11 * Math.max(0, 1 + vf / 13);
    if (I.h) acc -= Math.sign(vf) * Math.min(5, Math.abs(vf) * 2);
    acc -= vf * (I.g ? .02 : .14) + (s.road ? 0 : vf * .16); if (vf > top) acc -= (vf - top) * .4;
    const e = 1.6, gx = (G(s.x + e, s.z) - G(s.x - e, s.z)) / (2 * e), gz = (G(s.x, s.z + e) - G(s.x, s.z - e)) / (2 * e); acc -= 7 * cl(gx * sa + gz * ca, -.6, .6);
    vf += acc * dt;
    const grip = (s.drifting ? (I.h ? 1.05 : I.g ? 1.55 : 2.4) : 9) * (s.road ? 1 - .16 * Gfx.U.uWet.value : .75), before = Math.hypot(vf, vr); vr *= Math.exp(-grip * dt);
    const after = Math.hypot(vf, vr); if (s.drifting && after > .1) { const k = lp(1, before / after, .86); vf *= k; vr *= k; }
    const f = cl(sp0 / 7) * (vf < -.5 ? -1 : 1), max = s.drifting ? (I.h ? 2.15 : 1.75) : lp(1.75, .62, sm(8, 50, sp0));
    // near a full slide the nose resists turning further in, so a held key gives a big angle and not a spin
    let want = -s.steer * f * max; if (s.drifting && !I.h && want * s.slip > 0) want *= 1 - sm(.75, 1.25, sl); // slip and yaw share a sign when turning in
    s.w += (want - s.w) * (1 - Math.exp(-dt * (s.drifting ? 5.5 : 9)));
  } else { s.w *= Math.exp(-dt * .6); }
  s.a += s.w * dt;
  const c2 = Math.cos(s.a - s.w * dt), s2 = Math.sin(s.a - s.w * dt); s.vx = vf * s2 - vr * c2; s.vz = vf * c2 + vr * s2;
  const px = s.x, pz = s.z; s.x += s.vx * dt; s.z += s.vz * dt; s.x = cl(s.x, -1340, 1340); s.z = cl(s.z, -1340, 1340);
  hit(dt);
  const h = G(s.x, s.z);
  if (h - s.y > 1.1 && !s.air) { s.x = px; s.z = pz; crash(sp0); s.vx *= -.25; s.vz *= -.25; } // the back of a ramp
  else {
    s.vy -= 22 * dt; const ny = s.y + s.vy * dt;
    if (ny <= h) { if (s.air > .45) land(); s.vy = cl((h - s.y) / dt, -30, 16); s.y = h; s.air = 0; } else { s.y = ny; if (ny - h > .25 || s.air) s.air += dt; if (ny - h <= .25 && s.vy < 0) { s.y = h; s.vy = -3; if (s.air > .45) land(); s.air = 0; } }
  }
  s.spd = Math.hypot(s.vx, s.vz);
}
function crash(v) {
  if (v < 7) return; thump(cl(v / 35)); shakeT = calm ? 0 : cl(v / 40) * .5; spark(12);
  if (chain > 0 && v > 9) { say(`Thok diya! -${Math.round(chain * mult)}`); chain = 0; mult = 1; dtime = 0; calmT = 0; }
}
function bounce(nx, nz, depth, e = .35) { st.x += nx * depth; st.z += nz * depth; const vn = st.vx * nx + st.vz * nz; if (vn < 0) { st.vx -= nx * vn * (1 + e); st.vz -= nz * vn * (1 + e); st.vx *= .93; st.vz *= .93; crash(-vn); } }
function hit() {
  for (const off of [1.15, -1.15]) {
    const cx = st.x + Math.sin(st.a) * off, cz = st.z + Math.cos(st.a) * off, R = .95;
    for (const o of World.solids(cx, cz)) {
      if (o.w) { const dx = cx - o.x, dz = cz - o.z, qx = cl(dx, -o.w, o.w), qz = cl(dz, -o.d, o.d); let ex = dx - qx, ez = dz - qz, d = Math.hypot(ex, ez); if (d > R) continue; if (d < 1e-4) { const a = o.w - Math.abs(dx), b = o.d - Math.abs(dz); a < b ? bounce(Math.sign(dx) || 1, 0, a + R) : bounce(0, Math.sign(dz) || 1, b + R); } else bounce(ex / d, ez / d, R - d); }
      else { const dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz) || .01; if (d < o.r + R && st.y - World.grid(o.x, o.z) < 1.2) bounce(dx / d, dz / d, o.r + R - d, o.rail ? .1 : .35); }
    }
  }
  for (const t of traffic) { const dx = st.x - t.x, dz = st.z - t.z, d = Math.hypot(dx, dz) || .01; if (d < 2.7 && Math.abs(st.y - t.y) < 1.8) { bounce(dx / d, dz / d, 2.7 - d, .5); t.stop = 2; } }
}
function reset(msg) {
  const n = World.nearRoad(st.x, st.z, 6), p = msg ? st.lastRoad : n ? { x: n.p.x, z: n.p.z, a: Math.atan2(n.p.tx, n.p.tz) } : st.lastRoad;
  Object.assign(st, { x: p.x, z: p.z, a: p.a, y: World.ground(p.x, p.z), vx: 0, vz: 0, vy: 0, w: 0, air: 0, drifting: false, slip: 0 }); chain = 0; mult = 1; dtime = 0; if (msg) say(msg); snapCam();
}
function land() { const p = Math.round(st.air * 400); addScore(p); say(`Hawa mein! +${p}`); thump(.3); st.nos = cl(st.nos + .2); puff(6); }

// ---- score, challenges and the things you find
function addScore(p) { score += p; if (job) job.pts += p; if (score > save.best) save.best = Math.round(score); }
let msgT = 0; function say(t, s = 1.8) { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = s; }
const PRAISE = [[600, 'Badhiya!'], [2500, 'Zabardast!'], [7000, 'Kya baat hai!'], [15000, 'Drift ka Raja!']];
function scoring(dt) {
  const ang = Math.abs(st.slip);
  if (st.drifting && ang > .16 && st.spd > 7 && !st.air) { dtime += dt; calmT = 0; mult = Math.min(5, 1 + (dtime / 2.5 | 0)); chain += Math.min(ang, 1.2) * st.spd * dt * 9 * (st.road ? 1 : .5); st.nos = cl(st.nos + dt * .13); }
  else if (chain > 0 && (calmT += dt) > 1.1) bank();
}
function bank() { const p = Math.round(chain * mult); chain = 0; mult = 1; dtime = 0; if (p < 40) return; addScore(p); const w = PRAISE.filter(q => p >= q[0]).pop(); if (w) say(`${w[1]} +${p}`); chime(p > 1800 ? 3 : 2); store(); }
const sp = World.spiral, dp = World.desert;
const JOBS = [
  { id: 'plaza', n: 'City Chowk', x: -305, z: 319, t: [2000, 6000, 12000] }, { id: 'port', n: 'Harbour', x: 60, z: 815, t: [2500, 7000, 14000] },
  { id: 'run', n: 'Runway', x: -250, z: -550, t: [2500, 7000, 14000] }, { id: 'hill', n: 'Pahaad Ghat', x: sp(.45)[0], z: sp(.45)[1], t: [1500, 4000, 8000] },
  { id: 'peak', n: 'Choti', x: 480, z: -420, t: [1800, 5000, 10000] }, { id: 'sand', n: 'Registan', x: dp(2.2)[0], z: dp(2.2)[1], t: [1800, 5000, 10000] },
];
const rings = [], marks = [], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const SPOTS = [[-305, 372], [-575, 75], [-125, 525], [-530, 345], [-440, 120], [-450, -505], [-760, -550], [-335, -495], [60, 910], [-20, 860], [480, -395], sp(.2), sp(.66), sp(.9), dp(.8), dp(4), [530, 440], [650, 330], World.ring(.9), World.ring(2.4), World.ring(3.9), World.ring(5.2), [300, -20], [-40, 100], [-20, -250]];
function setup() {
  world = World.build(scene); world.grass.visible = Q.tier > 1; look = makeCar(PAINT[save.paint][1], true); scene.add(look.g);
  for (const j of JOBS) { const m = new THREE.MeshBasicMaterial({ color: '#ffae1a', transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false, fog: false }), g = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(6, .35, 8, 40), m), b = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 60, 32, 1, true), m.clone()); t.rotation.x = PI / 2; t.position.y = .6; b.material.opacity = .1; b.position.y = 30; g.add(t, b); g.position.set(j.x, World.grid(j.x, j.z), j.z); scene.add(g); rings.push(g); }
  const qm = lam({ color: '#ffb21c', emissive: '#c07000', roughness: .25, metalness: .6 }); SPOTS.forEach(([x, z], i) => { const g = World.questionMark(.62, qm); g.position.set(x, World.grid(x, z) + 2.6, z); g.visible = !save.got.includes(i); scene.add(g); marks.push(g); });
  const cars = ['#d9dbdc', '#1d3f66', '#7d8085', '#5a1518', '#24262a', '#b5822a'];
  const lane = (road, k, dir, v) => { const c = makeCar(cars[traffic.length % 6], false); scene.add(c.g); traffic.push({ r: World.roads[road], s: k * World.roads[road].len, dir, v, cv: v, m: c.g, b: c.beams, x: 0, z: 0, y: 0, stop: 0 }); };
  for (let i = 0; i < 7; i++) lane(0, i / 7, i % 2 ? 1 : -1, 15 + i % 3 * 2); for (let i = 0; i < 3; i++) lane(2, i / 3, i % 2 ? 1 : -1, 12); for (const r of [12, 18, 19, 25]) { lane(r, .2, 1, 10); lane(r, .7, -1, 10); }
  for (const [x, z, n, dx, dz] of [[10, 815, 7, 14, 0], [10, 895, 7, 14, 0], [-650, -538, 8, 24, 0], [-650, -562, 8, 24, 0]]) for (let i = 0; i < n; i++) cones.push({ x: x + dx * i, z: z + dz * i, y: 0, vx: 0, vz: 0, vy: 0, r: 0, hit: 0 });
  const cg = new THREE.ConeGeometry(.38, 1, 8); cg.translate(0, .5, 0); coneM = new THREE.InstancedMesh(cg, lam({ color: '#e2521c', roughness: .6 }), cones.length); coneM.castShadow = true; coneM.frustumCulled = false; scene.add(coneM); cones.forEach(c => c.y = World.grid(c.x, c.z)); setCones();
  setSky(SKIES[save.sky] ? save.sky : 0); drawMap(); snapCam();
}
const traffic = [], cones = []; let coneM; const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), ONE = new V3(1, 1, 1), TV = new V3();
function setCones() { cones.forEach((c, i) => coneM.setMatrixAt(i, M4.compose(TV.set(c.x, c.y, c.z), QT.setFromEuler(EU.set(c.r, c.r * .7, 0)), ONE))); coneM.instanceMatrix.needsUpdate = true; }
function objects(dt) {
  let mv = false;
  for (const c of cones) { if (!c.hit && Math.hypot(c.x - st.x, c.z - st.z) < 1.9 && Math.abs(c.y - st.y) < 1.5 && st.spd > 2) { c.hit = 12; c.ox = c.x; c.oz = c.z; c.vx = st.vx * 1.1 + (c.x - st.x) * 2; c.vz = st.vz * 1.1 + (c.z - st.z) * 2; c.vy = 5 + st.spd * .12; chain += 25; }
    if (c.hit) { mv = true; c.hit -= dt; c.vy -= 20 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; const g = World.grid(c.x, c.z); if (c.y < g) { c.y = g; c.vy *= -.35; c.vx *= .7; c.vz *= .7; } c.r += Math.hypot(c.vx, c.vz) * dt * .7; if (c.hit <= 0) { Object.assign(c, { x: c.ox, z: c.oz, r: 0, hit: 0 }); c.y = World.grid(c.x, c.z); } } }
  if (mv) setCones();
  for (const t of traffic) { t.stop = Math.max(0, t.stop - dt); const f = t.m.rotation.y, dx = st.x - t.x, dz = st.z - t.z, ah = dx * Math.sin(f) + dz * Math.cos(f), sd = Math.abs(-dx * Math.cos(f) + dz * Math.sin(f)); const want = t.stop || (ah > 0 && ah < 15 && sd < 2.6) ? 0 : t.v; t.cv += cl(want - t.cv, -20 * dt, 6 * dt); t.s += t.cv * t.dir * dt; const L = t.r.len;
    if (t.r.closed) t.s = (t.s % L + L) % L; else if (t.s > L - 8) { t.dir = -1; t.s = L - 8; } else if (t.s < 8) { t.dir = 1; t.s = 8; }
    const P = t.r.pts, u = t.s / L * (P.length - 1), i = Math.min(P.length - 2, u | 0), k = u - i, a = P[i], b = P[i + 1], tx = lp(a.tx, b.tx, k) * t.dir, tz = lp(a.tz, b.tz, k) * t.dir, o = a.w * .48; // keep left, as in India
    t.x = lp(a.x, b.x, k) + tz * o; t.z = lp(a.z, b.z, k) - tx * o; t.y = World.grid(t.x, t.z) + .12; const h2 = World.grid(t.x + tx * 2, t.z + tz * 2), h1 = World.grid(t.x - tx * 2, t.z - tz * 2); t.m.position.set(t.x, t.y, t.z); t.m.rotation.set(-Math.atan((h2 - h1) / 4), Math.atan2(tx, tz), 0); }
  marks.forEach((m, i) => { if (!m.visible) return; m.rotation.y += dt * 2; if (Math.hypot(m.position.x - st.x, m.position.z - st.z) < 3.6 && Math.abs(m.position.y - st.y) < 5) { m.visible = false; save.got.push(i); addScore(500); st.nos = 1; chime(4); say(save.got.length === SPOTS.length ? 'Saare "?" mil gaye! +500' : `"?" mila! ${save.got.length}/${SPOTS.length} +500`); store(); } });
  jobCool = Math.max(0, jobCool - dt); rings.forEach((g, i) => { g.children[0].rotation.z += dt; g.visible = !job; const j = JOBS[i]; if (!job && !jobCool && Math.hypot(j.x - st.x, j.z - st.z) < 6.5 && Math.abs(g.position.y - st.y) < 5) { job = { j, t: 30, pts: 0 }; chain = 0; mult = 1; dtime = 0; say(`${j.n}: 30 second drift!`); chime(3); } });
  if (job) { job.t -= dt; if (job.t <= 0) { if (chain) bank(); const p = Math.round(job.pts), n = job.j.t.filter(q => p >= q).length, old = save.stars[job.j.id] || 0; if (n > old) save.stars[job.j.id] = n; say(n ? `${stars(n)}  ${p} points!` : `${p} points. ${job.j.t[0]} chahiye, phir se try karo!`, 4); chime(n + 1); job = null; jobCool = 6; store(); } }
}

// ---- tyre marks, smoke and sparks
const SK = 900, skG = new THREE.BufferGeometry(), skP = new Float32Array(SK * 18); skG.setAttribute('position', new THREE.BufferAttribute(skP, 3).setUsage(THREE.DynamicDrawUsage)); const sk = new THREE.Mesh(skG, new THREE.MeshBasicMaterial({ color: '#050505', transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); sk.frustumCulled = false; scene.add(sk); let ski = 0; const last = [null, null];
const wheelAt = i => { const s = i ? 1 : -1, sa = Math.sin(st.a), ca = Math.cos(st.a); return [st.x - sa * 1.3 + ca * .86 * s, st.z - ca * 1.3 - sa * .86 * s]; };
function skid(on) { for (let i = 0; i < 2; i++) { if (!on) { last[i] = null; continue; } const [x, z] = wheelAt(i), l = last[i]; if (l && Math.hypot(x - l.x, z - l.z) < .45) continue; const dx = l ? x - l.x : 0, dz = l ? z - l.z : 0, n = Math.hypot(dx, dz) || 1, ox = -dz / n * .16, oz = dx / n * .16, y = World.ground(x, z) + .17, e = { x, z, a: [x + ox, y, z + oz], b: [x - ox, y, z - oz] }; if (l && n < 6) { skP.set([...(l.a2 || e.a.map((v, k) => v - (k === 0 ? dx : k === 2 ? dz : 0))), ...(l.b2 || e.b.map((v, k) => v - (k === 0 ? dx : k === 2 ? dz : 0))), ...e.a], ski * 18); skP.set([...(l.b2 || e.b.map((v, k) => v - (k === 0 ? dx : k === 2 ? dz : 0))), ...e.b, ...e.a], ski * 18 + 9); ski = (ski + 1) % SK; skG.attributes.position.needsUpdate = true; last[i] = { x, z, a2: e.a, b2: e.b }; } else last[i] = { x, z }; } }
const wheelPos = i => { const [x, z] = AX[i], sa = Math.sin(st.a), c = Math.cos(st.a); return [st.x + sa * z + c * x, st.z + c * z - sa * x]; }, rn = (a = 1) => (Math.random() * 2 - 1) * a, emit = Gfx.emit;
// every tyre throws up what it is standing on: smoke on dry road, spray on wet road, dust off it
function puff(n = 1, kind) { const wet = Gfx.U.uWet.value > .5; for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) { const front = i < 2; if (front && Math.random() < .5) continue; const [x, z] = wheelPos(i), y = st.y + .16, V = { vx: st.vx * .28 + rn(1.3), vz: st.vz * .28 + rn(1.3) }; kind = kind || (!st.road ? 'dust' : wet ? 'spray' : 'smoke');
  if (kind === 'smoke') emit(x, y, z, { ...V, vy: .7 + Math.random() * .9, t: 1.5 + Math.random() * 1.1, s: .5, g: front ? 1.8 : 3.4, c: [.82, .83, .86], a: front ? .28 : .5, f: -.25 }); else if (kind === 'dust') { emit(x, y, z, { ...V, vy: 1 + Math.random(), t: 1.3 + Math.random(), s: .45, g: 3, c: [.62, .47, .31], a: .22, f: .3 }); if (Math.random() < .5) emit(x, y, z, { vx: st.vx * .5 + rn(3), vz: st.vz * .5 + rn(3), vy: 2.5 + Math.random() * 3, t: .7, s: .09, g: 0, c: [.3, .22, .14], a: 1, f: 10 }); } else { emit(x, y, z, { ...V, vy: 1.3 + Math.random() * 1.2, t: .7 + Math.random() * .4, s: .35, g: 2.4, c: [.75, .82, .95], a: .22, f: 2.5 }); for (let q = 0; q < 2; q++) emit(x, y, z, { vx: st.vx * .45 + rn(2.6), vz: st.vz * .45 + rn(2.6), vy: 2 + Math.random() * 3.5, t: .6, s: .06, g: 0, c: [1, 1.1, 1.3], a: .8, f: 11 }); } kind = null; } }
function spark(n) { for (let i = 0; i < n * 2; i++) emit(st.x + Math.sin(st.a) * 1.9, st.y + .6, st.z + Math.cos(st.a) * 1.9, { vx: rn(8), vy: Math.random() * 6, vz: rn(8), t: .35 + Math.random() * .4, s: .07, g: 0, c: [1, .55, .16], a: 1, f: 14, hot: 1 }); }
let emitT = 0;
function effects(dt) {
  const sl = st.drifting && Math.abs(st.slip) > .14 && !st.air, wet = Gfx.U.uWet.value > .5; skid((sl || (st.hand && st.spd > 4) || (!st.road && st.spd > 3)) && !st.air && !(wet && st.road)); emitT -= dt; // off the road the tyres leave ruts all the time
  if (emitT < 0) { emitT = .026; if (sl) puff(); else if (st.spd > 9 && !st.air && (!st.road || wet)) puff(); if (st.boost) for (const q of [-.53, .53]) emit(st.x - Math.sin(st.a) * 2.4 + Math.cos(st.a) * q, st.y + .42, st.z - Math.cos(st.a) * 2.4 - Math.sin(st.a) * q, { vx: st.vx * .93 - Math.sin(st.a) * 3, vz: st.vz * .93 - Math.cos(st.a) * 3, vy: 0, t: .1, s: .3, g: -.25, c: [.18, .5, 1], a: .9, hot: 1 }); }
}

// ---- camera
let shakeT = 0; const cp = new V3(), ct = new V3(); let ca0 = START.a, boom = 99, seatY = 6;
// how far the camera can go from the car in one direction before it meets a wall
function room(sx, sz, far) { let t = far; for (const o of World.solids(st.x, st.z)) { if (!o.w) continue; const w = o.w + .6, d = o.d + .6, x = st.x - o.x, z = st.z - o.z; if (Math.abs(x) < w && Math.abs(z) < d) continue; const ax = (-w - x) / sx, bx = (w - x) / sx, az = (-d - z) / sz, bz = (d - z) / sz, a = Math.max(Math.min(ax, bx), Math.min(az, bz)), b = Math.min(Math.max(ax, bx), Math.max(az, bz)); if (a <= b && a > 0) t = Math.min(t, a); } return t; }
function snapCam() { ca0 = st.a; Object.assign(look2, { ty: 0, tt: 0, yaw: 0, tilt: 0, vx: 0, vy: 0, rest: 9 }); boom = 99; seatY = st.y; camera(1); }
function camera(dt) {
  lookStep(dt);
  const back = st.vx * Math.sin(st.a) + st.vz * Math.cos(st.a) < -2, mv = st.spd > 5 && !back ? Math.atan2(st.vx, st.vz) : st.a; let d = mv - st.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const want = st.a + cl(d, -1, 1) * .62; let e = want - ca0; e = Math.atan2(Math.sin(e), Math.cos(e)); ca0 += e * (1 - Math.exp(-dt * 5));
  const tall = cam.aspect < .8 ? 1.35 : 1, D = [6.3, 10.5, -.1][camMode] * (camMode < 2 ? tall : 1) + (camMode < 2 ? st.spd * .035 : 0), Hh = [2.15, 4.4, 1.32][camMode], a = (camMode === 2 ? st.a : ca0) + look2.yaw;
  // the camera rides on a ball around the car. Going below road level turns smoothly into looking up at the sky
  let dist = D, high = Hh, up = -look2.tilt, ahead = 6; if (camMode < 2) { const e0 = Math.atan2(Hh - .95, D), R = Math.hypot(Hh - .95, D), soft = e => .1 * Math.log(1 + Math.exp((.08 - e) / .1)), el = e0 + look2.tilt; up = soft(el) - soft(e0); const ce = el + up;
    const flat = R * Math.cos(ce), free = Math.max(2.6, room(-Math.sin(a) || 1e-6, -Math.cos(a) || 1e-6, flat)) / flat; boom = Math.min(1, boom); boom += (free - boom) * (1 - Math.exp(-dt * (free < boom ? 14 : 2.5))); // in quickly at a wall, out again slowly
    dist = flat * boom; high = .95 + R * Math.sin(ce) * lp(1, boom, .5); ahead = 6 * (1 - sm(0, .85, look2.tilt)) + .01; }
  seatY += (st.y - seatY) * (camMode === 2 || dt >= 1 ? 1 : 1 - Math.exp(-dt * 14)); cam.position.set(st.x - Math.sin(a) * dist, seatY + high, st.z - Math.cos(a) * dist); cam.position.y = Math.max(cam.position.y, World.ground(cam.position.x, cam.position.z) + .9);
  ct.set(st.x + Math.sin(a) * ahead, st.y + (camMode === 2 ? 1.25 : .95) + Math.tan(up) * (dist + ahead), st.z + Math.cos(a) * ahead); if (shakeT > 0) { shakeT -= dt; cam.position.x += (Math.random() - .5) * shakeT; cam.position.y += (Math.random() - .5) * shakeT; } cam.lookAt(ct);
  const fov = (cam.aspect < .8 ? 72 : 60) + cl(st.spd / 60) * 12 + (st.boost ? 6 : 0); cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 4)); cam.updateProjectionMatrix();
}

// ---- map
const mapC = document.createElement('canvas'), mv = $('map').firstChild, mx = mv.getContext('2d'); const MS = 900, mk = MS / World.SIZE, w2 = v => (v + World.HALF) * mk;
function drawMap() {
  mapC.width = mapC.height = MS; const c = mapC.getContext('2d'); c.fillStyle = '#1d5468'; c.fillRect(0, 0, MS, MS); const s = MS / 300;
  for (let j = 0; j < 300; j++) for (let i = 0; i < 300; i++) { const h = World.H[World.vi(i, j)]; if (h < 0) continue; const x = i * World.CELL - World.HALF, z = j * World.CELL - World.HALF; c.fillStyle = h < 3 ? '#c9b184' : Math.hypot((x - 530) * .85, z - 440) < 360 ? '#c98f58' : h > 60 ? '#86745f' : h > 25 ? '#4c6432' : '#7c8a45'; c.fillRect(i * s, j * s, s + 1, s + 1); }
  c.lineCap = c.lineJoin = 'round'; for (const [col, e] of [['#1d1b3a', 12], ['#fff4dc', 4]]) { c.strokeStyle = c.fillStyle = col; for (const p of World.LOTS) c.fillRect(w2(p.x - p.w) - e / 4, w2(p.z - p.d) - e / 4, 2 * p.w * mk + e / 2, 2 * p.d * mk + e / 2); for (const r of World.roads) { c.lineWidth = r.w * 2 * mk * .8 + e * .55; c.beginPath(); for (const p of r.pts) c.lineTo(w2(p.x), w2(p.z)); c.stroke(); } }
}
let mapBig = false; function bigMap() { mapBig = !mapBig; $('map').classList.toggle('big', mapBig); mv.width = mv.height = mapBig ? 1000 : 400; miniMap(); }
$('map').onclick = () => { bigMap(); $('map').blur(); };
function miniMap() {
  const n = mv.width, span = mapBig ? World.SIZE : 520, k = n / span, X = v => (v - (mapBig ? 0 : st.x)) * k + n / 2, Z = v => (v - (mapBig ? 0 : st.z)) * k + n / 2; mx.fillStyle = '#1d5468'; mx.fillRect(0, 0, n, n); const sw = span * mk; mx.drawImage(mapC, mapBig ? 0 : w2(st.x) - sw / 2, mapBig ? 0 : w2(st.z) - sw / 2, sw, sw, 0, 0, n, n);
  const dot = (x, z, r, c) => { mx.beginPath(); mx.arc(x, z, r, 0, 7); mx.fillStyle = c; mx.lineWidth = 5; mx.strokeStyle = '#1d1b3a'; mx.stroke(); mx.fill(); }, R = n / 2 - 22;
  mx.font = '40px L'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; const txt = (s, x, z, c, z0) => { mx.font = z0 + 'px L'; mx.lineWidth = 9; mx.strokeStyle = '#1d1b3a'; mx.lineJoin = 'round'; mx.strokeText(s, x, z); mx.fillStyle = c; mx.fillText(s, x, z); };
  marks.forEach((m, i) => { if (!m.visible) return; const x = X(m.position.x), z = Z(m.position.z); if (x > 0 && z > 0 && x < n && z < n) txt('?', x, z, '#ffcf33', mapBig ? 34 : 42); });
  JOBS.forEach(j => { let x = X(j.x) - n / 2, z = Z(j.z) - n / 2; const d = Math.hypot(x, z); if (!mapBig && d > R) { x *= R / d; z *= R / d; } dot(x + n / 2, z + n / 2, mapBig ? 15 : 14, save.stars[j.id] ? '#35c98a' : '#ff4d4d'); if (mapBig) txt(`${j.n} ${stars(save.stars[j.id] || 0)}`, cl(x + n / 2, 130, n - 130), z + n / 2 - 36, '#fff', 30); });
  mx.save(); mx.translate(X(st.x), Z(st.z)); mx.rotate(Math.atan2(Math.cos(st.a), Math.sin(st.a))); mx.beginPath(); mx.moveTo(24, 0); mx.lineTo(-16, -16); mx.lineTo(-8, 0); mx.lineTo(-16, 16); mx.closePath(); mx.lineWidth = 9; mx.strokeStyle = '#1d1b3a'; mx.stroke(); mx.fillStyle = PAINT[save.paint][1]; mx.fill(); mx.restore();
}

// ---- sound: engine, tyres, hits
let ac, out, eng, muted = false;
function audio() {
  if (ac) return ac.resume?.();
  try {
    ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
    const g = ac.createGain(), f = ac.createBiquadFilter(), a = ac.createOscillator(), b = ac.createOscillator(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g).connect(out); a.start(); b.start();
    const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ac.createBufferSource(); n.buffer = nb; n.loop = true; const tf = ac.createBiquadFilter(), tg = ac.createGain(); tf.type = 'bandpass'; tf.frequency.value = 950; tf.Q.value = 5; tg.gain.value = 0; n.connect(tf).connect(tg).connect(out); n.start(); eng = { a, b, f, g, tf, tg, nb };
  } catch { ac = null; }
}
function sound() { if (!ac || !eng) return; const t = ac.currentTime, v = st.spd, gear = Math.min(4, v / 13 | 0), r = cl((v - gear * 11) / 22) * .75 + (st.drifting ? .25 : 0) + st.gas * .12, hz = 46 + r * 95, s = (n, x) => n.setTargetAtTime(x, t, .05); s(eng.a.frequency, hz); s(eng.b.frequency, hz * .502); s(eng.f.frequency, 260 + r * 900 + st.gas * 350); s(eng.g.gain, playing ? .1 + st.gas * .07 : 0); const q = st.drifting && !st.air ? cl((Math.abs(st.slip) - .1) * 1.6) * cl(v / 15) : 0; s(eng.tg.gain, playing ? (st.road ? .55 : .15) * q : 0); s(eng.tf.frequency, 820 + v * 9 + Math.random() * 60); }
function tone(f, t0, d) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.3, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }
function chime(n) { if (ac) for (let i = 0; i < n; i++) tone([523, 659, 784, 1047][i], i * .09, .2); }
function thump(v) { if (!ac || !eng) return; const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; n.buffer = eng.nb; f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(v * 1.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + .3); }
$('mute').onclick = () => { muted = !muted; $('mute').setAttribute('aria-pressed', muted); $('wave').setAttribute('d', muted ? 'M16 9l6 6M22 9l-6 6' : 'M16 9q3 3 0 6M19 6q5 6 0 12'); if (out) out.gain.value = muted ? 0 : .5; $('mute').blur(); };
$('cam').onclick = () => { camMode = (camMode + 1) % 3; $('cam').blur(); };

// ---- menu
const pick = (box, list, cur, f, swatch) => { list.forEach((e, i) => { const b = document.createElement('button'); b.setAttribute('aria-pressed', i === cur); if (swatch) { b.style.background = e[1]; b.setAttribute('aria-label', e[0]); } else { b.className = 'txt'; b.textContent = e.n; } b.onclick = () => { [...box.querySelectorAll('button')].forEach(q => q.setAttribute('aria-pressed', q === b)); f(i); store(); }; box.append(b); }); };
function pause() { playing = false; letGo(); if (mapBig) bigMap(); $('menu').querySelector('h1').textContent = 'Pause'; $('intro').textContent = `Score ${Math.round(score)}. Best ${save.best}. "?" ${save.got.length}/${SPOTS.length}. Stars ${Object.values(save.stars).reduce((a, b) => a + b, 0)}/18.`; $('go').textContent = 'Jaari rakho'; $('menu').hidden = false; document.body.className = 'menu'; $('go').focus({ preventScroll: true }); store(); }
function play() { audio(); begun = playing = true; $('menu').hidden = true; document.body.className = ''; $('go').blur(); }
$('pause').onclick = () => { $('pause').blur(); if (begun) playing ? pause() : play(); }; $('go').onclick = play;

// ---- loop
const hideRefl = [Gfx.rain, sk]; const DT = 1 / 120; let acc = 0, T = 0, hudT = 0;
function tick(dt, I) {
  drive(dt, I); st.road = World.onRoad(st.x, st.z); scoring(dt);
  if (st.road && !st.air && st.spd > 4 && (clock * 2 | 0) !== ((clock - dt) * 2 | 0)) { const n = World.nearRoad(st.x, st.z); if (n && n.d < 8) st.lastRoad = { x: n.p.x, z: n.p.z, a: Math.atan2(n.p.tx, n.p.tz) + (n.p.tx * st.vx + n.p.tz * st.vz < 0 ? PI : 0) }; }
  if (st.y < -1) { reset('Chhapaak! Paani mein gaye'); thump(.6); }
  clock += dt;
}
function pose(dt) {
  const G = World.ground, sa = Math.sin(st.a), c = Math.cos(st.a), hf = G(st.x + sa * 1.4, st.z + c * 1.4), hb = G(st.x - sa * 1.4, st.z - c * 1.4), hl = G(st.x + c * .9, st.z - sa * .9), hr = G(st.x - c * .9, st.z + sa * .9), k = 1 - Math.exp(-dt * (st.air ? 2 : 16));
  st.pitch += ((st.air ? -.04 : -Math.atan(cl((hf - hb) / 2.8, -.8, .8))) - st.pitch) * k; st.roll += ((st.air ? 0 : Math.atan(cl((hl - hr) / 1.8, -.8, .8))) - st.roll) * k;
  look.g.position.set(st.x, st.y + .09, st.z); look.g.rotation.set(st.pitch, st.a, st.roll); const br = look.body.rotation; br.y = 0; look.body.position.y = !st.road && !st.air ? Math.sin(clock * 38) * .018 * cl(st.spd / 15) : 0; br.z += (cl(-st.w * st.spd * .0035, -.09, .09) - br.z) * (1 - Math.exp(-dt * 8)); br.x += ((st.boost ? -.035 : -st.gas * .012) - br.x) * (1 - Math.exp(-dt * 6));
  const vf = st.vx * sa + st.vz * c, turn = st.drifting ? cl(st.slip * .8, -.6, .6) : -st.steer * .45; look.wheels.forEach((w, i) => { w.getObjectByName('spin').rotation.x += (i > 1 && st.drifting ? st.spd * 1.5 : vf) / .36 * dt; if (i < 2) w.rotation.y += (turn - w.rotation.y) * (1 - Math.exp(-dt * 12)); }); look.tail.emissiveIntensity = on('B') || st.hand ? 9 : SKIES[save.sky].night === 1 ? 2.4 : 1.4;
  lamp.position.set(st.x + sa * 1.6, st.y + .95, st.z + c * 1.6); lamp.target.position.set(st.x + sa * 20, st.y - .6 - 20 * Math.tan(st.pitch), st.z + c * 20);
}
function hud() {
  $('score').textContent = Math.round(score).toLocaleString('en-IN'); $('sub').textContent = `"?" ${save.got.length}/${SPOTS.length}`; $('kmh').textContent = Math.round(st.spd * 3.6); $('nos').firstElementChild.style.width = st.nos * 100 + '%';
  const d = chain * mult > 30; $('drift').hidden = !d; if (d) { $('dpts').textContent = Math.round(chain) + (mult > 1 ? ` x${mult}` : ''); $('dinfo').textContent = st.drifting ? `Drift ${Math.round(Math.abs(st.slip) * 57.3)}°` : 'Sambhal ke...'; }
  $('job').textContent = job ? `${job.j.n}: ${Math.ceil(job.t)}s, ${Math.round(job.pts + chain * mult)} / ${job.j.t.find(q => job.pts + chain * mult < q) || job.j.t[2]}` : ''; miniMap();
}
let slow = 0, seen = 0, planeY = 6; const sp3 = new V3();
function frame(ms) {
  requestAnimationFrame(frame); const raw = (ms - T) / 1000 || 0, dt = Math.min(.05, raw); T = ms;
  if (playing) {
    acc += dt; const I = readInput(); while (acc >= DT) { tick(DT, I); acc -= DT; } objects(dt); effects(dt); msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0;
    // on Auto, a slow device gets a lower resolution first, then a simpler tier
    seen += raw; slow += raw > 1 / 36 ? raw : 0; if (seen > 2.5) { if (!save.gfx && slow > seen * .6) { if (Q.ratio > maxR * .72 && Q.ratio > .7) { Q.ratio *= .84; fit(); } else if (Q.tier > 1) { const q = Q.tier - 1; quality(q); save.gfx = 0; Q.ratio = Math.min(Q.ratio, [0, .85, 1.1][q]); fit(); } } seen = slow = 0; }
    pose(dt); camera(dt); if ((hudT -= dt) < 0) { hudT = .06; hud(); }
  } else { pose(dt); if (!begun && !calm) { const a = clock += dt * .16; cam.position.set(st.x + Math.sin(a + 2.6) * 7, st.y + 1.7, st.z + Math.cos(a + 2.6) * 7); cam.lookAt(st.x, st.y + (cam.aspect < 1 ? .2 : .9), st.z); } }
  const t = ms / 1000 * .035; world.flyer.position.set(Math.cos(t) * 900, 230, Math.sin(t) * 900); world.flyer.rotation.set(0, -t, .15, 'YXZ'); world.mark.rotation.y += dt * .5;
  // the shadow area sits ahead of the car and moves in whole texels, so edges do not crawl
  const fx = cam.position.x, fz = cam.position.z; ct.set(0, 0, -1).applyQuaternion(cam.quaternion); sp3.set(st.x + ct.x * 48, st.y, st.z + ct.z * 48); sr.set(sunDir.z, 0, -sunDir.x).normalize(); su.crossVectors(sunDir, sr); const tx = 2 * SH / sun.shadow.mapSize.x, a = sp3.dot(sr), b = sp3.dot(su); sp3.addScaledVector(sr, Math.round(a / tx) * tx - a).addScaledVector(su, Math.round(b / tx) * tx - b); sun.target.position.copy(sp3); sun.position.copy(sp3).addScaledVector(sunDir, 340);
  if (Q.tier > 1) world.grow(fx + ct.x * 34, fz + ct.z * 34); world.lod(cam.position, [0, .55, .75, 1][Q.tier]); for (const c of traffic) { const d = Math.hypot(c.x - fx, c.z - fz); c.m.visible = d < 700; c.b.visible = d < 260 && SKIES[save.sky].night === 1; }
  const gy = World.grid(st.x, st.z) + .12; planeY += (gy - planeY) * (Math.abs(gy - planeY) > 3 ? 1 : .25); Gfx.rain.material.uniforms.cv.value.set(st.vx, 0, st.vz); sound(); G.render(scene, cam, dt, { sharp: cl(look2.rate / 1.2), plane: planeY, hide: [...hideRefl, world.grass, ...world.small, ...traffic.filter(c => Math.hypot(c.x - st.x, c.z - st.z) > 110).map(c => c.m)] });
}

// ---- start; a page update mid-drive puts the car back where it was
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ begun, score, x: st.x, z: st.z, a: st.a }));
function start(d) {
  pick($('paint'), PAINT, save.paint, i => { save.paint = i; look.paint.color.set(PAINT[i][1]); }, true); pick($('sky'), SKIES, save.sky, setSky); pick($('gfx'), TIERS.map(n => ({ n })), save.gfx, i => { quality(i); seen = slow = 0; });
  requestAnimationFrame(() => setTimeout(() => { setup(); if (d?.begun) { Object.assign(st, { x: d.x, z: d.z, a: d.a, y: World.ground(d.x, d.z) }); score = d.score || 0; snapCam(); } hud(); $('go').disabled = false; $('go').textContent = d?.begun ? 'Jaari rakho' : 'Chalo!'; if (location.hash === '#test') window.game = { st, save, JOBS, SPOTS, tick, objects, G, SKIES, quality, look2, world, AX, setSky, scene, gl, cam, traffic, get score() { return score; }, get chain() { return chain * mult; }, get job() { return job; }, put(x, z, a) { Object.assign(st, { x, z, a, y: World.ground(x, z), vx: 0, vz: 0, vy: 0, w: 0, air: 0, drifting: false }); snapCam(); }, view: camera, camMode: v => camMode = v }; requestAnimationFrame(frame); }, 30));
}
document.fonts.load('40px L').catch(() => 0).then(() => hot?.ready ? hot.ready(start) : start(hot?.data));
}
