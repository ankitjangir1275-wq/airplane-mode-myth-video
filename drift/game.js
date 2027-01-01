{
const $ = id => document.getElementById(id), { cl, lp, sm, lam } = World, PI = Math.PI, V3 = THREE.Vector3;
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOD = { paint: 0, finish: 0, rim: 0, tint: 1, wing: 0, fog: 0, glow: 0, smoke: 0, up: [0, 0, 0, 0] };
let save = { v: 2, best: 0, coins: 5000, stars: {}, rec: {}, got: [], sky: 6, gfx: 0, grade: 5, car: 'vortex', own: ['vortex', 'comet', 'ember', 'baaz'], mod: {} };
try { const o = JSON.parse(localStorage.getItem('drift-island') || '{}'); save = o.v === 2 ? { ...save, ...o } : { ...save, best: o.best || 0, sky: o.sky || 0, gfx: o.gfx || 0 }; } catch {} // the first island had other places: keep only the best score
if (!save.own.includes('ember')) { save.own.unshift('ember'); save.sky = 6; save.grade = 5; } if (!save.own.includes('comet')) { save.own.unshift('comet'); save.car = 'comet'; } if (!save.own.includes('vortex')) { save.own.unshift('vortex'); save.car = 'vortex'; } // three cars are gifts, and the new light comes with them
if (!Cars.LIST.some(c => c.id === save.car)) save.car = 'baaz';
const store = () => { try { localStorage.setItem('drift-island', JSON.stringify(save)); } catch {} };
// always the same object for a car: the garage buttons write into it
const TN = [2, 2, 2, 2, 2, 0, 2], CAMBER = [0, .035, .07, .11, .16];
const mod = id => save.mod[id]?.full ? (save.mod[id].tn || (save.mod[id].tn = [...TN]), save.mod[id]) : save.mod[id] = { full: 1, ...MOD, tn: [...TN], paint: spec(id).col ?? (Cars.LIST.findIndex(c => c.id === id) - 3) * 2 % 12, wing: spec(id).wing || 0, ...save.mod[id] }, spec = id => Cars.LIST.find(c => c.id === id);
let P = null; // how the present car drives, with its upgrades
function tune() { const c = spec(save.car), u = mod(save.car).up; P = { ...c, acc: c.acc * (1 + .06 * u[0]), top: c.top * (1 + .022 * u[0]), grip: c.grip * (1 + .06 * u[1]), slide: c.slide * (1 + .03 * u[1]), brk: 1 + .09 * u[2], nos: c.nos * (1 + .14 * u[3]) }; const t = mod(save.car).tn, k = i => (t[i] - 2) / 2; P.ang = 1 + .16 * k(0); P.slide *= 1 + .14 * k(1); P.bite = k(1); P.hb = 1 + .5 * k(2); P.sus = 1 + .5 * k(3); P.lift = .035 * k(4); P.cam = CAMBER[t[5]]; P.turn *= 1 + .02 * t[5]; P.diff = 1 + .25 * k(6); }
tune();
// the one colour grade: gain and shadow tint per channel, saturation, contrast, darkness in the corners
const GRADE = { gain: [1, 1, 1], lift: [0, .002, .004], sat: 1.22, con: 1.32, vig: .34 };
const SKIES = [ // sun and sky colours light everything: warm low sun, cold blue fill from above
  { n: 'Day', vol: .35, mist: .12, top: '#1f5fb0', mid: '#6fa3d2', low: '#c6d6de', gnd: '#6f6a58', fog: '#b4c6d2', fd: .00036, sun: '#fff0d6', si: 3.6, hemi: 1.55, dir: [.42, .92, -.36], sky: .95, env: .85, glow: .5, disc: 30, cloud: .3, bank: .28, cirrus: .62, thick: 1.1, atm: .5, cl: 2.2, ca: .95, haze: .0005, shade: .22, stars: 0, night: 0, wet: .035, ex: 1.02, bloom: .24, rays: .4, warm: .6 },
  { n: 'Evening', vol: .8, mist: .4, top: '#3f6ba6', mid: '#93a9c4', low: '#f0bd8a', gnd: '#6b5a48', fog: '#d3ab8a', fd: .0005, sun: '#ffb878', si: 2.7, hemi: .85, dir: [-.8, .4, -.42], sky: 1.25, env: 1, glow: 1.1, disc: 26, cloud: .42, bank: .15, cirrus: .8, thick: 1, atm: .4, cl: 2.6, ca: .75, haze: .0011, shade: .3, stars: 0, night: .12, wet: .03, ex: 0.94, bloom: 0.22, rays: 0.8, warm: 1 },
  { n: 'Night', vol: 0, mist: .35, top: '#0a1430', mid: '#16264e', low: '#3a3f63', gnd: '#15161c', fog: '#1c2440', fd: .0011, sun: '#9db8ff', si: .42, hemi: .3, dir: [.5, .5, -.55], sky: 1.5, env: 1, glow: .3, disc: 5, cloud: .42, thick: .8, atm: 0, cl: .3, ca: .5, haze: .0016, shade: 0, stars: 1, night: 1, wet: .12, ex: 1.3, bloom: 0.34, rays: .4, warm: .9 },
  { n: 'Rain', vol: 0, mist: .7, top: '#0c1424', mid: '#1b2740', low: '#4c4a66', gnd: '#15161c', fog: '#2a3044', fd: .0042, sun: '#8fa6d8', si: .4, hemi: .5, dir: [.4, .6, -.5], sky: 1.9, env: 1, glow: 0, disc: 0, cloud: .9, thick: 1.5, atm: 0, cl: .15, ca: 1.25, haze: .003, shade: 0, stars: 0, night: 1, wet: 1, rain: 1, ex: 1.4, bloom: 0.36, rays: 0, warm: .9 },
  { n: 'Golden', vol: 0.6, mist: .22, top: '#5f86ab', mid: '#c2b295', low: '#ffcf86', gnd: '#6b5638', fog: '#c9a87c', fd: .00055, sun: '#ffb25a', si: 3.2, hemi: .95, dir: [-.86, .3, -.36], sky: 1.1, env: .95, glow: 1.3, disc: 26, cloud: .3, bank: .2, cirrus: .8, thick: .9, atm: .25, cl: 2.3, ca: .8, haze: .0009, shade: .18, stars: 0, night: 0, wet: .06, ex: 0.86, bloom: 0.2, rays: 0.75, warm: 0.8 },
  { n: 'Storm', vol: .1, mist: 1, top: '#46525f', mid: '#6d7a86', low: '#93a0a8', gnd: '#4a4c48', fog: '#84929b', fd: .0021, sun: '#cfd8e2', si: .75, hemi: 1.5, dir: [.35, .85, -.4], sky: .85, env: 1, glow: 0, disc: 0, cloud: .85, bank: .1, thick: 1.5, atm: 0, cl: .8, ca: .9, haze: .0022, shade: .1, stars: 0, night: .25, wet: 1, rain: .85, ex: 1.08, bloom: 0.26, rays: 0, warm: .5 },
];
// the light at this moment: one of the skies, or a point on the way from one to the next
const now = {}, SC = ['top', 'mid', 'low', 'gnd', 'fog', 'sun'], tc = new THREE.Color(), wx = { a: 0, b: 0, k: 1, hold: 0, i: 0, env: 0, flash: 0, bolt: 9 }, ORDER = [4, 0, 5, 1, 2, 3];
const sm5 = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function mix(a, b, k) {
  for (const c of SC) now[c] = (now[c] || new THREE.Color()).set(a[c]).lerp(tc.set(b[c]), k); const L = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), dusk = (a.night > .5) !== (b.night > .5);
  for (const q of new Set([...Object.keys(a), ...Object.keys(b)])) if (typeof (a[q] ?? b[q]) === 'number') now[q] = (a[q] || 0) + ((b[q] || 0) - (a[q] || 0)) * k;
  now.dir = dusk ? k < .5 ? L(a.dir, [a.dir[0], .06, a.dir[2]], k * 2) : L([b.dir[0], .06, b.dir[2]], b.dir, k * 2 - 1) : L(a.dir, b.dir, k); if (dusk) now.si *= Math.abs(1 - 2 * k); // one light sets before the other rises
  now.wet = a.wet + (b.wet - a.wet) * (b.wet > a.wet ? sm5(0, .7, k) : sm5(.5, 1, k)); // roads dry slowly
}
const isNight = () => now.night > .55;

// ---- renderer, light and sky
const cv = $('view'), G = Gfx.create(cv), gl = G.gl, Q = G.Q, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .32, 7000); scene.fog = new THREE.FogExp2('#d3ab8a', .0006);
let maxR = 1; Q.blur = !calm;
const sun = new THREE.DirectionalLight('#fff', 1), SH = 64; sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 10, far: 700 }); sun.shadow.bias = -.00012; sun.shadow.normalBias = .045; scene.add(sun, sun.target, G.dome, Gfx.points, Gfx.hits, Gfx.rain, Gfx.leaves, Gfx.motes);
const hemi = new THREE.HemisphereLight('#fff', '#443c34', 0); scene.add(hemi); // extra light from the open sky for streets in shade
const lamp = new THREE.SpotLight('#ffe6bd', 0, 80, .44, .9, 1.3); scene.add(lamp, lamp.target); const street = [0, 1].map(() => { const l = new THREE.PointLight('#ffc987', 0, 26, 1.6); scene.add(l); return l; }); const flood = new THREE.PointLight('#ffe2b0', 0, 130, 1.3); scene.add(flood);
let side = false; // while the garage panel is open the car is drawn in the free part of the screen
// the graphics card can reset (too little memory, the laptop sleeps, another app). three.js uploads everything again; the pictures drawn once, sky light and far shadows, are made again here, a step lighter than before
cv.addEventListener('webglcontextrestored', () => setTimeout(() => { if (!world) return; sharp(Math.min(STEPS.length - 1, lv + 1)); light(true); if (shop) shop.env = shop.again(); if (gar.on) { scene.environment = shop.env; street.forEach(l => l.intensity = 1.1); } }, 0));
function fit() { const w = innerWidth, h = innerHeight; G.size(w, h); cam.aspect = w / h; if (side) w > h ? cam.setViewOffset(w, h, w * -.21, 0, w, h) : cam.setViewOffset(w, h, 0, h * .24, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
// every quality keeps all its effects; what gives way on a slower machine is the sharpness, one small step at a time, until the frame rate holds
// High starts sharper than the screen needs and never goes below what Medium shows at its best: on a slow machine it gives up extra passes and far details instead
const STEPS = [1, .88, .78, .7, .6]; let lv = 0, from = 0, flat = false, luck = 0, good = 0, load = 0, before = 0;
function sharp(k) { lv = k; Q.aa = k ? 2 : 4; const w = innerWidth, h = innerHeight, cap = [0, 1.3e6, 2.1e6, 3e6][Q.tier]; Q.out = Math.min(Math.max(maxR, 1), devicePixelRatio || 1, Math.sqrt(3.7e6 / (w * h))); const dpr = devicePixelRatio || 1, med = Math.min(1.6, dpr, Math.sqrt(2.1e6 / (w * h))); Q.ratio = Q.tier === 3 ? lp(Math.max(med, Math.min(maxR, Math.max(dpr, 1.3), Math.sqrt(cap / (w * h)))), med, k / (STEPS.length - 1)) : Math.max(.45, Math.min(maxR, dpr, Math.sqrt(cap / (w * h))) * STEPS[k]); if (Q.tier === 3 && load > 3) Q.ratio = Math.max(Q.ratio * (load > 4 ? .68 : .82), med * STEPS[save.lv?.[2] ?? 4]); /* but never less sharp than Medium runs on this machine */ Q.lean = load > 2; (save.lv = save.lv || {})[Q.tier] = k; fit(); }
function steady(raw) { // called once a frame while you drive; raw is the real time the frame took
  if (raw > .4) { seen = slow = 0; return; } const last = STEPS.length - (load < 2 ? 2 : 1), goal = Math.min(60, save.fps || 60); seen += raw; slow++; if (seen < 1.6) return; const f = slow / seen; seen = slow = 0; if (TEST) return;
  const top = flat ? 3 : 5; if (f < 24 && Q.tier > 1 && (lv < last || load < top)) { good = before = 0; load = Math.min(top, load + (f < 17 ? 3 : 2)); Q.lite = true; sharp(last); keepLoad(); return; } // far too slow: do not creep, drop the expensive extras at once
  if (f < goal * .87) { good = 0;
    if (before && f < before * 1.05 && !flat) { flat = true; sharp(from); } before = 0; // less sharpness did not help: give it back and thin out far details instead
    if (!flat && lv < last) { from = lv; before = f; sharp(Math.min(last, lv + (f < goal * .55 ? 2 : 1))); } else if (load < (Q.tier > 1 ? top : 2)) { load++; if (Q.tier > 1) Q.lite = true; sharp(lv); keepLoad(); } else if (!save.gfx && Q.tier > 1) { quality(Q.tier - 1); save.gfx = 0; } }
  else { before = 0; good += 1.6; if (load && f > goal * .97 && good > 25 && luck < 2) { luck++; good = 0; load--; Q.lite = load > 0; sharp(lv); keepLoad(); } else if (lv && good > 40 && luck < 2) { luck++; good = 0; sharp(lv - 1); } } }
const keepLoad = () => { (save.ld = save.ld || {})[Q.tier] = load; };
function lawn() { world.grass.visible = world.blades.visible = Q.tier > 1; world.grass.count = Q.tier > 2 ? 7600 : 4200; world.blades.count = Q.tier > 2 && !Q.lite ? 2400 : 1200; }
function quality(t) { save.gfx = t; Q.tier = t || (touch ? 2 : 3); maxR = [0, 1.15, 1.6, 2][Q.tier]; Q.lite = false; if (save.lq !== 3) { save.lq = 3; save.lv = {}; } lv = Math.min(STEPS.length - 1, save.lv?.[Q.tier] || 0); luck = good = before = 0; load = TEST ? 0 : save.ld?.[Q.tier] || 0; Q.lite = load > 0; flat = false; Gfx.U.uPom.value = [0, 0, 5, 7][Q.tier]; const n = [0, 1536, 2048, 2560][Q.tier]; sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.radius = [0, 1, 1.3, 1.5][Q.tier]; if (world) { lawn(); } sharp(lv); }
addEventListener('resize', () => sharp(lv));

let world, car, look; const sunDir = new V3(), snap = new V3(), sr = new V3(), su = new V3();
const TEST = location.hash === '#test'; quality(save.gfx);
// 6 is Dynamic: the weather and the time of day change by themselves while you drive
function setSky(i) { save.sky = i; wx.i = 0; wx.hold = 0; wx.k = 1; wx.a = wx.b = i === SKIES.length ? ORDER[0] : i; mix(SKIES[wx.a], SKIES[wx.a], 0); light(true); }
function weather(dt) {
  if (save.sky === SKIES.length) { if (wx.k >= 1 && (wx.hold += dt) > 70) { wx.hold = 0; wx.a = wx.b; wx.b = ORDER[wx.i = (wx.i + 1) % ORDER.length]; wx.k = 0; }
    if (wx.k < 1) { wx.k = Math.min(1, wx.k + dt / 24); mix(SKIES[wx.a], SKIES[wx.b], wx.k * wx.k * (3 - 2 * wx.k)); light(false); if ((wx.env -= dt) < 0 || wx.k === 1) { wx.env = Q.tier > 2 ? 2 : 4; scene.environment = G.light(); } } }
  wx.peak = (wx.peak || 0) * Math.exp(-dt * 6); wx.flash += (wx.peak - wx.flash) * (1 - Math.exp(-dt * 14)); // lightning glows inside the clouds; the whole picture only lifts a little
  if (now.rain > .6 && (wx.bolt -= dt) < 0) { wx.bolt = 7 + Math.random() * 13; if (!calm) { wx.peak = 1.6; const a = Math.random() * 6.28; G.strike(Math.sin(a), .12 + Math.random() * .3, Math.cos(a)); } const d = .5 + Math.random() * 1.6; if (ac && eng) rumble(d); }
}
function light(full) { const s = now; if (full) scene.environment = G.sky(s); else G.sky(s, true); scene.fog.color.set(s.fog).multiplyScalar(s.sky); scene.fog.density = s.fd; sun.color.set(s.sun); sun.intensity = s.si; hemi.color.set(s.mid).lerp(new THREE.Color('#fff1dd'), .45).multiplyScalar(s.sky); hemi.intensity = s.hemi; sunDir.set(...s.dir).normalize(); world.setNight(s.night); lights(); street.forEach(l => l.intensity = 2.3 * sm(.4, .8, s.night)); flood.intensity = 0; }
// headlights at night; fog lamps shine their own colour whenever they are fitted
function lights() { const v = Math.max(sm(.3, .7, now.night), .3 * cl(now.rain || 0), .22 * sm(.3, .7, now.mist)), n = v > .05, f = Cars.FOG[mod(save.car).fog][1]; lamp.intensity = Math.max(23 * v, f ? 5 : 0); lamp.color.set(n ? '#ffe6bd' : f || '#ffe6bd'); if (n && f) lamp.color.lerp(new THREE.Color(f), .5); if (look) { look.beams.visible = n; look.beamM.uniforms.k.value = .2 * v; look.head.emissiveIntensity = lp(1.6, 5, v); } }

// ---- state and input
const START = { x: 3.9, z: -262, a: 0 }, AX = Cars.AX;
const st = { x: START.x, z: START.z, y: 6, a: START.a, vx: 0, vz: 0, vy: 0, w: 0, steer: 0, air: 0, drifting: false, slip: 0, aim: 0, aimV: 0, don: 0, full: 0, rev: 0, whip: 0, pull: 0, spin: 0, lane: 0, calm: 0, again: 0, grip: P.grip, steer: 0, spd: 0, nos: .5, boost: false, road: true, lastRoad: { ...START }, roll: 0, pitch: 0, gas: 0, brk: 0, hand: false };
const sus = { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, w: [0, 0, 0, 0], jolt: 0 }; // the body on its springs
let playing = false, begun = false, score = 0, chain = 0, mult = 1, calmT = 0, dtime = 0, job = null, modal = null, camMode = 0, clock = 0, stuck = 0;
const keys = new Set(), pad = {};
const MAPK = { KeyW: 'U', ArrowUp: 'U', KeyS: 'B', ArrowDown: 'B', KeyA: 'L', ArrowLeft: 'L', KeyD: 'R', ArrowRight: 'R', Space: 'H', ShiftLeft: 'N', ShiftRight: 'N' };
const on = k => keys.has(k) || !!pad[k];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (modal) { if (e.code === 'Escape' && !e.repeat) $('no').click(); return; }
  if (!$('garage').hidden && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); if (!e.repeat) show(gar.idx + (e.code === 'ArrowLeft' ? -1 : 1)); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('garage').hidden) return e.repeat ? 0 : leave(); if (!e.repeat && begun && !busy) playing ? pause() : play(); return; }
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
cv.onpointerdown = e => { if (look2.id !== null || !playing || modal) return; Object.assign(look2, { id: e.pointerId, x: e.clientX, y: e.clientY, vx: 0, vy: 0, live: false, at: performance.now() }); look2.ty = look2.yaw; look2.tt = look2.tilt; try { cv.setPointerCapture(e.pointerId); } catch {} };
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
function readInput() { if (busy) return { s: 0, g: 0, b: 0, h: 0, n: 0 };
  let s = (on('R') ? 1 : 0) - (on('L') ? 1 : 0), g = on('U') ? 1 : 0, b = on('B') ? 1 : 0, h = on('H'), n = on('N');
  const p = navigator.getGamepads?.()?.[0]; if (p?.connected && p.buttons.length > 7) { if (Math.abs(p.axes[0]) > .12) s = p.axes[0]; g = Math.max(g, p.buttons[7].value); b = Math.max(b, p.buttons[6].value); h = h || p.buttons[0].pressed; n = n || p.buttons[1].pressed; }
  return { s, g, b, h, n };
}

// ---- driving. Sideways speed fades quickly with grip and slowly in a drift; steering sets how fast the nose turns.
function drive(dt, I) {
  const s = st, sa = Math.sin(s.a), ca = Math.cos(s.a), G = World.ground;
  let vf = s.vx * sa + s.vz * ca, vr = -s.vx * ca + s.vz * sa; const sp0 = Math.hypot(vf, vr);
  // brake and gas together: in a drift the left foot only trims the speed, the angle stays yours and the car never starts to spin. Nearly stopped it is a burnout: the car stands, the rear tyres smoke
  const pedal = I.b, foot = I.b && I.g && !s.air && (s.drifting || s.burn || (sp0 < 4 && vf > -1)); s.burn = foot && sp0 < (s.burn ? 4.5 : 3); if (foot) I = { ...I, b: 0, g: s.burn ? 0 : I.g, h: s.burn ? false : I.h }; if (s.burn) s.drifting = false;
  { const back = Math.abs(I.s) < .05 || I.s * s.steer < -.01, r = s.drifting ? 5.5 : back ? 5 : 2.3 + 2.6 * Math.abs(s.steer); s.steer += cl(I.s - s.steer, -dt * r, dt * r); } // a tap turns gently, holding winds the wheel on
  s.bp = pedal ? Math.min(1, (s.bp || 0) + dt * 3.2) : Math.max(0, (s.bp || 0) - dt * 7); // the pedal bites little by little
  s.gas = s.burn ? 1 : I.g; s.brk = pedal; s.hand = I.h; s.boost = false; const off = !s.road, loose = off ? (P.off ? .92 : .7) : 1;
  if (!s.air) {
    // left then right on the gas throws the weight over and the tail steps out; so does holding full lock at speed. A short tap does neither
    if (Math.abs(s.steer) > .7) { s.side = Math.sign(s.steer); s.sideT = 0; } else s.sideT = (s.sideT ?? 9) + dt; s.hold = Math.abs(s.steer) > .95 && I.g && !I.b && vf > 17 ? (s.hold || 0) + dt : 0;
    const flick = I.g && !I.b && vf > 13 && !off && ((Math.abs(I.s) > .6 && s.sideT < .4 && I.s * s.side < 0 && I.s * s.steer > 0) || s.hold > .8);
    // the slide angle runs past 90 degrees, so the car can swing right round, travel backwards and swing out again
    const raw = Math.atan2(vr, vf), start = vf > 2.5 && vf <= 8 ? (I.h || s.again > 0) && I.g && Math.abs(s.steer) > .5 : vf > 8 ? I.h || flick || Math.abs(raw) > .3 || s.lock > .35 : vf < -6 && I.h && Math.abs(I.s) > .4;
    if (s.drifting) s.slip = raw + 2 * PI * Math.round((s.slip - raw) / (2 * PI)); else s.slip = sp0 > 3 && vf > 0 ? raw : 0;
    if (!s.drifting && start) { s.drifting = true; s.flat = s.spin = s.pull = 0; s.soft = true; if (vf < 0) s.slip = Math.sign(-I.s) * Math.abs(raw); s.aim = s.slip; s.aimV = I.h ? -I.s * 1.6 : 0; s.ctr = 0; s.cs = Math.abs(s.slip) > .3 ? Math.sign(s.slip) : -Math.sign(s.steer || I.s); if (flick && !I.h && s.hold <= .8) { s.cs = -s.side; s.ctr = -.5; s.aimV = s.cs * 1.4; } } // left, then quickly right: the nose goes left, the wheels go right and hold it there
    if (Math.abs(s.slip) > PI + .05 && s.drifting) { const k = Math.sign(s.slip) * 2 * PI; s.slip -= k; s.aim -= k; } // past half a turn it is a slide from the other side
    const sl = Math.abs(s.slip); if (s.drifting && sl > .55 && !I.b) s.soft = false;
    s.flat = s.drifting && !I.h && sl < .12 && Math.abs(s.steer) < .5 ? (s.flat || 0) + dt : 0; s.full = s.drifting && !s.rev && !(s.calm > 0) && I.g && !I.b && !foot && Math.abs(s.steer) > .9 && s.slip * s.steer < 0 ? (s.full || 0) + dt * (I.h ? 2 : 1) : 0; s.don = s.full ? sm(1.9, 2.7, s.full + (sp0 < 12 && I.h ? 1.5 : 0)) : Math.max(0, (s.don || 0) - dt * 4);
    s.lock = I.b && Math.abs(s.steer) > .9 && vf > 11 ? (s.lock || 0) + dt : 0;
    // brake in a drift, or the handbrake held with the wheel turned: the tail comes round, 90 degrees, backwards, as far as you hold it, while the car slides on along its old line
    if (!I.b || !s.drifting) s.whip = 0; else if (Math.abs(I.s) > .3 || s.whip) s.whip = (s.whip || 0) + dt; s.pull = s.drifting && I.h && !I.g && (Math.abs(s.steer) > .3 || s.pull > .3) ? (s.pull || 0) + dt : 0;
    s.spin = cl((s.spin || 0) + dt * (s.whip && Math.abs(I.s) > .3 && I.s * s.steer > 0 && !s.soft && (sp0 > 8 || s.rev) ? 5 : -5), 0, 1); const sw = Math.max(s.spin, sm(.3, 1.1, s.pull));
    // brake (or handbrake) with a side held in a drift: the car spins right round to that side, circle after circle, and never stops half way. Let go or press the gas and it finishes the circle and drives out drifting to the same side
    s.calm = Math.max(0, (s.calm || 0) - dt); s.again = Math.max(0, (s.again || 0) - dt); if (!s.drifting) s.rev = 0; else if (Math.abs(s.steer) > .3 && I.s * s.steer > .1 && s.rev !== -Math.sign(s.steer) && (s.rev ? I.b || I.h : (!s.soft && s.whip > .3 && sp0 > 8) || (s.pull > .4 && sp0 > 6))) { s.rev = -Math.sign(s.steer); s.turned = 0; }
    if (s.rev && Math.abs(s.slip) < 1.75 && s.turned < 2 && !(Math.abs(I.s) > .3 && -Math.sign(I.s) === s.rev)) { s.rev = s.whip = s.pull = s.spin = 0; s.aim = s.slip * .85; s.aimV = 0; s.caught = .45; } // the spin lasts as long as you hold it: let go early, or steer against it, and the car is caught
    if (s.rev) { s.turned += Math.abs(s.w) * dt; const at = Math.atan2(Math.sin(s.slip), Math.cos(s.slip)) * s.rev, held = (I.b || I.h) && !I.g; s.home = held && !I.g && s.turned > 3.4 && at > -2 && at < -.15 && sp0 < 13 ? Math.min(26, Math.max(0, (sp0 - 2.5) / Math.max(.05, (-.2 - at) / Math.max(1, Math.abs(s.w))))) : 0; /* nearly round and slow: the last of the speed goes as the nose comes back to the front */ if (held && !I.g && sp0 < 5.2 && s.turned > 2 && at > -.6 && at < .1) { s.rev = 0; s.again = 3; s.drifting = false; s.park = true; s.a0 = clock; } else if (!held && s.turned > 1.2 && at > -.3 && at < .9) { s.rev = s.whip = s.pull = s.spin = s.full = s.don = 0; s.calm = 1.3; s.aim = s.slip; s.aimV = s.w; } }
    if (s.drifting && !s.rev && (sp0 < 2.2 || s.flat > .4)) { s.drifting = false; s.park = I.b; s.a0 = clock; if (vf < 0) s.slip = 0; }
    const top = P.top * (off ? (P.off ? 1 : .94) : 1); let acc = I.g * (vf < 0 ? (s.drifting ? 11 : 24) : P.acc * (off ? .9 : 1) * (s.drifting ? (s.rev ? 0 : lp(.85, .3, sm(9, 20, sp0)) * P.diff) * (1 - (s.don || 0)) * (1 - sw * (I.h ? 1 : 0)) : 1) * Math.max(0, 1 - vf / top) + 1.5 * (vf < top)); // grass keeps your speed; it is looser and bumpy instead
    if (I.n && s.nos > 0 && I.g) { s.boost = true; s.nos = Math.max(0, s.nos - dt * .3 / P.nos); acc += P.acc * Math.max(0, 1 - vf / (P.top * 1.38)); }
    if (!I.b) s.park = false; if (s.park) { acc = 0; vf *= Math.exp(-dt * 9); } // after a spin the brake holds the car still; press it again to go backwards
    else if (I.b && !s.drifting) acc -= vf > .5 ? (23 * P.brk * (off ? .8 : 1)) * s.bp * lp(.45, 1, cl(vf / 6)) : 13 * Math.max(0, 1 + vf / 17);
    if (I.h) acc -= Math.sign(vf) * Math.min(3 * P.hb, Math.abs(vf) * 2);
    acc -= vf * (I.g ? .02 : .14); if (s.wade) acc -= vf * Math.abs(vf) * .0045; if (vf > top) acc -= (vf - top) * .4;
    const e = 1.6, gx = (G(s.x + e, s.z) - G(s.x - e, s.z)) / (2 * e), gz = (G(s.x, s.z + e) - G(s.x, s.z - e)) / (2 * e); acc -= 7 * cl(gx * sa + gz * ca, -.6, .6);
    vf += acc * dt; if (foot) { const n = Math.hypot(vf, vr), k = s.burn ? Math.exp(-dt * 7) : Math.max(0, 1 - 8 * P.brk * s.bp * dt / Math.max(n, .1)); vf *= k; vr *= k; }
    // in a slide the held direction asks for an angle, not a spin: the tail swings out to it, waits there, and comes back when you let go
    const on = Math.min(1, Math.abs(s.steer)), d0 = -Math.sign(s.steer), full = s.drifting && sl > 2.35 && !I.b && !I.h && !(on > .08 && d0 * s.slip < 0); // let go when the car is nearly backwards and it swings on round to the front
    // opposite lock: nose left, wheels right (or the other way) holds the slide at one angle in its lane. Keep holding and it swings through to the other side
    if (s.drifting && sl > .3) s.cs = Math.sign(s.slip); const against = s.drifting && !s.rev && !I.b && !I.h && !full && on > .08 && d0 * s.cs < 0; s.ctr = against ? (s.ctr || 0) + dt : I.s && s.drifting ? 0 : Math.max(0, (s.ctr || 0) - dt * 2);
    const aim = !s.drifting ? 0 : against && s.ctr < .9 ? s.cs * lp(cl(sl, .5, .8), .52, sm(0, .6, s.ctr)) : full ? Math.sign(s.slip) * 2 * PI : on > .08 ? d0 * on * lp(lp((I.h ? .98 : I.g ? .9 : .58) * lp(1, P.turn, .5) * P.ang, 1.05, s.don), 2.6, sw) : I.h || s.whip ? s.slip * lp(.4, 1, sm(7, 24, sp0)) : s.slip * (.4 - .3 * P.bite);
    // the car has weight: the angle glides to where you ask. Press the other way and the front wheels go first, the slide carries on, then the tail swings through to the other side
    if (s.rev) { s.aim = s.slip; s.aimV = 0; } else if (s.drifting) { const k = s.soft && I.b ? 3.6 : I.b && s.spin > .1 ? 5.6 : I.h ? lp(5, 3.4, sm(.2, .5, s.pull)) : full ? 2.6 : sl > 1.3 ? 4.2 : 3.7; s.aimV += (k * k * (aim - s.aim) - 2 * k * s.aimV) * dt; s.aim += s.aimV * dt; }
    // swing from one side to the other and the car's weight carries it straight on for a moment (s.lane, s.lt)
    { const d = Math.abs(s.steer) > .25 ? Math.sign(s.steer) : 0; if (s.whip) { if (!s.wb) { s.lane = 1; s.lt = 0; } s.lt = Math.min(s.lt, .8); s.lane = 1; if (d) s.ld = d; } else if (I.b || (I.h && !s.hb && s.lane && s.lt > .8)) { s.lane = 0; if (d) s.ld = d; } else if (!s.drifting) s.lane = 0; else if (I.h && !s.hb && !s.lane) { s.lane = 1; s.lt = .7; if (d) s.ld = d; } else if (d && d !== s.ld) { if (s.ld) { s.lane = 1; s.lt = 0; } s.ld = d; } if (s.lane && (s.lt = (s.lt || 0) + dt) > 3) s.lane = 0; if (!s.drifting) s.ld = d || (s.sideT < .4 ? s.side : 0); s.hb = I.h; s.wb = s.whip > 0; }
    const goal = (s.drifting ? lp((I.h ? 1 : I.g ? 1.35 : 1.8) * lp(.8, 1.15, on), .5, sw) * P.slide : P.grip) * loose * (s.road ? 1 - .16 * Gfx.U.uWet.value : 1); s.grip = (s.grip ?? goal) + (goal - (s.grip ?? goal)) * (1 - Math.exp(-dt * (goal < s.grip ? 14 : 4.5))); const grip = s.grip, before = Math.hypot(vf, vr); vr *= Math.exp(-grip * dt);
    const after = Math.hypot(vf, vr); if (s.rev && after > .1) { const n = s.home ? Math.max(2.3, before - Math.max(8, s.home) * dt) : before > 4.6 ? Math.max(4.6, before - (I.b || I.h ? 13.5 : I.g ? 2.5 : 5) * dt) : before + Math.min(4.6 - before, 6 * dt), k = n / after; vf *= k; vr *= k; } // the slide loses speed steadily, and keeps just enough to finish its circle
    else if (s.drifting && after > .1) { const k = lp(1, before / after, .97) * (I.b ? Math.max(0, 1 - (I.g ? 4.5 : 9.5) * (s.whip ? lp(.55, 1, sm(.6, 1.1, s.whip)) : 1) * s.bp * dt / after) : 1) * Math.max(0, 1 - 13 * sm(.3, .7, s.pull) * dt / after); vf *= k; vr *= k; { const n = Math.hypot(vf, vr), q = Math.max(0, 1 - (I.g ? 4.2 : 7) * (1 + .4 * P.bite) * Math.abs(Math.sin(s.slip)) * (1 - s.don) * dt / Math.max(n, 1)); vf *= q; vr *= q; } } // brakes slow a sliding car along its path, not along its nose
    let path = grip * Math.sin(s.slip) * Math.cos(s.slip); // how fast the direction of travel turns
    { const r0 = path; if (s.lane || s.rev) path = lp(r0 * .12, r0, s.rev || s.whip || s.pull > .3 ? 0 : sm(.35, 1, s.lt)); else if (s.drifting && I.g) path *= lp(.28, 1, sm(1.1, 2.3, s.full)); // a drift bends its line gently, so it can be held in a lane; only a long full lock tightens it
      if (against) path = lp(path, -r0 * .55, sm(.05, .45, s.ctr)); // opposite lock straightens the line and eases it back the other way: this is how the lane is held, by hand
      // the car's weight carries it on for a moment when the sides swap or the tail comes round. Nothing steers it along the road
      if (s.don > 0) path = lp(path, -Math.sign(s.steer) * Math.min(2.8, 22 / Math.max(sp0, 1)), s.don); // full lock held: the circle tightens into a donut
      const e = (path - r0) * dt, c = Math.cos(e), q = Math.sin(e), v = vf; vf = v * c + vr * q; vr = vr * c - v * q;
      if (s.don > 0) { const n = Math.hypot(vf, vr), k = (n + cl(7.5 - n, -20 * dt, 9 * dt) * s.don) / Math.max(n, .1); vf *= k; vr *= k; } }
    const f = cl(sp0 / 7) * (vf < -.5 ? -1 : 1), max = Math.min(1.7, 21 / Math.max(sp0, 1));
    const want = s.rev ? path + s.rev * lp(3, 3.7, sm(5, 14, sp0)) : s.drifting ? cl(path + (s.aim - s.slip) * 5.5 + s.aimV, -lp(3.3, 5, sw), lp(3.3, 5, sw)) * cl(sp0 / 5) : -s.steer * (.45 + .55 * Math.abs(s.steer)) * f * max * P.turn;
    s.w += (want - s.w) * (1 - Math.exp(-dt * (s.drifting ? (s.rev ? 4.5 : lp(6.5, 10, sw)) : 9) * lp(P.turn, 1, .4)));
  } else { s.w *= Math.exp(-dt * .6); }
  if (s.caught > 0) { s.caught -= dt; s.w *= Math.exp(-dt * 7); }
  s.a += s.w * dt;
  // gravity along a slope: the car pulls harder uphill and runs on downhill
  if (!s.air && !s.rev && !s.drifting && sp0 > 3) { const k = 1 - 4.6 * cl((s.climb || 0) / sp0, -.3, .3) * dt / sp0; vf *= k; vr *= k; }
  { const g = Math.min(4, sp0 / 13 | 0); if (g > (s.gear || 0) && I.g > .5 && !s.drifting && !s.air) sus.vp += .22; s.gear = g; } // the nose dips for a moment as the next gear goes in
  const c2 = Math.cos(s.a - s.w * dt), s2 = Math.sin(s.a - s.w * dt); s.vx = vf * s2 - vr * c2; s.vz = vf * c2 + vr * s2;
  const px = s.x, pz = s.z; s.x += s.vx * dt; s.z += s.vz * dt; s.x = cl(s.x, -2240, 2240); s.z = cl(s.z, -2240, 2240);
  hit(dt);
  const h = G(s.x, s.z);
  if (s.air > .1) sus.vy = cl(s.vy * .3, -2, 0);
  // only a real slope throws the car up. A kerb or a step is taken by the springs, and anything higher is a wall
  { const kb = World.blockAt(s.x, s.z) ? 1 : 0, was = World.blockAt(px, pz) ? 1 : 0, c = kb !== was ? s.climb || 0 : cl((h - G(px, pz)) / dt, -30, sp0 * .75 + .5); s.climb = (s.climb || 0) + (c - (s.climb || 0)) * (1 - Math.exp(-dt * 45)); }
  if (h - s.y > .3 + sp0 * dt * 1.2) { s.x = px; s.z = pz; crash(sp0); s.vx *= -.25; s.vz *= -.25; s.vy = Math.min(0, s.vy); s.climb = 0; }
  else {
    s.vy -= 22 * dt; const ny = s.y + s.vy * dt;
    if (ny <= h) { if (s.air > .45) land(); s.vy = cl(s.climb, -30, 16); s.y = h; s.air = 0; } else { s.y = ny; if (ny - h > .25 || s.air) s.air += dt; if (ny - h <= .25 && s.vy < 0) { s.y = h; s.vy = -3; if (s.air > .45) land(); s.air = 0; } }
  }
  s.spd = Math.hypot(s.vx, s.vz); springs(dt, I);
}
// four wheels follow the ground one by one; the body rides on springs above them. Rails, kerbs and grass come from World.rough
function springs(dt, I) {
  const s = st, b = sus, sa = Math.sin(s.a), ca = Math.cos(s.a), R = World.rough, up = World.blockAt(s.x, s.z) ? .15 : 0; let m = 0; if (up !== b.slab) { const d = up - (b.slab ?? up); b.slab = up; if (!s.air) { b.y -= d; for (let i = 0; i < 4; i++) b.w[i] -= d; if (d && s.spd > 3) { b.jolt = 1; thump(.18); } } } // a kerb
  for (let i = 0; i < 4; i++) { const [x, z] = AX[i], wx = s.x + sa * z + ca * x, wz = s.z + ca * z - sa * x, k = s.air ? -.09 : R(wx, wz, s.road) * (s.road ? 1.9 : cl(s.spd / 9, .15)), o = b.w[i]; b.w[i] += (k - o) * (1 - Math.exp(-dt * (s.air ? 9 : 70))); if (s.road && k - o > .045 && s.spd > 4 && !s.air) { if (b.jolt < .35) thump(.12); b.jolt = Math.min(1, b.jolt + .5); } m += b.w[i] / 4; }
  const f = 190 * P.sus * Math.pow(1300 / P.kg, .4), c = 11 * Math.sqrt(P.sus), fl = (b.w[0] + b.w[1] - b.w[2] - b.w[3]) / 5.4, rl = (b.w[1] + b.w[3] - b.w[0] - b.w[2]) / 3.3, long = s.air ? 0 : (s.boost ? -.034 : -I.g * .025 * cl(1.4 - s.spd / 60)) + (I.b && s.spd > 2 ? .052 * (s.bp || 0) : 0), lat = s.air ? 0 : cl(-s.w * s.spd * .006, -.115, .115) * (P.kg / 1400) / Math.sqrt(P.sus);
  b.vy += ((s.air ? .04 : m) - b.y) * f * dt - b.vy * c * dt; b.y = cl(b.y + b.vy * dt, -.1, .3); b.vp += ((-fl + long) - b.p) * f * dt - b.vp * c * dt; b.p += b.vp * dt; b.vr += ((rl + lat) - b.r) * f * dt - b.vr * c * dt; b.r += b.vr * dt;
}
function crash(v) {
  if (v < 7) return; thump(cl(v / 35)); sus.vp += cl(v / 30) * .5; shakeT = calm ? 0 : cl(v / 40) * .5; spark(12);
  if (chain > 0 && v > 9) { say(`Crash! -${Math.round(chain * mult)}`); chain = 0; mult = 1; dtime = 0; calmT = 0; }
  if (job?.kind === 'cargo' && !(job.wait > 0) && v > 11 && clock - (job.hitAt || -9) > 1) { job.hitAt = clock; job.t += 3; say('Careful! -3 seconds'); }
}
function bounce(nx, nz, depth, e = .35) { st.x += nx * depth; st.z += nz * depth; const vn = st.vx * nx + st.vz * nz; if (vn < 0) { st.vx -= nx * vn * (1 + e); st.vz -= nz * vn * (1 + e); st.vx *= .93; st.vz *= .93; crash(-vn); } }
function hit() {
  for (const off of [1.15, -1.15]) {
    const cx = st.x + Math.sin(st.a) * off, cz = st.z + Math.cos(st.a) * off, R = .95;
    for (const o of World.solids(cx, cz)) {
      if (o.w) { if (o.top && st.y - World.grid(o.x, o.z) > o.top - .2) continue; let dx = cx - o.x, dz = cz - o.z; const cs = o.a ? o.cs : 1, sn = o.a ? o.sn : 0; [dx, dz] = [dx * cs - dz * sn, dx * sn + dz * cs]; const push = (nx, nz, q) => bounce(nx * cs + nz * sn, nz * cs - nx * sn, q), qx = cl(dx, -o.w, o.w), qz = cl(dz, -o.d, o.d); let ex = dx - qx, ez = dz - qz, d = Math.hypot(ex, ez); if (d > R) continue; if (d < 1e-4) { const a = o.w - Math.abs(dx), b = o.d - Math.abs(dz); a < b ? push(Math.sign(dx) || 1, 0, a + R) : push(0, Math.sign(dz) || 1, b + R); } else push(ex / d, ez / d, R - d); }
      else { const dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz) || .01; if (d < o.r + R && st.y - World.grid(o.x, o.z) < 1.2) bounce(dx / d, dz / d, o.r + R - d, o.rail ? .1 : .35); }
    }
  }
  for (const r of World.RAMPS) { const dx = st.x - r.x, dz = st.z - r.z; if (dx > 40 || dx < -40 || dz > 40 || dz < -40) continue; const S = Math.sin(r.a), C = Math.cos(r.a), f = dx * S + dz * C, q = dx * C - dz * S, L = r.l / 2, da = st.a - r.a, hw = .95 * Math.abs(Math.cos(da)) + 2.2 * Math.abs(Math.sin(da)), hl = .95 * Math.abs(Math.sin(da)) + 2.2 * Math.abs(Math.cos(da)), top = World.base(r.x, r.z) + World.shape(r.k, cl(f / r.l + .5, 0, .999)) * r.h;
    if (top - st.y < .55) continue; const sd = Math.abs(q) - r.w, en = Math.abs(f) - L; if (sd >= hw || en >= hl || (sd < 0 && en < 0)) continue; if (sd > en) bounce(C * Math.sign(q), -S * Math.sign(q), hw - sd, .1); else bounce(S * Math.sign(f), C * Math.sign(f), hl - en, .1); }
  if (world) for (const t of world.trains) for (const c of t.cars) { const dx = st.x - c.x, dz = st.z - c.z; if (dx * dx + dz * dz > 160 || st.y - c.y > 3.6) continue; const s = Math.sin(c.a), k = Math.cos(c.a), f = dx * s + dz * k, q = dx * k - dz * s; if (Math.abs(f) < 11 && Math.abs(q) < 2.7 && t.live) { const e = Math.sign(q) || 1; st.x += k * e * (2.7 - Math.abs(q)); st.z -= s * e * (2.7 - Math.abs(q)); st.vx = s * TV0 * .8 + k * e * 13; st.vz = k * TV0 * .8 - s * e * 13; st.vy = 5; st.air = .01; st.w = e * 3; crash(30); trainT = 2; say('Hit by a train!'); } }
  if (life) for (const list of [life.all, rivals]) for (const t of list) { const ddx = st.x - t.x, ddz = st.z - t.z; if (ddx > 9 || ddx < -9 || ddz > 9 || ddz < -9 || Math.abs(st.y - t.y) > 2) continue; const s = Math.sin(t.a), c = Math.cos(t.a), L = Math.max(0, t.len / 2 - 1.1), f = cl(ddx * s + ddz * c, -L, L), dx = st.x - t.x - s * f, dz = st.z - t.z - c * f, d = Math.hypot(dx, dz) || .01, R = t.len > 6 ? 2.75 : 2.3; if (d < R) { const nx = dx / d, nz = dz / d, vn = (st.vx - (t.vx || 0)) * nx + (st.vz - (t.vz || 0)) * nz, m = P.kg / (P.kg + (t.len > 6 ? 9000 : t.kind === 'auto' ? 450 : 1400)); bounce(nx, nz, R - d, .5 * (1 - m)); if (vn < -2 && 'kx' in t) { const k = Math.min(16, -vn) * m * 1.5; t.kx = -nx * k; t.kz = -nz * k; t.kw = (nx * c - nz * s) * k * .16 * (f > 0 ? 1 : -1); t.stop = 2.6; honk(); } } }
}
function reset(msg) {
  if (job?.L) { const g = job.L.pts[job.k]; place(g.x, g.z, Math.atan2(g.tx, g.tz)); if (msg) say(msg); return; }
  const n = World.nearRoad(st.x, st.z, 6), p = msg ? st.lastRoad : n ? { x: n.p.x, z: n.p.z, a: Math.atan2(n.p.tx, n.p.tz) } : st.lastRoad;
  Object.assign(st, { x: p.x, z: p.z, a: p.a, y: World.ground(p.x, p.z), vx: 0, vz: 0, vy: 0, w: 0, air: 0, drifting: false, slip: 0, aim: 0, aimV: 0, don: 0, full: 0, rev: 0, whip: 0, pull: 0, spin: 0, lane: 0, calm: 0, again: 0, grip: P.grip, steer: 0 }); chain = 0; mult = 1; dtime = 0; if (msg) say(msg); snapCam();
}
function place(x, z, a) { Object.assign(st, { x, z, a, y: World.ground(x, z), vx: 0, vz: 0, vy: 0, w: 0, air: 0, drifting: false, slip: 0, aim: 0, aimV: 0, don: 0, full: 0, rev: 0, whip: 0, pull: 0, spin: 0, lane: 0, calm: 0, again: 0, grip: P.grip, steer: 0, steer: 0 }); chain = 0; mult = 1; dtime = 0; snapCam(); }
function land() { const p = Math.round(st.air * 400); addScore(p); say(`Air time! +${p}`); thump(.3); st.nos = cl(st.nos + .2); puff(6); }

// ---- score, challenges and the things you find
function addScore(p) { score += p; coins(p / 12); if (job && !(job.wait > 0)) job.pts += p; if (score > save.best) save.best = Math.round(score); }
let msgT = 0; function say(t, s = 1.8) { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = s; }
let purse = 0; function coins(n) { purse += n; const k = Math.floor(purse); purse -= k; save.coins += k; }
const PRAISE = [[600, 'Nice!'], [2500, 'Awesome!'], [7000, 'Incredible!'], [15000, 'Drift King!']];
let swing = 0; const rate = a => a > .8 ? 'Perfect angle' : a > .55 ? 'Great angle' : a > .33 ? 'Good angle' : 'Drift';
function scoring(dt) {
  const ang = Math.abs(st.slip);
  if (st.drifting && ang > .16 && st.spd > 7 && !st.air) { dtime += dt; calmT = 0; mult = Math.min(5, 1 + (dtime / 2.5 | 0)); chain += Math.min(ang, 1.2) * st.spd * dt * 13 * (st.road ? 1 : .5); st.nos = cl(st.nos + dt * .13); const d = Math.sign(st.slip); if (ang > .3 && ang < 1.5 && !st.rev) { if (swing && d !== swing) { const b = Math.round(60 + st.spd * 7); chain += b; say(`Switch +${b * mult}`, .9); } swing = d; } }
  else if (chain > 0 && (calmT += dt) > 1.1) { bank(); swing = 0; }
}
function bank() { const p = Math.round(chain * mult); chain = 0; mult = 1; dtime = 0; if (p < 40) return; addScore(p); const w = PRAISE.filter(q => p >= q[0]).pop(); if (w) say(`${w[1]} +${p}`); chime(p > 1800 ? 3 : 2); store(); }
// ---- finding the way: every road joined into one net, and the shortest path through it
const net = { P: [], E: [], cell: new Map() };
function weave() {
  const key = (x, z) => (Math.floor(x / 12) + 500) * 2000 + Math.floor(z / 12) + 500; const add = (a, b) => { const p = net.P[a], q = net.P[b], d = Math.hypot(p.x - q.x, p.z - q.z); net.E[a].push([b, d]); net.E[b].push([a, d]); };
  World.roads.forEach((r, ri) => { if (r.track) return; let last = -1, first = -1; r.pts.forEach(p => { const i = net.P.push({ x: p.x, z: p.z, tx: p.tx, tz: p.tz, ri, w: r.w }) - 1; net.E.push([]); if (last >= 0) add(last, i); else first = i; last = i; const k = key(p.x, p.z); (net.cell.get(k) || net.cell.set(k, []).get(k)).push(i); }); if (r.closed) add(last, first); });
  net.P.forEach((p, i) => { let best = {}; for (let dx = -12; dx <= 12; dx += 12) for (let dz = -12; dz <= 12; dz += 12) for (const j of net.cell.get(key(p.x + dx, p.z + dz)) || []) { const q = net.P[j]; if (q.ri === p.ri) continue; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < 11 && (!best[q.ri] || d < best[q.ri][1])) best[q.ri] = [j, d]; } for (const k in best) add(i, best[k][0]); });
}
const closest = (x, z) => { let b = 0, m = 1e9; net.P.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; b = i; } }); return b; };
function path(ax, az, bx, bz) {
  const s = closest(ax, az), t = closest(bx, bz), D = new Float64Array(net.P.length).fill(1e9), from = new Int32Array(net.P.length).fill(-1), H = [[0, s]]; D[s] = 0;
  while (H.length) { const [d, i] = H[0], e = H.pop(); if (H.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[k] = H[c]; k = c; } H[k] = e; } if (i === t) break; if (d > D[i]) continue; for (const [j, w] of net.E[i]) { const n = d + w; if (n < D[j]) { D[j] = n; from[j] = i; let k = H.length; H.push([n, j]); while (k && H[(k - 1) >> 1][0] > n) { H[k] = H[(k - 1) >> 1]; k = (k - 1) >> 1; } H[k] = [n, j]; } } }
  const o = []; for (let i = t; i >= 0; i = from[i]) o.push(net.P[i]); return line(o.reverse());
}
// distances and directions along an open line
function line(q) { const p = q.filter((a, i) => !i || Math.hypot(a.x - q[i - 1].x, a.z - q[i - 1].z) > .5).map(a => ({ x: a.x, z: a.z, bend: 0 })); let s = 0; p.forEach((a, i) => { const b = p[Math.min(i + 1, p.length - 1)], c = p[Math.max(i - 1, 0)], l = Math.hypot(b.x - c.x, b.z - c.z) || 1; a.tx = (b.x - c.x) / l; a.tz = (b.z - c.z) / l; if (i) s += Math.hypot(a.x - c.x, a.z - c.z); a.s = s; }); p.forEach((a, i) => { const b = p[Math.min(i + 2, p.length - 1)]; a.bend = Math.abs(a.tx * b.tz - a.tz * b.tx) * 9 / Math.max(3, b.s - a.s); }); return { pts: p, len: s }; }
// move the marker on a line to the point nearest the car, looking only a little way back and ahead: short cuts do not count
function follow(L, k, closed) { const n = L.pts.length; let b = k, m = 1e9; for (let q = -6; q <= 22; q++) { const i = closed ? (k + q + n) % n : cl(k + q, 0, n - 1), p = L.pts[i], d = (p.x - st.x) ** 2 + (p.z - st.z) ** 2; if (d < m) { m = d; b = i; } } return [b, Math.sqrt(m)]; }

// ---- missions. Drive into a ring: a card tells what to do, the time and the prize, and asks whether to start
const road = to => World.roads.find(r => r.to === to || r.n === to), onR = (r, f, o = 0) => { const p = r.pts[Math.round(cl(f) * (r.pts.length - 1))]; return [p.x + p.tz * o, p.z - p.tx * o, p]; };
const sp = World.spiral, dp = World.desert, tr = World.ring, TK = World.roads[World.TRACK], tk0 = onR(TK, .975), off = (o, x, z) => [o[0] + x, o[1] + z], CB = World.CITY.blocks;
const KIND = { drift: ['Drift', '#ff5a3c'], gates: ['Time', '#37c8ff'], cargo: ['Delivery', '#7ee05a'], speed: ['Top speed', '#ffcf33'], stunt: ['Stunt', '#d06bff'], race: ['Race', '#ff9b2e'], track: ['Race track', '#ff9b2e'] };
const J = (id, n, kind, at, o) => ({ id, n, kind, x: at[0], z: at[1], ...o });
const vil = World.roads.filter(r => r.town && !r.lane)[1], endOf = r => onR(r, .97);
const JOBS = [
  J('trace', 'Race Track', 'track', tk0, { prize: 2500, laps: 2 }),
  J('nagar', 'City Grand Prix', 'race', [-280, 3], { prize: 2000, laps: 2, line: () => Life.block(1, 5, 1, 5, 1), v: 40 }),
  J('ghatrace', 'Mountain Downhill', 'race', sp(.96), { prize: 2200, laps: 1, line: () => line([...World.roads[1].pts].reverse()), v: 31, open: 1 }),
  J('ringrace', 'Island Tour', 'race', tr(.35, 0), { prize: 3500, laps: 1, line: () => Life.loop(Life.left(World.roads[0].pts.slice(0, -1), 0)), v: 47 }),
  J('parking', 'Parking Drift', 'drift', [CB[21].x, CB[21].z], { prize: 700, t: 35, goal: [1500, 4500, 9000] }),
  J('gaon', 'Seaside Village', 'drift', onR(vil, .4), { prize: 800, t: 35, goal: [1500, 4500, 9000] }),
  J('port', 'Harbour Drift', 'drift', off(World.HB, 60, 815), { prize: 800, t: 35, goal: [2500, 7000, 14000] }),
  J('run', 'Runway Drift', 'drift', off(World.AP, -250, -550), { prize: 800, t: 35, goal: [2500, 7000, 14000] }),
  J('hill', 'Mountain Drift', 'drift', sp(.45), { prize: 900, t: 40, goal: [1500, 4500, 9000] }),
  J('sand', 'Desert Drift', 'drift', dp(2.2), { prize: 900, t: 40, goal: [1800, 5000, 10000] }),
  J('chai', 'Tea Delivery', 'cargo', [140, -218], { prize: 900, to: () => onR(vil, .75), v: 21, what: 'Take hot tea to the village' }),
  J('dawai', 'Medicine Express', 'cargo', [-140, 218], { prize: 1000, to: () => onR(road('lake'), .5), v: 22, what: 'Take medicine to the lake village' }),
  J('taxi', 'Airport Taxi', 'cargo', [-280, -110], { prize: 1100, to: () => endOf(road('run')), v: 24, what: 'Get your passenger to the airport before the flight' }),
  J('machhi', 'Fish Express', 'cargo', onR(road('harbour'), .93), { prize: 1100, to: () => [280, 110], v: 23, what: 'Take fresh fish from the harbour to the city' }),
  J('chadhai', 'Hill Climb', 'gates', sp(.03), { prize: 1100, line: () => line(World.roads[1].pts), v: 24 }),
  J('rally', 'Desert Rally', 'gates', dp(5.2), { prize: 1100, line: () => { const p = World.roads[2].pts.slice(0, -1), i = p.reduce((b, q, k) => Math.hypot(q.x - dp(5.2)[0], q.z - dp(5.2)[1]) < Math.hypot(p[b].x - dp(5.2)[0], p[b].z - dp(5.2)[1]) ? k : b, 0); return line([...p.slice(i), ...p.slice(0, i)]); }, v: 28 }),
  J('jheel', 'Lake Sprint', 'gates', onR(road('lake'), .02), { prize: 1000, line: () => line(road('lake').pts), v: 27 }),
  J('paani', 'Lake Rally', 'gates', onR(road('ford'), 1), { prize: 1300, line: () => { const f = road('ford').pts.slice().reverse(), l = road('lake').pts.slice(0, -1), e = f[f.length - 1], s = f[0], near = q => l.reduce((b, p, k) => Math.hypot(p.x - q.x, p.z - q.z) < Math.hypot(l[b].x - q.x, l[b].z - q.z) ? k : b, 0), i = near(e), j = near(s), half = []; for (let k = i; k !== j; k = (k + 1) % l.length) half.push(l[k]); return line([...f, ...half, ...f.slice(0, f.length * .6 | 0)]); }, v: 24 }),
  J('hawa', 'Highway Top Speed', 'speed', onR(road('high'), .12), { prize: 900, t: 32, goal: [170, 205, 240] }),
  J('sprint', 'Runway Speed', 'speed', off(World.AP, -745, -550), { prize: 900, t: 20, goal: [160, 185, 215] }),
  J('stunt', 'Stunt Park', 'stunt', off(World.SP, -110, -112), { prize: 1200, t: 60, goal: [1500, 4000, 8000] }),
];
const rings = [], marks = [], stars = n => '★'.repeat(n) + '☆'.repeat(3 - n), rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
const SPOTS = [tr(2.61, 150), tr(2.74, 215), tr(2.98, 280), off(World.TR, -250, 288), off(World.TR, -492, 392), off(World.AP, -450, -505), off(World.AP, -720, -550), off(World.AP, -335, -495), off(World.HB, 60, 910), off(World.HB, -20, 860), sp(.98), sp(.2), sp(.66), dp(.8), dp(4), [CB[15].x + 14, CB[15].z], [CB[5].x, CB[5].z], [-420, 220], [420, -220], [0, 330], onR(road('high'), .5, 30), onR(road('high'), .95), onR(road('lake'), .3), onR(road('lake'), .7), tr(.9), tr(2.4), tr(3.9), tr(5.2), off(World.SP, 34, -108), [-3, 275]];
const mmss = t => `${t / 60 | 0}:${(t % 60).toFixed(1).padStart(4, '0')}`, LAPS = [60, 70, 85];
let life = null, fleet = null; const rivals = []; let gps = null, gateM = null;
const nice = t => Math.round(t / 5) * 5;
function lineOf(j) { if (!j.L) { if (j.line) j.L = j.line(); else if (j.to) { const [x, z] = j.to(); j.L = path(j.x, j.z, x, z); } } return j.L; }
function targets(j) { if (j.goal) return j.goal; const l = lineOf(j).len; return j.g3 = j.g3 || [nice(l / (j.v * .64)), nice(l / (j.v * .84)), nice(l / (j.v * 1.05))]; }
// ---- cards: details before a mission, and the result right after it
function card(o) {
  modal = o; letGo(); $('ot').textContent = o.tag; $('ot').style.color = o.col || '#ffcf33'; $('on').textContent = o.title; $('od').textContent = o.text || ''; $('or').replaceChildren(...(o.rows || []).flatMap(([a, b]) => { const p = document.createElement('dt'), q = document.createElement('dd'); p.textContent = a; q.textContent = b; return [p, q]; }));
  $('oa').replaceChildren(...o.acts.map(([t, f], i) => { const b = document.createElement('button'); b.textContent = t; b.className = i ? 'pl' : 'pr'; if (i === o.acts.length - 1) b.id = 'no'; b.onclick = () => { modal = null; $('offer').hidden = true; document.body.classList.remove('ask'); f?.(); hudT = 0; }; return b; })); $('offer').hidden = false; document.body.classList.add('ask'); $('oa').firstChild.focus({ preventScroll: true });
}
const goalRow = (j, u) => { const g = targets(j); return [`${stars(1)} ${g[0]}${u}`, `${stars(2)} ${g[1]}${u}`, `${stars(3)} ${g[2]}${u}`].join('   '); };
const bestOf = j => save.rec[j.id] == null ? 'None yet' : j.kind === 'race' ? `Position ${save.rec[j.id]}` : ['gates', 'cargo', 'lap'].includes(j.kind) ? mmss(save.rec[j.id]) : j.kind === 'speed' ? save.rec[j.id] + ' km/h' : save.rec[j.id].toLocaleString('en-IN');
let left = null, stay = false, inTk = false; // the ring or track just answered; it asks again only after you have driven away from it
function offer(j) {
  left = JOBS.find(q => q.id === j.id) || j; if (j.kind === 'track') inTk = true; chime(2); const K = KIND[j.kind], no = ['No', () => {}], R = ['Reward', `${rs(j.prize * .5)} to ${rs(j.prize * 1.5)}`], o = { tag: K[0], col: K[1], title: j.n };
  if (j.kind === 'track') { const lap = { ...j, id: 'lap', n: 'Solo Lap', kind: 'lap', laps: 1, line: () => TK_L(), goal: LAPS, prize: 1500 }, race = { ...j, kind: 'race', line: () => TK_L(), v: 39 }; return card({ ...o, text: 'Do you want to start a race?', rows: [['Race', `3 rivals, ${j.laps} laps. Up to ${rs(j.prize * 1.5)}`], ['Solo lap', `${stars(3)} 60s   ${stars(2)} 70s   ${stars(1)} 85s. Up to ${rs(lap.prize * 1.5)}`], ['Best', `Race: ${bestOf(race)}. Lap: ${bestOf(lap)}`]], acts: [['Yes, race', () => begin(race)], ['Solo lap', () => begin(lap)], ['No, just drive', () => { stay = true; }]] }); }
  const km = j.line || j.to ? (lineOf(j).len * (j.laps || 1) / 1000).toFixed(1) + ' km' : '';
  card({ ...o, text: { drift: 'Drift as much as you can before time runs out.', gates: 'Drive through the blue gates in order.', cargo: `${j.what}. Follow the blue line. A hard crash costs 3 seconds.`, speed: 'Reach the highest speed you can in time. Save your nitro.', stunt: 'Jump off ramps, fly through rings and drift. Everything scores.', race: 'Race 3 rivals. Finish first.' }[j.kind], rows: [km ? ['Distance', km + (j.laps > 1 ? `, ${j.laps} laps` : '')] : null, j.kind === 'race' ? ['To win', `${stars(3)} 1st   ${stars(2)} 2nd   ${stars(1)} 3rd`] : [km ? 'Time' : 'Time', j.t ? j.t + ' seconds' : targets(j)[0] + ' seconds'], j.kind === 'race' ? null : ['Target', goalRow(j, j.kind === 'speed' ? ' km/h' : km ? 's' : '')], R, ['Best', bestOf(j)]].filter(Boolean), acts: [['Yes, start', () => begin(j)], no] });
}
let tkl = null; const TK_L = () => { if (!tkl) { const p = TK.pts.slice(0, -1), i = Math.round(p.length * .985); tkl = Life.loop([...p.slice(i), ...p.slice(0, i)].map(q => [q.x, q.z])); } return tkl; };
const RV = [['toofan', '#c98a12', 'Max'], ['raja', '#20344f', 'Zoe'], ['bijli', '#8f1c16', 'Rocky']];
function begin(j) {
  gps = null; bankDrop(); const L = lineOf(j); rivals.length = 0; job = { j, kind: j.kind, wait: 3.2, t: 0, pts: 0, L, k: 0, lap: 0, i: 0, top: 0, hits: 0, count: 4, limit: j.t || (j.kind === 'race' ? 0 : targets(j)[0] * 1.15) };
  let p = L ? L.pts[j.kind === 'race' && !j.open ? 0 : 0] : null; if (p) place(p.x + p.tz * (j.kind === 'race' ? 2.4 : 0), p.z - p.tx * (j.kind === 'race' ? 2.4 : 0), Math.atan2(p.tx, p.tz)); else { const n = World.nearRoad(j.x, j.z, 3); if (n && n.d < 9) place(n.p.x, n.p.z, Math.atan2(n.p.tx, n.p.tz)); else place(j.x, j.z, j.kind === 'speed' ? PI / 2 : j.id === 'run' ? -PI / 2 : st.a); }
  if (j.id === 'hawa') { const r = road('high').pts, d = Math.atan2(r[20].x - r[10].x, r[20].z - r[10].z); st.a = d; snapCam(); }
  if (j.kind === 'gates' || j.kind === 'cargo') { const n = Math.max(3, Math.round(L.len / (j.kind === 'cargo' ? 260 : 130))); job.gates = Array.from({ length: n }, (_, i) => { const s = L.len * (i + 1) / n; let k = L.pts.findIndex(q => q.s >= s - 3); if (k < 0) k = L.pts.length - 1; const q = L.pts[k]; return { x: q.x, z: q.z, a: Math.atan2(q.tx, q.tz), k }; }); }
  if (j.kind === 'race') RV.forEach(([kind, col, name], i) => rivals.push({ kind, col, name, len: 4.6, s: 7 + i * 7.500, off: i % 2 ? 2.2 : -2.2, side: i % 2 ? 2.2 : -2.2, cv: 0, lap: 0, sk: [.9, .96, 1.02][i], x: 0, y: 0, z: 0, a: 0, roll: 0, vx: 0, vz: 0, k: 0, done: 0 })); if (rivals.length) race(0); st.nos = Math.max(st.nos, .5);
}
const bankDrop = () => { chain = 0; mult = 1; dtime = 0; };
// the other racers: they brake for bends, pass slower traffic, and stay near you so that it remains a race
function race(dt) {
  const { L, j, wait } = job, n = L.pts.length, me = job.lap * L.len + L.pts[job.k].s;
  for (const t of rivals) {
    let k = t.k; while (k < n - 1 && L.pts[k + 1].s <= t.s) k++; if (L.pts[k].s > t.s) { k = 0; while (k < n - 1 && L.pts[k + 1].s <= t.s) k++; } t.k = k; const at = q => L.pts[j.open ? Math.min(n - 1, k + q) : (k + q) % n], a = at(0), b = at(1), gap = (t.lap * L.len + t.s) - me; let v = j.v * 1.18; for (const q of [1, 4, 8, 13]) { const c = at(q).bend / 9, d = q * 3; if (c > .002) v = Math.min(v, Math.sqrt(10.5 / c + 2 * 9 * d)); } v = v * t.sk * cl(1 - gap * .002, .66, 1.12); if (t.done) v = 12;
    let want = t.side; for (const c of life.cars) { const dx = c.x - t.x, dz = c.z - t.z; if (dx > 40 || dx < -40 || dz > 40 || dz < -40) continue; const f = dx * a.tx + dz * a.tz, q = dx * a.tz - dz * a.tx + t.off; if (f > -4 && f < 36 && Math.abs(q - want) < 2.9) want = q > 0 ? q - 3.3 : q + 3.3; if (f > 2 && f < 9 && Math.abs(q - t.off) < 1.9) v = Math.min(v, c.cv + 1); } for (const o of rivals) if (o !== t) { const g = o.s - t.s; if (g > 0 && g < 6 && Math.abs(o.off - t.off) < 1.8) v = Math.min(v, o.cv); }
    const lim = 5; t.off += cl(cl(want, -lim, lim) - t.off, -4.5 * dt, 4.5 * dt); if (wait > 0) v = 0; t.cv += cl(v - t.cv, -16 * dt, (9 - t.cv * .11) * dt); t.s += t.cv * dt; if (t.s >= L.len) { if (j.open) t.s = L.len - .01; else t.s -= L.len; t.lap++; t.k = 0; if (t.lap >= (j.laps || 1) && !t.done) t.done = ++job.fin || (job.fin = 1); }
    const g = b.s > a.s ? b.s - a.s : L.len - a.s || 3, f = cl((t.s - a.s) / g), tx = lp(a.tx, b.tx, f), tz = lp(a.tz, b.tz, f), x = lp(a.x, b.x, f) + tz * t.off, z = lp(a.z, b.z, f) - tx * t.off, y1 = World.base(x + tx * 1.4, z + tz * 1.4), y2 = World.base(x - tx * 1.4, z - tz * 1.4); t.x = x; t.z = z; t.y = (y1 + y2) / 2 + .14; t.pitch = -Math.atan((y1 - y2) / 2.8); t.a = Math.atan2(tx, tz) + cl((want - t.off) * .03, -.12, .12); t.vx = tx * t.cv; t.vz = tz * t.cv; t.roll += t.cv * dt / .345;
  }
}
const rank = () => { const me = job.lap * job.L.len + job.L.pts[job.k].s; return 1 + rivals.filter(t => t.done || t.lap * job.L.len + t.s > me).length; };
function finish(n, value, text, better) {
  const { j } = job, old = save.stars[j.id] || 0, gain = n ? Math.round(j.prize * (n > old ? .5 * n : .15 * n)) : 0, rec = value != null && (save.rec[j.id] == null || better(value, save.rec[j.id])); if (rec) save.rec[j.id] = value; if (n > old) save.stars[j.id] = n; save.coins += gain; job = null; rivals.length = 0; store(); chime(n + 1);
  card({ tag: n ? 'You won' : 'Not this time', col: n ? '#7ee05a' : '#ff6b57', title: n ? stars(n) : j.n, text, rows: [['Reward', gain ? '+' + rs(gain) : rs(0)], ['Best', bestOf(j) + (rec ? '  New record!' : '')], ['Cash', rs(save.coins)]], acts: [['Try again', () => begin(j)], ['Continue', () => {}]] });
}
function quitJob() { if (!job) return; const j = job.j; job = null; rivals.length = 0; left = j; $('quit').blur(); say('Mission cancelled'); }
function missions(dt) {
  if (!job) {
    if (inTk && !onTrack(70)) inTk = stay = false;
    if (left && (left.kind === 'track' && stay ? !onTrack(70) : Math.hypot(left.x - st.x, left.z - st.z) > 18)) left = null;
    if (left || st.air) return; for (const j of JOBS) if (Math.hypot(j.x - st.x, j.z - st.z) < 6.500 && Math.abs(World.grid(j.x, j.z) - st.y) < 4) return offer(j);
    if (!inTk && onTrack(TK.w)) offer(JOBS[0]); return;
  }
  const { j, L } = job; if (job.wait > 0) { job.wait -= dt; const c = Math.ceil(job.wait); if (c !== job.count) { job.count = c; if (c > 0 && c < 4) { say(String(c), 1); chime(1); } else if (c <= 0) { say('GO!', .9); chime(3); } } if (rivals.length) race(dt); return; }
  job.t += dt; job.top = Math.max(job.top, st.spd * 3.6); const leftT = job.limit - job.t, by = (v, g) => g.filter(q => v >= q).length, less = (v, g) => g.filter(q => v <= q).length, hi = (a, b) => a > b, lo = (a, b) => a < b;
  if (L && (j.kind === 'race' || j.kind === 'lap')) { const o = job.k, [k, d] = follow(L, o, !j.open), n = L.pts.length; if (d < 26) { job.k = k; job.far = 0; if (!j.open) { if (o > n * .8 && k < n * .2) job.lap++; else if (o < n * .2 && k > n * .8) job.lap--; } else if (k >= n - 3) job.lap = 1; } else if ((job.far = (job.far || 0) + dt) > 5) { job.far = 0; reset('Back on the race route'); } }
  if (j.kind === 'race') { race(dt); if (job.lap >= (j.laps || 1)) { const r = 1 + rivals.filter(t => t.done).length; finish(4 - r, r, `You finished number ${r}. Time ${mmss(job.t)}.`, lo); } return; }
  if (j.kind === 'lap') { if (job.lap >= 1) finish(less(job.t, LAPS), +job.t.toFixed(2), `Lap time ${mmss(job.t)}.`, lo); else if (job.t > 150) finish(0, null, 'That took too long.', lo); return; }
  if (job.gates) { const g = job.gates[job.i]; if (L) job.k = Math.max(job.k, follow(L, job.k)[0]); if (Math.hypot(g.x - st.x, g.z - st.z) < 11) { job.i++; chime(1); st.nos = cl(st.nos + .08); if (job.i === job.gates.length) return finish(Math.max(1, less(job.t, targets(j))), +job.t.toFixed(2), j.kind === 'cargo' ? `Delivered. Time ${mmss(job.t)}.` : `Time ${mmss(job.t)}.`, lo); } if (leftT <= 0) finish(0, null, 'Out of time. A little faster!', lo); return; }
  if (leftT <= 0) { if (j.kind === 'speed') { const v = Math.round(job.top); finish(by(v, j.goal), v, `Top speed ${v} km/h.`, hi); } else { if (chain) bank(); const p = Math.round(job.pts); finish(by(p, j.goal), p, `${p.toLocaleString('en-IN')} points.${p < j.goal[0] ? ` You needed ${j.goal[0]}.` : ''}`, hi); } }
}
const onTrack = w => { if (Math.abs(st.x - World.PADS[1].x) > 320 || Math.abs(st.z - World.PADS[1].z) > 360) return false; let m = 1e9; for (const p of TK.pts) m = Math.min(m, (p.x - st.x) ** 2 + (p.z - st.z) ** 2); return m < w * w; };
// the blue line on the map
function navPts() { if (job) return job.gates ? job.L.pts.slice(job.k) : job.L && job.kind === 'race' ? job.L.pts : null; if (gps) { const [k, d] = follow(gps.L, gps.k); if (d < 40) gps.k = k; else if (d > 70 && playing && clock - gps.at > 2) { gps.L = path(st.x, st.z, gps.x, gps.z); gps.k = 0; gps.at = clock; } if (Math.hypot(gps.x - st.x, gps.z - st.z) < 20) { gps = null; return null; } return [...gps.L.pts.slice(gps.k), gps]; } return null; }
function setGps(j) { gps = { x: j.x, z: j.z, n: j.n, k: 0, at: clock, L: path(st.x, st.z, j.x, j.z) }; say(`Route: ${j.n}`); }
function wear() { if (look) { scene.remove(look.g); look.g.traverse(o => { if (o.isMesh) o.material.dispose(); }); } look = Cars.hero(save.car, mod(save.car)); scene.add(look.g); tune(); lights(); }
function setup() {
  st.y = World.ground(st.x, st.z); world = World.build(scene); lawn(); weave(); wear(); const mc = world.gates[0]; world.trains.forEach((t, i) => t.s = mc.s - TV0 * 45 - i * World.rail.len / world.trains.length); trains(0);
  fleet = Cars.fleet(scene); life = Life.create(scene, fleet); life.step(0, st, world.gates, world.signals);
  for (const j of JOBS) { const c = KIND[j.kind][1], m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, fog: false }), g = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(5.5, .13, 8, 60), m), b = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 26, 40, 1, true), glowM(c)); m.color.multiplyScalar(1.6); t.rotation.x = PI / 2; t.position.y = .35; b.position.y = 13; g.add(t, b); g.position.set(j.x, World.base(j.x, j.z), j.z); scene.add(g); rings.push(g); }
  { const m = new THREE.MeshBasicMaterial({ color: '#37c8ff', fog: false }); m.color.multiplyScalar(2); const mk = () => { const g = new THREE.Group(); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 6.4, 10), m); p.position.set(s * 8, 3.2, 0); g.add(p); } const b = new THREE.Mesh(new THREE.BoxGeometry(16.3, .28, .28), m), v = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.4), new THREE.MeshBasicMaterial({ color: '#37c8ff', transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false, fog: false })); b.position.y = 6.4; v.position.y = 3.2; g.add(b, v); g.visible = false; scene.add(g); return g; }; gateM = [mk(), mk()]; }
  const qm = lam({ color: '#ffb21c', emissive: '#c07000', roughness: .25, metalness: .6 }); SPOTS.forEach(([x, z], i) => { const g = World.questionMark(.62, qm); g.position.set(x, World.base(x, z) + 2.6, z); g.visible = !save.got.includes(i); scene.add(g); marks.push(g); });
  for (const [o, x, z, n, dx, dz] of [[World.HB, 10, 815, 7, 14, 0], [World.HB, 10, 895, 7, 14, 0], [World.AP, -650, -538, 8, 24, 0], [World.AP, -650, -562, 8, 24, 0], [World.TR, -478, 236, 7, 0, 6], [World.SP, -150, -40, 9, 9, 0], [[CB[21].x, CB[21].z], -36, -6, 7, 12, 0]]) for (let i = 0; i < n; i++) cones.push({ x: o[0] + x + dx * i, z: o[1] + z + dz * i, y: 0, vx: 0, vz: 0, vy: 0, r: 0, hit: 0 });
  const cg = Cars.pack([[new THREE.ConeGeometry(.25, .78, 16).translate(0, .42, 0), '#e2521c', [.6, 0, 0, 0]], [new THREE.CylinderGeometry(.115, .175, .2, 16).translate(0, .48, 0), '#e9e6de', [.5, 0, 0, 0]], [new THREE.BoxGeometry(.56, .05, .56).translate(0, .025, 0), '#24262a', [.8, 0, 0, 0]]]); coneM = new THREE.InstancedMesh(cg, lam({ vertexColors: true, roughness: .6 }), cones.length); coneM.castShadow = true; coneM.frustumCulled = false; scene.add(coneM); cones.forEach(c => c.y = World.base(c.x, c.z) + .1); setCones();
  setSky(SKIES.length); G.grade(GRADE); drawMap(); snapCam();
}
// a wall of light that fades upwards
const glowM = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) } }, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying float h;void main(){float a=pow(clamp(1.-h,0.,1.),3.);gl_FragColor=vec4(c*a*.3,1.);}' });
const cones = []; let coneM; const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), ONE = new V3(1, 1, 1), TV = new V3();
function setCones() { cones.forEach((c, i) => coneM.setMatrixAt(i, M4.compose(TV.set(c.x, c.y, c.z), QT.setFromEuler(EU.set(c.r, c.r * .7, 0)), ONE))); coneM.instanceMatrix.needsUpdate = true; }

// ---- trains round the island; the crossing gates come down before they arrive
let trainT = 0; const TV0 = 27, bell = { t: 0, k: 0 };
function trains(dt) {
  const R = World.rail, L = R.len, n = R.pts.length - 1, at = s => { const u = ((s % L) + L) % L / L * n, i = Math.min(n - 1, u | 0), k = u - i, a = R.pts[i], b = R.pts[i + 1]; return [lp(a.x, b.x, k), lp(a.z, b.z, k)]; };
  for (const t of world.trains) { t.s = (t.s + TV0 * dt + L) % L; t.cars.forEach((c, i) => { const m = t.s - 9 - i * 18.700, f = at(m + 6), b = at(m - 6), hy = World.base(...f), by = World.base(...b); c.x = (f[0] + b[0]) / 2; c.z = (f[1] + b[1]) / 2; c.y = (hy + by) / 2 + .24; c.a = Math.atan2(f[0] - b[0], f[1] - b[1]); c.g.position.set(c.x, c.y, c.z); c.g.rotation.set(-Math.atan2(hy - by, 12), c.a, 0, 'YXZ'); c.g.visible = Math.hypot(c.x - st.x, c.z - st.z) < 1500; }); t.live = 1; }
  trainT = Math.max(0, trainT - dt); let near = 1e9; for (const g of world.gates) { g.on = world.trains.some(t => { const d = ((g.s - t.s) % L + L) % L; return d < TV0 * 7.5 || L - d < 82; }); const d = Math.hypot(g.x - st.x, g.z - st.z); if (g.on) near = Math.min(near, d); g.open = cl(g.open + (g.on ? -dt / 2.2 : dt / 1.8)); const fl = (clock * 2.4 | 0) % 2, [off, lit] = world.gates.colors; g.lights.forEach((l, i) => l.forEach(m => m.color.copy(g.on && i === fl ? lit : off)));
    for (const a of g.arms) { a.bent = Math.max(0, a.bent - dt); a.m.rotation.z = 1.35 * sm(0, 1, g.open); a.m.rotation.y = a.bent > 0 ? -1.3 * cl(a.bent) : 0; if (g.open < .4 && !a.bent && d < 26 && st.spd > 2) { const s = Math.sin(st.a), c = Math.cos(st.a), v = (a.x - g.x) * g.tx + (a.z - g.z) * g.tz, f = (st.x + s * 1.9 - g.x) * g.tx + (st.z + c * 1.9 - g.z) * g.tz, q = Math.abs(-(st.x - g.x) * g.tz + (st.z - g.z) * g.tx); if (Math.abs(f - v) < .6 && q < g.w + 1) { a.bent = 5; thump(.4); spark(5); if (!trainT) say('Barrier smashed!'); } } } }
  bell.t -= dt; if (near < 150 && bell.t < 0 && playing) { bell.t = .36; bell.k ^= 1; if (ac) tone(bell.k ? 880 : 740, 0, .3, .22 * cl(1.15 - near / 150)); }
}
let was = [0, 0, 0]; function hoops() { for (const h of world.hoops) { const c = Math.cos(h.a), s = Math.sin(h.a), f = (st.x - h.x) * s + (st.z - h.z) * c, g = (was[0] - h.x) * s + (was[2] - h.z) * c; if (f * g < 0 && Math.abs(f - g) < 6) { const q = (st.x - h.x) * c - (st.z - h.z) * s, y = st.y + .6 - h.y; if (Math.hypot(q, y) < h.r) { addScore(1000); st.nos = 1; chime(4); say('Through the ring! +1000'); spark(14); } } h.g.scale.setScalar(1 + .015 * Math.sin(clock * 9 + h.x)); } was = [st.x, st.y, st.z]; }
function glowNear() { const on = isNight(); if (!on) return; let a = null, b = null; for (const l of world.lamps) { const d = (l[0] - st.x) ** 2 + (l[1] - st.z) ** 2; if (!a || d < a[1]) { b = a; a = [l, d]; } else if (!b || d < b[1]) b = [l, d]; } [a, b].forEach((q, i) => { const l = q[0]; street[i].position.set(l[0] + l[2] * 1.5, l[4] + 7.2, l[1] + l[3] * 1.5); }); let f = null, m = 1e9; for (const q of world.floods) { const d = Math.hypot(q[0] - st.x, q[1] - st.z); if (d < m) { m = d; f = q; } } flood.intensity = 2.6 * sm(290, 200, m); if (f) { const k = Math.min(1, 26 / Math.max(m, 1)); flood.position.set(lp(st.x, f[0], k), World.grid(f[0], f[1]) + 20, lp(st.z, f[1], k)); } }
function objects(dt) {
  trains(dt); hoops(); life.step(dt, st, world.gates, world.signals); missions(dt);
  let mv = false;
  for (const c of cones) { if (!c.hit && Math.hypot(c.x - st.x, c.z - st.z) < 1.7 && Math.abs(c.y - st.y) < 1.5 && st.spd > 2) { c.hit = 12; c.ox = c.x; c.oz = c.z; c.vx = st.vx * 1.1 + (c.x - st.x) * 2; c.vz = st.vz * 1.1 + (c.z - st.z) * 2; c.vy = 3 + st.spd * .12; chain += 25; }
    if (c.hit) { mv = true; c.hit -= dt; c.vy -= 20 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; const g = World.base(c.x, c.z) + .1; if (c.y < g) { c.y = g; c.vy *= -.35; c.vx *= .7; c.vz *= .7; } c.r += Math.hypot(c.vx, c.vz) * dt * .7; if (c.hit <= 0) { Object.assign(c, { x: c.ox, z: c.oz, r: 0, hit: 0 }); c.y = World.base(c.x, c.z) + .1; } } }
  if (mv) setCones();
  // slipping past other cars at speed pays a little
  if (st.spd > 19 && !st.air) for (const t of life.cars) { const dx = t.x - st.x, dz = t.z - st.z; if (dx > 5 || dx < -5 || dz > 5 || dz < -5) continue; const d = Math.hypot(dx, dz); if (d < 3.7 && d > 2.32 && !(t.near > clock)) { t.near = clock + 4; if (!t.stop) { addScore(60); st.nos = cl(st.nos + .06); say('Near miss! +60', 1); } } }
  marks.forEach((m, i) => { if (!m.visible) return; m.rotation.y += dt * 2; if (Math.hypot(m.position.x - st.x, m.position.z - st.z) < 3.6 && Math.abs(m.position.y - st.y) < 5) { m.visible = false; save.got.push(i); addScore(500); save.coins += 250; st.nos = 1; chime(4); say(save.got.length === SPOTS.length ? 'Every "?" found! +₹5,000' : `"?" found! ${save.got.length}/${SPOTS.length} +₹250`); if (save.got.length === SPOTS.length) save.coins += 5000; store(); } });
  rings.forEach((g, i) => { g.children[0].rotation.z += dt; g.visible = !job && Math.hypot(g.position.x - st.x, g.position.z - st.z) < 700; });
  gateM.forEach((g, i) => { const q = job?.gates?.[job.i + i]; g.visible = !!q; if (q) { g.position.set(q.x, World.base(q.x, q.z), q.z); g.rotation.y = q.a; g.children[3].material.opacity = i ? .05 : .13; } });
}
// ---- tyre marks, smoke and sparks
// marks: a strip behind each rear wheel, darker the harder the tyre slips, with the tread's grain and soft edges
const SK = 1500, skG = new THREE.BufferGeometry(), skP = new Float32Array(SK * 18), skA = new Float32Array(SK * 18); skG.setAttribute('position', new THREE.BufferAttribute(skP, 3).setUsage(THREE.DynamicDrawUsage)); skG.setAttribute('m', new THREE.BufferAttribute(skA, 3).setUsage(THREE.DynamicDrawUsage));
const sk = new THREE.Mesh(skG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute vec3 m;varying vec3 q;varying float d;void main(){q=m;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 q;varying float d;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}void main(){float e=1.-pow(abs(q.x),4.),t=.72+.28*step(.35,abs(fract(q.x*2.5)-.5)*2.),g=.75+.25*h(floor(vec2(q.x*9.,q.y*14.)));float a=q.z*e*mix(t*g,.8,clamp(d/25.,0.,1.));gl_FragColor=vec4(vec3(.012),a*.62);}' })); sk.frustumCulled = false; sk.renderOrder = 1; scene.add(sk); let ski = 0; const last = [null, null, null, null];
const wheelAt = i => { if (i > 1) return wheelPos(i - 2); const s = i ? 1 : -1, sa = Math.sin(st.a), ca = Math.cos(st.a); return [st.x - sa * 1.32 + ca * .82 * s, st.z - ca * 1.32 - sa * .82 * s]; };
function skid(on, front) { for (let i = 0; i < 4; i++) { if (i > 1 && !front) { last[i] = null; continue; } const [x, z] = wheelAt(i), l = last[i]; if (!on) { last[i] = null; continue; } if (!l) { last[i] = { x, z, v: 0, s: 0 }; continue; } const dx = x - l.x, dz = z - l.z, n = Math.hypot(dx, dz); if (n < .4) continue; if (n > 6) { last[i] = null; continue; } const ox = -dz / n * .115, oz = dx / n * .115, y = World.base(x, z) + (World.blockAt(x, z) ? .03 : .165), a = [x + ox, y, z + oz], b = [x - ox, y, z - oz], s = l.s + n, pa = l.a || [l.x + ox, y, l.z + oz], pb = l.b || [l.x - ox, y, l.z - oz]; skP.set([...pa, ...pb, ...a, ...pb, ...b, ...a], ski * 18); skA.set([1, l.s, l.v, -1, l.s, l.v, 1, s, on, -1, l.s, l.v, -1, s, on, 1, s, on], ski * 18); ski = (ski + 1) % SK; skG.attributes.position.needsUpdate = skG.attributes.m.needsUpdate = true; last[i] = { x, z, v: on, s: s % 900, a, b }; } }
const wheelPos = i => { const [x, z] = AX[i], sa = Math.sin(st.a), c = Math.cos(st.a); return [st.x + sa * z + c * x, st.z + c * z - sa * x]; }, rn = (a = 1) => (Math.random() * 2 - 1) * a, emit = Gfx.emit;
// every tyre throws up what it is standing on: smoke on dry road, spray on wet road, water in the lake, sand, soil or grass off it
const DIRT = { sand: [[.74, .54, .34], [.5, .34, .2], .3], soil: [[.46, .36, .25], [.17, .11, .06], .2], grass: [[.5, .44, .32], [.16, .22, .07], .13] };
const under = (x, z) => World.lakeR(x, z) < 180 && World.grid(x, z) < -.06 ? 'water' : World.onRoad(x, z) ? Gfx.U.uWet.value > .5 || Gfx.puddle(x, z) > .4 ? 'spray' : 'smoke' : World.dune(x, z) < 400 || World.grid(x, z) < 4 ? 'sand' : Math.sin(x * .05) * Math.cos(z * .06) > .1 ? 'soil' : 'grass';
function puff(n = 1, only) { const sa = Math.sin(st.a), ca = Math.cos(st.a), pow = cl(st.spd / 22); for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) {
  const front = i < 2, [x, z] = wheelPos(i), y = st.y + .16, kind = only || under(x, z); if (kind === 'smoke' && (only ? front : !st.drifting && !st.hand && !(st.burn && !front) && !(st.brk && st.spd > 16)) && !(only && !front)) continue; const V = { vx: st.vx * .28 + rn(1.3), vz: st.vz * .28 + rn(1.3) }, D = DIRT[kind];
  if (kind === 'smoke') { if (front && !(st.drifting && st.brk) && Math.random() < .6) continue; emit(x, y, z, { ...V, vy: .7 + Math.random() * .9, t: 1.9 + Math.random() * 1.6, s: .4, g: front ? 2 : 4.2, c: Cars.SMOKE[mod(save.car).smoke][1], a: front ? .2 : .36, f: -.2 }); }
  else if (D) { if (Math.random() < .25 + pow) { const n = Math.max(st.spd, 1), bx = -st.vx / n, bz = -st.vz / n; emit(x + bx * .7, y, z + bz * .7, { vx: bx * 2.4 + rn(.8), vz: bz * 2.4 + rn(.8), vy: .5 + Math.random() * .6, t: .9 + Math.random() * .8, s: .32, g: 2.3, c: D[0], a: D[2] * (.25 + pow * .75), f: .3 }); } /* dust is thrown back along the path, so the car stays clear of it */ for (let q = 0; q < 2; q++) if (Math.random() < .35 + pow * .5) emit(x, y, z, { vx: st.vx * .4 - sa * 3 * pow + rn(2.6), vz: st.vz * .4 - ca * 3 * pow + rn(2.6), vy: 2 + Math.random() * 3.6, t: .8, s: .06 + Math.random() * .08, g: 0, c: D[1], a: 1, f: 10 }); if (kind === 'grass' && Math.random() < .3 * pow) emit(x, y, z, { vx: st.vx * .3 + rn(3), vz: st.vz * .3 + rn(3), vy: 2 + Math.random() * 2, t: 1.8, s: .1, g: 0, c: Math.random() < .5 ? [.62, .42, .1] : [.3, .42, .12], a: 1, f: 3 }); }
  else { if (kind === 'spray' && Gfx.puddle(x, z) > .4) { if (!only) splash(x, st.y, z, st.vx, st.vz, i % 2 ? 1 : -1, sa, ca, st.spd, 1); if (Gfx.U.uWet.value < .5) continue; } const pud = 0; if (kind === 'spray' && !front && (st.drifting || st.hand)) emit(x, y, z, { ...V, vy: .7 + Math.random() * .8, t: 1.6 + Math.random() * 1.2, s: .4, g: 3.2, c: Cars.SMOKE[mod(save.car).smoke][1], a: .13, f: -.2 }); const deep = kind === 'water', o = i % 2 ? 1 : -1, out = deep ? 1.2 + 3.4 * pow : (.6 + 2.6 * pow) * (1 + pud); if (deep && st.spd < 2) continue; emit(x, deep ? .1 : y, z, { vx: st.vx * .4 + ca * o * out + rn(1), vz: st.vz * .4 - sa * o * out + rn(1), vy: (deep ? 1.6 + 2.6 * pow : 1 + 1.7 * pow + 1.6 * pud * pow) + Math.random() * 1.2, t: .7 + Math.random() * .5, s: .3, g: deep ? 1.9 : 2.2 + pow + pud, c: [.78, .82, .86], a: deep ? .3 : .16 + .12 * pow + .1 * pud, f: deep ? 6 : 4 });
    if (!deep && !front && !st.drifting && !st.hand && st.spd > 11 && Math.random() < .55) emit(x, y + .1, z, { vx: st.vx * .55 + rn(1.2), vz: st.vz * .55 + rn(1.2), vy: .9 + 1.7 * pow * Math.random(), t: 1.1 + Math.random() * .9, s: .55, g: 4.4 + 2 * pow, c: [.74, .79, .84], a: .1 + .09 * pow, f: .5 }); // the cloud of fine water that hangs behind a fast car
    for (let q = 0; q < (deep ? 4 : 2 + pud * 3 + (pow > .7 ? 1 : 0)); q++) emit(x, deep ? .1 : y, z, { vx: st.vx * .5 + ca * o * out * (.6 + Math.random()) + rn(1.6), vz: st.vz * .5 - sa * o * out * (.6 + Math.random()) + rn(1.6), vy: 2 + Math.random() * (deep ? 2 + 4.5 * pow : 2 + 3 * pow + 2.5 * pud * pow), t: .75, s: .035 + Math.random() * .035, g: 0, c: [.5, .56, .62], a: .4, f: 11 }); } } }
// a tyre through a puddle: a sheet of water out to the side, drops above it, rings left behind
function splash(x, y, z, vx, vz, o, sa, ca, v, k) { const p = cl(v / 24); if (v < 1.5) return; const m = Q.tier > 1 ? 1 : .5;
  if (Math.random() < .6) { const q = 0, f = (1.6 + 5.2 * p) * (.6 + Math.random() * .6); emit(x + ca * o * .2, y + .08, z - sa * o * .2, { vx: vx * .42 + ca * o * f + rn(.6), vz: vz * .42 - sa * o * f + rn(.6), vy: 1.1 + 3.6 * p * (.6 + Math.random() * .6), t: .55 + Math.random() * .35, s: .14 + .1 * p, g: 1 + 1.2 * p, c: [.72, .78, .84], a: .13 + .1 * p, f: 9 }); }
  for (let q = 0; q < 15 * m; q++) { const e = Math.random(), f = (1.2 + 5.6 * p) * (.35 + .75 * e), b = Math.random(); Gfx.hitAt(3, x + ca * o * .15 - vx * .026 * b, y + .05, z - sa * o * .15 - vz * .026 * b, .5 + .4 * p, .016 + Math.random() * Math.random() * .055, vx * .55 + ca * o * f + rn(.5), 1.1 + (1.4 + 4 * p) * (.35 + .65 * e) * (.6 + .4 * Math.random()), vz * .55 - sa * o * f + rn(.5)); }
  if (Math.random() < .5) Gfx.hitAt(0, x + rn(.3), y + World.skin(x, z) + .02, z + rn(.3), .7, .5 + .8 * p);
  if (k && !(st.pud > clock)) { const fresh = !(st.pud > clock - .25); if (fresh) { wash(.5 + p * .9); if (v > 9) { burst(.5 * p, 'lowpass', 300, .16); if (v > 13) Gfx.U.uLens.value = Math.max(Gfx.U.uLens.value, .75 * p); } } } if (k) st.pud = clock + .05; }
// rain landing in front of the camera
let dropN = 0; const fwd = new V3(); function rainfall(dt) { const w = now.rain || 0, L = Gfx.U.uLens; L.value = L.value > .02 ? L.value * Math.exp(-dt * .9) : 0; Gfx.dryHits(); if (w < .05 || gar.on) return; dropN = Math.min(120, dropN + w * dt * [0, 450, 1000, 1500][Q.tier]); cam.getWorldDirection(fwd); const a0 = Math.atan2(fwd.x, fwd.z), sa = Math.sin(st.a), ca = Math.cos(st.a);
  for (; dropN >= 1; dropN--) { const r = 2.2 + 20 * Math.random(), a = a0 + rn(.8), x = cam.position.x + Math.sin(a) * r, z = cam.position.z + Math.cos(a) * r, dx = x - st.x, dz = z - st.z; if (Math.abs(dx * ca - dz * sa) < 1 && Math.abs(dx * sa + dz * ca) < 2.35) continue;
    const g = World.ground(x, z), sea = g < -.05, road = !sea && World.onRoad(x, z), deep = sea || (road && Gfx.puddle(x, z) > .3), y = sea ? .03 : g + Math.max(0, World.skin(x, z)) + .015; if (sea || road) Gfx.hitAt(0, x, y, z, .55, .12 + Math.random() * .2); if (Math.random() < .5) Gfx.hitAt(1, x, y, z, .28, .09 + Math.random() * .08); if (Math.random() < (deep ? .4 : road ? .09 : 0)) Gfx.hitAt(2, x + rn(.2), y, z + rn(.2), .7 + Math.random() * 1.1, .04 + Math.random() * .06); } }
function spark(n) { for (let i = 0; i < n * 2; i++) emit(st.x + Math.sin(st.a) * 1.9, st.y + .6, st.z + Math.cos(st.a) * 1.9, { vx: rn(8), vy: Math.random() * 6, vz: rn(8), t: .35 + Math.random() * .4, s: .07, g: 0, c: [1, .55, .16], a: 1, f: 14, hot: 1 }); }
// leaves come down wherever trees stand: many in the woods, pink in the village, none in the desert
let leafT = 0, leafN = 0; function leafFall(dt) { if ((leafT -= dt) < 0) { leafT = .5; const x = st.x, z = st.z, town = World.inTown(x, z, 60); leafN = gar.on || World.dune(x, z) < 380 ? 0 : (town ? 150 : World.inCity(x, z, 20) ? 40 : World.lakeR(x, z) < 300 ? 190 : World.grid(x, z) > 95 ? 30 : 230) * [0, .4, .75, 1][Q.tier]; Gfx.leaves.material.uniforms.tone.value = town ? 1 : World.lakeR(x, z) < 320 ? .5 : 0; } const g = Gfx.leaves.geometry; g.instanceCount += Math.sign(leafN - g.instanceCount) * Math.min(6, Math.abs(leafN - g.instanceCount)); g.instanceCount = Math.max(0, Math.round(g.instanceCount)); Gfx.leaves.visible = g.instanceCount > 0; const mu = Gfx.motes.material.uniforms, gd = World.ground(st.x, st.z) - mu.gy.value; mu.gy.value += gd * (Math.abs(gd) > 6 ? 1 : Math.min(1, dt * 2)); mu.amt.value = Math.min(1, leafN / 90); Gfx.motes.visible = leafN > 0 && Q.tier > 1; }
let emitT = 0, wakeT = 0, wi = 0, wasIn = false;
// light thrown back up takes the colour of what the car stands on
const GC = { water: '#3d5a58', smoke: '#5a5b5e', spray: '#3f444b', sand: '#9a7448', soil: '#6d5337', grass: '#58602f' }; // where the grass is pressed down: under the car now, and along the way it came
const trod = []; function tread(dt) { const T = Gfx.U.uTrail.value, sa = Math.sin(st.a), ca = Math.cos(st.a), on = st.air || gar.on ? 0 : 1; T[0].set(st.x + sa * 1.3, st.z + ca * 1.3, on); T[1].set(st.x - sa * 1.3, st.z - ca * 1.3, on); for (const t of trod) t[2] *= Math.exp(-dt * .8); const l = trod[0]; if (on && (!l || Math.hypot(l[0] - st.x, l[1] - st.z) > 2.1)) { trod.unshift([st.x - sa, st.z - ca, .95]); trod.length = Math.min(trod.length, 6); } for (let i = 0; i < 6; i++) trod[i] ? T[i + 2].set(...trod[i]) : T[i + 2].z = 0; }
function bounceLight(dt) { hemi.groundColor.lerp(tc.set(GC[under(st.x, st.z)]).multiplyScalar(.6), 1 - Math.exp(-dt * 3)); }
// beams for the cars around you after dark
// the dark patch under every car near you, the same as under yours
let tbl = null; function patches() { if (!tbl) { const m = blob.material.clone(); m.opacity = .8; tbl = new THREE.InstancedMesh(blob.geometry, m, 48); tbl.frustumCulled = false; tbl.renderOrder = -1; scene.add(tbl); hideRefl.push(tbl); } let n = 0; if (!gar.on) for (const L of [rivals, life.cars]) for (const t of L) { if (n > 47) break; const dx = t.x - st.x, dz = t.z - st.z; if (dx * dx + dz * dz > 6400) continue; tbl.setMatrixAt(n++, M4.compose(TV.set(t.x, t.y + .03, t.z), QT.setFromEuler(EU.set(t.pitch || 0, t.a, 0, 'YXZ')), TS.set(t.kind === 'auto' ? .75 : t.len > 6 ? 1.3 : 1, 1, t.len / 4.6))); } tbl.count = n; tbl.visible = n > 0; tbl.instanceMatrix.needsUpdate = true; } const TS = new V3();
const HB = 40; let hbm = null; function headlamps() { if (!hbm) { const g = new THREE.ConeGeometry(1.7, 12, 14, 1, true).translate(0, -6, 0).rotateX(-PI / 2 + .04), m = Gfx.beamMat('#ffe9c4', .4); hbm = new THREE.InstancedMesh(g, m, HB); hbm.frustumCulled = false; scene.add(hbm); } let n = 0; const v = Math.max(sm(.35, .8, now.night), .25 * (now.rain || 0)); hbm.material.uniforms.k.value = .4 * v; if (v > .05 && Q.tier > 1) for (const t of life.cars) { if (n > HB - 2) break; const d = Math.hypot(t.x - st.x, t.z - st.z); if (d > 75 || t.kind === 'auto') continue; const s = Math.sin(t.a), c = Math.cos(t.a), f = t.len / 2 - .1; for (const o of [-.55, .55]) hbm.setMatrixAt(n++, M4.compose(TV.set(t.x + s * f + c * o, t.y + .7, t.z + c * f - s * o), QT.setFromEuler(EU.set(0, t.a, 0)), ONE)); } hbm.count = n; hbm.visible = n > 0; hbm.instanceMatrix.needsUpdate = true; }
// exhaust: grey breath from the pipes on the gas; when you press the gas or the brake, left-over fuel burns in the pipe with a crackle
const pipe = { up: 0, sp: 0, rest: 0, gas: 0, brk: 0, n: 0, t: 0, v: 0, npc: 0 };
const tipAt = i => TV.copy(look.tips[i]).setY(look.tips[i].y + look.lift + sus.y).applyEuler(EU.set(st.pitch, st.a, st.roll, 'YXZ')).add(TW.set(st.x, st.y + ride, st.z)), TW = new V3();
function breathe(dt) {
  const sa = Math.sin(st.a), ca = Math.cos(st.a), J = look.jet.material.uniforms, F = J.fire.value, wetPipe = st.wade || gar.on;
  // crackles belong to two moments only: pulling away from a standstill, and the end of a braking that brings a fast car to a stop. While the car is moving, drifting or turning it never crackles, whatever you press
  pipe.up += ((st.spd - pipe.sp) / Math.max(dt, .001) - pipe.up) * (1 - Math.exp(-dt * 5)); pipe.sp = st.spd; /* how hard it pulls, for the engine note */ pipe.rest -= dt; const few = n => { if (pipe.rest < 0) { pipe.n = n + (Math.random() * 2 | 0); pipe.rest = 1.2; } };
  if (st.gas > .5 && pipe.gas <= .5 && st.spd < 2) few(3); pipe.top = st.brk ? Math.max(pipe.top || 0, st.spd) : 0; if (st.brk && pipe.top > 11 && st.spd < 2.5) { pipe.top = 0; few(3); }
  if (st.spd > 7 || st.drifting) pipe.n = 0;
  pipe.gas = st.gas; pipe.brk = st.brk; pipe.t -= dt; pipe.v -= dt; if (st.boost || wetPipe) pipe.n = 0;
  F.multiplyScalar(Math.exp(-dt * 11)); if (F.x < .04) F.x = 0; if (F.y < .04) F.y = 0;
  // one bang, one flame: the sound is made here and nowhere else, in the same moment the fire leaves the pipe
  if (pipe.n > 0 && pipe.t < 0) { pipe.n--; pipe.t = .07 + Math.random() * .13; const big = .7 + Math.random() * .3, side = Math.random(); crackle(.62 * big); if (side < .7) F.x = big; if (side > .3) F.y = big;
    for (const i of [0, 1]) if (i ? side > .3 : side < .7) { const p = tipAt(i); emit(p.x, p.y, p.z, { vx: st.vx * .9 - sa * 2, vz: st.vz * .9 - ca * 2, vy: .3, t: .8, s: .09, g: 1.1, c: [.24, .24, .25], a: .34, f: -.3 }); } }
  // the blue booster flame: only while nitro is pressed and burning
  const want = wetPipe ? 0 : st.boost ? 1 : 0; J.boost.value += (want - J.boost.value) * (1 - Math.exp(-dt * (want > J.boost.value ? 14 : 9))); look.jet.visible = F.x + F.y > 0 || J.boost.value > .03;
  if (pipe.v < 0 && !wetPipe) { const slow = 1 - cl(st.spd / 30), on = st.gas ? 1 : 0; pipe.v = on ? .035 : .11; if (on || st.spd < 6) for (const i of [0, 1]) { const p = tipAt(i); emit(p.x, p.y, p.z, { vx: st.vx * .86 - sa * (1 + 1.5 * on) + rn(.15), vz: st.vz * .86 - ca * (1 + 1.5 * on) + rn(.15), vy: .1 + Math.random() * .2, t: .6 + slow * .8, s: .07, g: .9 + slow * .8, c: [.62, .63, .66], a: on ? .16 + .24 * slow : .14, f: -.35 }); } }
  // the cars around you breathe as well; lorries and autos leave darker smoke
  if ((pipe.npc -= dt) < 0) { pipe.npc = .07; let m = 0; const L = life.cars, k0 = Math.random() * L.length | 0; for (let i = 0; i < L.length && m < 2; i++) { const t = L[(k0 + i) % L.length], dx = t.x - st.x, dz = t.z - st.z; if (dx * dx + dz * dz > 1300) continue; m++; const s = Math.sin(t.a), c = Math.cos(t.a), l = t.len / 2; const tv = t.cv || 0; if (tv > 3) for (const o of [-1, 1]) { const x = t.x + c * o * .8 - s * l * .6, z = t.z - s * o * .8 - c * l * .6; if (Gfx.puddle(x, z) > .4) splash(x, t.y, z, s * tv, c * tv, o, s, c, tv * 1.4, 0); } if (tv > 7 && Gfx.U.uWet.value > .5) for (const o of [-.7, .7]) emit(t.x - s * l * .8 + c * o, t.y + .3, t.z - c * l * .8 - s * o, { vx: s * tv * .55 + rn(1), vz: c * tv * .55 + rn(1), vy: .8 + Math.random() * .8, t: 1.3, s: .5, g: 4.5, c: [.74, .79, .84], a: .15, f: .5 }); const dark = t.kind === 'truck' || t.kind === 'bus' || t.kind === 'auto'; emit(t.x - s * l + c * .5, t.y + .32, t.z - c * l - s * .5, { vx: s * 2 + rn(.3), vz: c * 2 + rn(.3), vy: .3, t: 1.1, s: .12, g: 1, c: dark ? [.22, .22, .23] : [.62, .63, .66], a: dark ? .26 : .14, f: -.35 }); } }
}
function effects(dt) {
  breathe(dt); rainfall(dt);
  const sl = st.drifting && Math.abs(st.slip) > .14 && !st.air, wet = Gfx.U.uWet.value > .5, inPud = st.road && !wet && !st.air && st.spd > 2 && AX.some((_, i) => Gfx.puddle(...wheelPos(i)) > .4); skid(((sl || (st.hand && st.spd > 4) || (st.brk && st.spd > 16)) ? cl(.45 + Math.abs(st.slip) * .8) : !st.road && st.spd > 3 ? .5 : 0) * (st.air || (wet && st.road) ? 0 : 1), st.drifting && (st.brk || st.rev)); emitT -= dt; // off the road the tyres leave ruts all the time
  { const W = Gfx.U.uWake.value; for (const w of W) w.z += dt; st.wade = !st.air && World.lakeR(st.x, st.z) < 180 && World.grid(st.x, st.z) < -.06; if (st.wade && st.spd > 1.5 && (wakeT -= dt) < 0) { wakeT = .1; const [x, z] = wheelAt(wi % 2); W[wi % 12].set(x, z, 0, cl(st.spd / 12, .25, 1)); wi++; } if (st.wade !== wasIn) { wasIn = st.wade; if (wasIn && st.spd > 5) { thump(.35); puff(5); } } }
  if (emitT < 0) { emitT = .026; if (sl || st.burn || (st.hand && st.spd > 4)) puff(st.road && Q.tier > 1 ? 2 : 1); else if ((inPud || st.spd > 7 || st.wade) && !st.air && (!st.road || wet || inPud || st.wade)) puff(); }
}

// ---- camera
let shakeT = 0; const cp = new V3(), ct = new V3(); let ca0 = START.a, boom = 99, seatY = 9;
// how far the camera can go from the car in one direction before it meets a wall
function room(sx, sz, far) { let t = far; for (const o of World.solids(st.x, st.z)) { if (!o.w) continue; const w = o.w + .6, d = o.d + .6, cs = o.a ? o.cs : 1, sn = o.a ? o.sn : 0, X = st.x - o.x, Z = st.z - o.z, x = X * cs - Z * sn, z = X * sn + Z * cs, ux = sx * cs - sz * sn || 1e-6, uz = sx * sn + sz * cs || 1e-6; if (Math.abs(x) < w && Math.abs(z) < d) continue; const ax = (-w - x) / ux, bx = (w - x) / ux, az = (-d - z) / uz, bz = (d - z) / uz, a = Math.max(Math.min(ax, bx), Math.min(az, bz)), b = Math.min(Math.max(ax, bx), Math.max(az, bz)); if (a <= b && a > 0) t = Math.min(t, a); } return t; }
function snapCam() { ca0 = st.a; Object.assign(look2, { ty: 0, tt: 0, yaw: 0, tilt: 0, vx: 0, vy: 0, rest: 9 }); boom = 99; seatY = st.y; camera(1); }
function camera(dt) {
  lookStep(dt);
  const back = st.vx * Math.sin(st.a) + st.vz * Math.cos(st.a) < -2, mvd = Math.atan2(st.vx, st.vz), mv = st.spd > 5 && (!back || st.drifting) ? mvd : st.a; let d = mv - st.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const dm = Math.abs(d), want = st.drifting && st.spd > 5 ? (d => mvd - .14 * cl(d, -1, 1) * (1 - sm(1.2, 2.4, dm)))(d) : st.a + cl(d, -1, 1) * .62; let e = (st.drifting ? st.spd <= 5 : clock - (st.a0 ?? -99) < 3.5 && !st.gas && st.spd < 5) ? 0 : want - ca0; e = Math.atan2(Math.sin(e), Math.cos(e)); ca0 += e * (1 - Math.exp(-dt * (st.drifting ? lp(3.6, .3, st.don || 0) : 5)));
  const tall = cam.aspect < .8 ? 1.35 : 1, D = [6.3, 10.5, -.1][camMode] * (camMode < 2 ? tall : 1) + (camMode < 2 ? st.spd * .035 : 0), Hh = [1.95, 4.2, 1.32][camMode], a = (camMode === 2 ? st.a : ca0) + look2.yaw;
  // the camera rides on a ball around the car. Going below road level turns smoothly into looking up at the sky
  let dist = D, high = Hh, up = -look2.tilt, ahead = 6; if (camMode < 2) { const e0 = Math.atan2(Hh - .95, D), R = Math.hypot(Hh - .95, D), soft = e => .1 * Math.log(1 + Math.exp((.08 - e) / .1)), el = e0 + look2.tilt; up = soft(el) - soft(e0); const ce = el + up;
    const flat = R * Math.cos(ce), free = Math.max(2.6, room(-Math.sin(a) || 1e-6, -Math.cos(a) || 1e-6, flat)) / flat; boom = Math.min(1, boom); boom += (free - boom) * (1 - Math.exp(-dt * (free < boom ? 14 : 2.5))); // in quickly at a wall, out again slowly
    dist = flat * boom; high = .95 + R * Math.sin(ce) * lp(1, boom, .5) + 2.1 * sm(.75, .4, boom) * sm(.5, 0, look2.tilt); ahead = 6 * (1 - sm(0, .85, look2.tilt)) + .01; }
  seatY += (st.y - seatY) * (camMode === 2 || dt >= 1 ? 1 : 1 - Math.exp(-dt * 14)); cam.position.set(st.x - Math.sin(a) * dist, seatY + high, st.z - Math.cos(a) * dist); cam.position.y = Math.max(cam.position.y, World.ground(cam.position.x, cam.position.z) + .7);
  if (sus.jolt > .02 && !calm) { cam.position.y += Math.sin(clock * 90) * .035 * sus.jolt; }
  ct.set(st.x + Math.sin(a) * ahead, st.y + (camMode === 2 ? 1.25 : .95) + Math.tan(up) * (dist + ahead), st.z + Math.cos(a) * ahead); if (shakeT > 0) { shakeT -= dt; cam.position.x += (Math.random() - .5) * shakeT; cam.position.y += (Math.random() - .5) * shakeT; } cam.lookAt(ct);
  const fov = (cam.aspect < .8 ? 72 : 60) + cl(st.spd / 60) * 12 + (st.boost ? 6 : 0); cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 4)); cam.updateProjectionMatrix();
}

// ---- map
const mapC = document.createElement('canvas'), mv = $('map').firstChild, mx = mv.getContext('2d'); const MS = 1600, mk = MS / World.SIZE, w2 = v => (v + World.HALF) * mk;
function drawMap() {
  mapC.width = mapC.height = MS; const c = mapC.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#1d5468'; c.fillRect(0, 0, MS, MS); 
  { const n = World.SIZE / World.CELL, d = c.createImageData(n, n), hex = {}; const put = (q, h) => { const v = hex[h] = hex[h] || [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); d.data.set([...v, 255], q); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = World.H[World.vi(i, j)], x = i * World.CELL - World.HALF, z = j * World.CELL - World.HALF; put((j * n + i) * 4, h < 0 ? '#1b3f52' : World.inCity(x, z, 14) ? '#4b5158' : h < 3 ? '#b8a57e' : World.dune(x, z) < 360 ? '#b98654' : h > 75 ? '#75685a' : h > 28 ? '#43573a' : '#5f6d42'); }
    const t = document.createElement('canvas'); t.width = t.height = n; t.getContext('2d').putImageData(d, 0, 0); c.drawImage(t, 0, 0, MS, MS); }
  c.lineCap = c.lineJoin = 'round'; for (const [col, e] of [['#14181d', 9], ['#e8e6de', 3]]) { c.strokeStyle = c.fillStyle = col; for (const p of World.LOTS) c.fillRect(w2(p.x - p.w) - e / 4, w2(p.z - p.d) - e / 4, 2 * p.w * mk + e / 2, 2 * p.d * mk + e / 2); if (!e || e < 5) { c.lineWidth = 2; c.setLineDash([6, 4]); c.strokeStyle = '#14181d'; c.beginPath(); for (const p of World.rail.pts) c.lineTo(w2(p.x), w2(p.z)); c.stroke(); c.setLineDash([]); c.strokeStyle = col; } for (const r of World.roads) { c.lineWidth = r.w * 2 * mk * .8 + e * .55; c.beginPath(); for (const p of r.pts) c.lineTo(w2(p.x), w2(p.z)); c.stroke(); } }
}
let mapBig = false; function bigMap() { mapBig = !mapBig; $('tip').hidden = !mapBig; document.body.classList.toggle('mapon', mapBig); $('map').classList.toggle('big', mapBig); mv.width = mv.height = mapBig ? 1000 : 400; miniMap(); }
// on the big map a tap on a mission draws the way there; a tap anywhere else closes the map
$('map').onclick = e => { if (mapBig && e.detail && !job) { const b = mv.getBoundingClientRect(), k = World.SIZE * .97 / b.width, x = (e.clientX - b.left - b.width / 2) * k, z = (e.clientY - b.top - b.height / 2) * k, j = JOBS.map(q => [Math.hypot(q.x - x, q.z - z), q]).sort((a, c) => a[0] - c[0])[0]; if (j[0] < 26 * k) setGps(j[1]); } bigMap(); $('map').blur(); };
function miniMap() {
  const n = mv.width, span = mapBig ? World.SIZE * .97 : 480, k = n / span, X = v => (v - (mapBig ? 0 : st.x)) * k + n / 2, Z = v => (v - (mapBig ? 0 : st.z)) * k + n / 2; mx.fillStyle = '#1d5468'; mx.fillRect(0, 0, n, n); const sw = span * mk; mx.drawImage(mapC, mapBig ? (MS - sw) / 2 : w2(st.x) - sw / 2, mapBig ? (MS - sw) / 2 : w2(st.z) - sw / 2, sw, sw, 0, 0, n, n); const nv = navPts(); if (nv) { mx.strokeStyle = '#37c8ff'; mx.lineWidth = mapBig ? 7 : 10; mx.lineJoin = 'round'; mx.beginPath(); for (const g of [st, ...nv]) mx.lineTo(X(g.x), Z(g.z)); mx.stroke(); }
  const dot = (x, z, r, c) => { mx.beginPath(); mx.arc(x, z, r, 0, 7); mx.fillStyle = c; mx.lineWidth = 5; mx.strokeStyle = '#14181d'; mx.stroke(); mx.fill(); }, R = n / 2 - 22;
  mx.font = '40px Rj'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; const txt = (s, x, z, c, z0) => { mx.font = z0 + 'px Rj'; mx.lineWidth = 9; mx.strokeStyle = '#14181d'; mx.lineJoin = 'round'; mx.strokeText(s, x, z); mx.fillStyle = c; mx.fillText(s, x, z); };
  marks.forEach((m, i) => { if (!m.visible) return; const x = X(m.position.x), z = Z(m.position.z); if (x > 0 && z > 0 && x < n && z < n) txt('?', x, z, '#ffcf33', mapBig ? 34 : 42); });
  if (life && !mapBig) for (const t of life.cars) { const x = X(t.x), z = Z(t.z); if (x > 0 && z > 0 && x < n && z < n) { mx.fillStyle = '#cfd6da'; mx.fillRect(x - 5, z - 5, 10, 10); } }
  for (const t of rivals) dot(X(t.x), Z(t.z), 11, '#ff9b2e');
  const taken = mapBig ? JOBS.map(j => [X(j.x), Z(j.z), 12]) : []; JOBS.forEach(j => { let x = X(j.x) - n / 2, z = Z(j.z) - n / 2; const d = Math.hypot(x, z); if (!mapBig && (d > R * 1.9 || job)) return; if (!mapBig) { const k = Math.max(1, Math.abs(x) / R, Math.abs(z) / (n * .375 - 22)); x /= k; z /= k; } dot(x + n / 2, z + n / 2, mapBig ? 13 : 13, KIND[j.kind][1]);
    if (mapBig) { mx.font = '30px Rj'; const w = mx.measureText(j.n).width / 2 + 8, px = cl(x + n / 2, w + 14, n - w - 14); let y = z + n / 2 - 34, k = 0; const T = [-34, 36, -66, 68, -98, 100]; while (k < 6 && taken.some(q => Math.abs(q[0] - px) < q[2] + w && Math.abs(q[1] - (z + n / 2 + T[k])) < 30)) k++; y = z + n / 2 + T[Math.min(k, 5)]; taken.push([px, y, w]); txt(j.n, px, y, save.stars[j.id] ? '#ffcf33' : '#fff', 30); } });
  mx.save(); mx.translate(X(st.x), Z(st.z)); mx.rotate(Math.atan2(Math.cos(st.a), Math.sin(st.a))); mx.beginPath(); mx.moveTo(24, 0); mx.lineTo(-16, -16); mx.lineTo(-8, 0); mx.lineTo(-16, 16); mx.closePath(); mx.lineWidth = 9; mx.strokeStyle = '#14181d'; mx.stroke(); mx.fillStyle = '#ffcf33'; mx.fill(); mx.restore();
}

// ---- sound: engine, tyres, hits
let ac, out, eng, muted = false;
function audio() {
  if (ac) return ac.resume?.();
  try {
    ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
    ac.decodeAudioData(Uint8Array.from(atob(Pops.mp3), c => c.charCodeAt(0)).buffer, b => { popB = b; }, () => {});
    const g = ac.createGain(), f = ac.createBiquadFilter(), a = ac.createOscillator(), b = ac.createOscillator(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g).connect(out); a.start(); b.start();
    const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ac.createBufferSource(); n.buffer = nb; n.loop = true; const tf = ac.createBiquadFilter(), tg = ac.createGain(); tf.type = 'bandpass'; tf.frequency.value = 950; tf.Q.value = 5; tg.gain.value = 0; n.connect(tf).connect(tg).connect(out); n.start(); { const r = ac.createBufferSource(), q = ac.createBiquadFilter(), h = ac.createGain(); r.buffer = nb; r.loop = true; r.playbackRate.value = .8; q.type = 'lowpass'; q.frequency.value = 2200; h.gain.value = 0; r.connect(q).connect(h).connect(out); r.start(); eng = { a, b, f, g, tf, tg, nb, wash: h, wf: q }; }
  } catch { ac = null; }
}
function sound() { if (!ac || !eng) return; const t = ac.currentTime, v = st.spd, gear = Math.min(4, v / 13 | 0), r = cl((v - gear * 11) / 22) * .75 + (st.drifting ? .25 : 0) + st.gas * .12, hz = 46 + r * 95, s = (n, x) => n.setTargetAtTime(x, t, .05); s(eng.a.frequency, hz); s(eng.b.frequency, hz * .502); s(eng.f.frequency, 260 + r * 900 + st.gas * 350); s(eng.g.gain, playing ? .05 + (st.gas * .1 + .02) * cl(Math.max(pipe.up, st.spd < 3 ? 1 : 0) / 5) + (st.drifting ? .05 : 0) : 0); const q = st.drifting && !st.air ? cl((Math.abs(st.slip) - .1) * 1.6) * cl(v / 15) : 0; s(eng.tg.gain, playing ? (st.road ? .55 : .15) * q : 0); s(eng.wash.gain, playing ? .1 * (now.rain || 0) + (st.wade ? .22 * cl(v / 14) : 0) + .015 * cl(v / 60) : 0); s(eng.wf.frequency, st.wade ? 1500 : 2600); s(eng.tf.frequency, 820 + v * 9 + Math.random() * 60); }
function rumble(d) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + d; n.buffer = eng.nb; n.loop = true; n.playbackRate.value = .5; f.type = 'lowpass'; f.frequency.value = 130; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1.1 / (.6 + d), t + .12); g.gain.exponentialRampToValueAtTime(.001, t + 3.2); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + 3.3); }
function tone(f, t0, d, v = .3) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }
function chime(n) { if (ac) for (let i = 0; i < n; i++) tone([523, 659, 784, 1047][i], i * .09, .2); }
let hk = 0; function honk() { if (!ac || clock - hk < 1.2) return; hk = clock; for (const f of [392, 494]) tone(f, .1, .35, .12); }
function burst(v, type, f0, len, q = 1) { if (!ac || !eng) return; const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; n.buffer = eng.nb; f.type = type; f.frequency.value = f0; f.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f).connect(g).connect(out); n.start(t, Math.random() * .5); n.stop(t + len); }
// exhaust pops: a real recording (pops.js), never the same piece twice running, with a short crack and a thump under it so a phone speaker carries it
let popB = null, popK = -1; function pop(v, run) { if (!ac || !popB || muted) return; const L = Pops.cuts.map((c, i) => i).filter(i => Pops.cuts[i][2] === run && i !== popK), [at, len] = Pops.cuts[popK = L[Math.random() * L.length | 0]], n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = popB; n.playbackRate.value = .86 + Math.random() * .3; f.type = 'highshelf'; f.frequency.value = 1400; f.gain.value = 9; g.gain.value = v; n.connect(f).connect(g).connect(out); n.start(ac.currentTime, at, len); }
const crackle = v => { pop(v * 1.5, 0); burst(v * .55, 'bandpass', 1500 + Math.random() * 1400, .035, .7); burst(v * .9, 'lowpass', 170, .1); }, wash = v => { burst(v * .55, 'bandpass', 900, .5, .5); burst(v * .4, 'highpass', 2600, .32, .5); };
function thump(v) { if (!ac || !eng) return; const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; n.buffer = eng.nb; f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(v * 1.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + .3); }
$('mute').onclick = () => { muted = !muted; $('mute').setAttribute('aria-pressed', muted); $('wave').setAttribute('d', muted ? 'M16 9l6 6M22 9l-6 6' : 'M16 9q3 3 0 6M19 6q5 6 0 12'); if (out) out.gain.value = muted ? 0 : .5; $('mute').blur(); };
$('cam').onclick = () => { camMode = (camMode + 1) % 3; $('cam').blur(); };

// ---- menus
const pick = (box, list, cur, f) => { box.querySelectorAll('button').forEach(b => b.remove()); list.forEach((e, i) => { const b = document.createElement('button'); b.setAttribute('aria-pressed', i === cur); if (e.c) { b.className = 'sw'; b.style.background = e.c; b.setAttribute('aria-label', e.n); b.title = e.n; } else { b.className = 'txt'; b.textContent = e.n; } b.onclick = () => { [...box.querySelectorAll('button')].forEach(q => q.setAttribute('aria-pressed', q === b)); f(i); store(); }; box.append(b); }); };
const count = () => `${rs(save.coins)}   ★ ${Object.values(save.stars).reduce((a, b) => a + b, 0)}/${(JOBS.length + 1) * 3}   "?" ${save.got.length}/${SPOTS.length}`;
function pause() { playing = false; letGo(); if (mapBig) bigMap(); $('mt').textContent = 'Pause'; $('intro').textContent = `Score ${Math.round(score).toLocaleString('en-IN')}. Best ${save.best.toLocaleString('en-IN')}.`; $('purse').textContent = count(); $('go').textContent = 'Continue'; $('menu').hidden = false; document.body.className = 'menu'; $('go').focus({ preventScroll: true }); store(); }
// on a phone the game takes the whole screen, over the app's own bars; asked for on the first tap and again on Drive and Continue. If the phone refuses, the short layout in index.html still fits
function full() { const d = document, e = d.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (!touch || !f || d.fullscreenElement || d.webkitFullscreenElement) return; try { Promise.resolve(f.call(e, { navigationUI: 'hide' })).catch(() => {}); } catch {} }
addEventListener('click', full, { once: true });
function play() { full(); audio(); begun = playing = true; $('menu').hidden = true; document.body.className = modal ? 'ask' : ''; $('go').blur(); }
$('pause').onclick = () => { $('pause').blur(); if (begun) playing ? pause() : play(); }; $('go').onclick = play; $('quit').onclick = quitJob;

// ---- garage: the car stands on the yard. Pick another and this one drives out while the next drives in
const GP = { x: 0, z: 0, a: 0 }, GY = Garage.Y, STUDIO = { top: '#20242a', mid: '#3a4048', low: '#3a4048', gnd: '#15171a', fog: '#15171a', fd: 0, sun: '#f2f5ff', si: 1.5, hemi: .5, dir: [.12, 1, .1], sky: 1, env: 1, glow: 0, disc: 0, cloud: 0, thick: 1, atm: 0, cl: 0, ca: 0, haze: 0, shade: 0, stars: 0, night: 0, wet: .3, rain: 0, bank: 0, cirrus: 0, ex: .95, bloom: .2, rays: 0, warm: .5, vol: 0, mist: 0 }; let shop = null, hidden = [];
const gar = { on: false, was: null, d: 0, dir: 0, next: null, spin: 0, idx: 0, tab: 0, buyT: '' };
function openGarage() { if (job) return say('Finish the mission first'); audio(); gar.on = true; gar.was = { x: st.x, z: st.z, a: st.a, play: begun }; gar.idx = Cars.LIST.findIndex(c => c.id === save.car); gar.show = save.car; gar.d = 0; gar.dir = 0; gar.spin = 0; look2.yaw = 0; side = true; $('gx').textContent = begun ? 'Exit' : 'Drive'; $('gx').className = begun ? 'pl' : 'pl go'; if (!shop) shop = Garage.build(scene, G.envOf); hidden = scene.children.filter(o => o.visible && !o.isLight && ![look.g, shop.g, blob, G.dome, Gfx.points].includes(o) && o !== sun.target && o !== lamp.target); hidden.forEach(o => o.visible = false); shop.g.visible = true; mix(STUDIO, STUDIO, 0); light(true); scene.environment = shop.env; street.forEach((l, i) => { l.intensity = 1.1; l.position.set(i ? 7 : -7, GY + 3.2, i ? -3 : 3); }); $('menu').hidden = true; $('garage').hidden = false; document.body.className = 'menu gar'; place(GP.x, GP.z, GP.a); fit(); tabs(0); }
function closeGarage() { gar.on = false; side = false; hidden.forEach(o => o.visible = true); shop.g.visible = false; if (wx.k >= 1) mix(SKIES[wx.b], SKIES[wx.b], 0); else mix(SKIES[wx.a], SKIES[wx.b], wx.k * wx.k * (3 - 2 * wx.k)); light(true); if (gar.show !== save.car || gar.dir) { gar.dir = gar.d = 0; } wear(); $('garage').hidden = true; const w = gar.was; place(w.x, w.z, w.a); fit(); snapCam(); store(); if (w.play) pause(); else play(); }
addEventListener('pointerdown', () => { if (ac?.state === 'suspended') ac.resume(); }); $('gar').onclick = openGarage; $('gx').onclick = () => { full(); leave(); };
// from the garage to the road: the second loading screen shows your own car, and behind it the first pictures of the island are drawn, which are the slow ones
let busy = false; const cover = $('load'), uncover = () => { cover.classList.add('out'); setTimeout(() => cover.hidden = true, calm ? 0 : 460); };
const TIPS = ['Tap the handbrake, steer and stay on the gas. That is a drift.', 'Drive into a coloured ring to get a mission.', 'Hold the brake to stop, keep holding to reverse.', 'Find the "?" signs. Each one fills your nitro.', 'Swing left, then right: linked drifts score more.'];
function leave() {
  if (busy) return; if (begun) return closeGarage(); busy = true; letGo(); seen = slow = 0; photo = 1;
  const c = Cars.LIST.find(c => c.id === save.car); $('lh').textContent = c.n; $('lt').textContent = TIPS[Math.random() * TIPS.length | 0]; loading(0, 'Leaving the garage', .01); after = 0; t0 = performance.now(); audio();
}
// without the graphics card the processor draws every picture, and no quality setting can make that quick: say so once
const soft = () => { try { const g = G.gl.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { return false; } };
let photo = 0, after = -1, t0 = 0; const WARM = 14;
function warm() { // called once a frame after the picture is drawn
  if (photo) { photo = 0; try { cover.style.backgroundImage = `url(${G.gl.domElement.toDataURL('image/jpeg', .85)})`; } catch {} cover.hidden = false; cover.offsetWidth; cover.classList.remove('out'); return; }
  if (after < 0) return; after++; seen = slow = 0; if (after === 3) { closeGarage(); loading(.3, 'Opening the road'); } if (after > 3) loading(Math.min(1, .3 + .7 * Math.min((after - 3) / WARM, (performance.now() - t0) / 1600)), after > 10 ? 'Starting the engine' : 0);
  if (after - 3 >= WARM && performance.now() - t0 > 1600) { after = -1; busy = false; keys.clear(); setTimeout(uncover, 200); if (soft()) setTimeout(() => say('Your browser is not using the graphics card. Turn on hardware acceleration in its settings.', 9), 1800); }
}
const dress = () => { const own = save.car; save.car = gar.show; wear(); save.car = own; tune(); lights(); };
function show(i) { const n = Cars.LIST.length; gar.idx = (i + n) % n; const id = Cars.LIST[gar.idx].id; if (id === gar.show && !gar.dir) return; gar.next = id; if (gar.dir !== 1) { gar.dir = 1; gar.v = 0; rev(); } if (save.own.includes(id)) { save.car = id; tune(); store(); } panel(); }
$('gp').onclick = () => show(gar.idx - 1); $('gn').onclick = () => show(gar.idx + 1);
function rev() { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), t = ac.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t); o.frequency.exponentialRampToValueAtTime(190, t + .55); o.frequency.exponentialRampToValueAtTime(80, t + 1.2); f.type = 'lowpass'; f.frequency.value = 700; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .15); g.gain.exponentialRampToValueAtTime(.001, t + 1.25); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + 1.3); }
// d is how far the car has rolled from its place: out ahead of it, then in from behind
function garageStep(dt) {
  if (gar.dir === 1) { gar.v += 17 * dt; gar.d += gar.v * dt; if (gar.d > 21) { gar.show = gar.next; dress(); gar.dir = 2; gar.d = -19; } } else if (gar.dir === 2) { gar.v = Math.max(.35, -gar.d * 1.9); gar.d += gar.v * dt; if (gar.d > -.05) { gar.d = 0; gar.v = 0; gar.dir = 0; } }
  const a = GP.a; st.x = GP.x + Math.sin(a) * gar.d; st.z = GP.z + Math.cos(a) * gar.d; st.a = a; st.y = GY; st.vx = Math.sin(a) * (gar.dir ? gar.v : 0); st.vz = Math.cos(a) * (gar.dir ? gar.v : 0); st.spd = gar.dir ? gar.v : 0; st.road = true; st.brk = gar.dir === 2 && gar.d > -5 ? 1 : 0; sus.vp += gar.dir === 1 ? -dt * 1.6 : gar.dir === 2 ? dt * 1.1 : 0; springs(dt, { g: 0, b: 0 }); if (gar.dir === 1 && gar.d < 12) { if ((emitT -= dt) < 0) { emitT = .03; puff(1, 'smoke'); } skid(.8); } else skid(0);
  gar.spin += dt * .14; const w = .85 + gar.spin + look2.yaw, tall = cam.aspect < .8, D = tall ? 10.8 : 8.4; cam.position.set(GP.x + Math.sin(a + w) * D, GY + 1.45 + Math.max(0, look2.tilt) * 4, GP.z + Math.cos(a + w) * D); cam.lookAt(GP.x, GY + .62, GP.z); cam.fov = tall ? 52 : 46; cam.updateProjectionMatrix();
}
{ let id = null, px = 0, py = 0; cv.addEventListener('pointerdown', e => { if (gar.on) { id = e.pointerId; px = e.clientX; py = e.clientY; } }); addEventListener('pointermove', e => { if (gar.on && e.pointerId === id) { look2.yaw -= (e.clientX - px) * .008; look2.tilt = cl(look2.tilt + (e.clientY - py) * .004, 0, .8); px = e.clientX; py = e.clientY; } }); addEventListener('pointerup', () => id = null); addEventListener('pointercancel', () => id = null); }
const TUNE = [['Steering angle', 'How far the car can hang sideways', ['Small', 'Less', 'Normal', 'More', 'Max']], ['Rear tyre grip', 'Low slides longer, high bites sooner', ['Slick', 'Low', 'Normal', 'High', 'Max']], ['Handbrake', 'How hard it slows the car', ['Soft', 'Less', 'Normal', 'More', 'Hard']], ['Suspension', 'Soft leans, stiff stays flat', ['Soft', 'Comfort', 'Normal', 'Sport', 'Race']], ['Ride height', 'Body closer to the road or further up', ['Slammed', 'Low', 'Normal', 'High', 'Lifted']], ['Front camber', 'Tilts the front wheels, turns in quicker', ['0°', '2°', '4°', '6°', '9°']], ['Differential', 'How much power reaches the road in a drift', ['Open', 'Less', 'Normal', 'More', 'Locked']]];
const TABS = ['Car', 'Paint', 'Parts', 'Tune', 'Upgrade'], UPS = [['Engine', 'Quicker and higher top speed'], ['Tyre', 'More grip'], ['Brake', 'Stops sooner'], ['Nitro', 'Lasts longer']], upCost = (c, l) => Math.round((500 + c.price * .05) * (l + 1) * (l + 1) * .6 / 50) * 50;
function tabs(i) { gar.tab = i; $('gt').replaceChildren(...TABS.map((t, k) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', k === i); b.onclick = () => tabs(k); return b; })); panel(); }
function panel() {
  const c = Cars.LIST[gar.idx], own = save.own.includes(c.id), m = mod(c.id), B = $('gb'); $('gc').textContent = rs(save.coins); $('gname').textContent = c.n; $('gtype').textContent = `${c.t}, ${c.hp} hp, ${c.kg} kg`; B.replaceChildren(); B.scrollTop = 0;
  const row = (t, list, cur, f) => { const d = document.createElement('div'), s = document.createElement('span'); d.className = 'row'; s.textContent = t; d.append(s); pick(d, list, cur, f); B.append(d); }, set = k => i => { m[k] = i; if (gar.show === c.id) dress(); };
  const N = L => L.map(([n]) => ({ n })), S = L => L.map(([n, c]) => c ? { n, c: Array.isArray(c) ? `rgb(${c.map(v => v * 255 | 0)})` : c } : { n });
  if (gar.tab && !own) { const p = document.createElement('p'); p.textContent = 'Buy this car first, then modify it.'; B.append(p); }
  if (gar.tab === 0 || !own) {
    const nm = t => { const p = document.createElement('p'); p.textContent = t; p.style.margin = '0 0 6px'; B.append(p); }; if (own) { const d = document.createElement('div'); d.className = 'row'; nm(Cars.PAINT[m.paint][0]); pick(d, S(Cars.PAINT), m.paint, i => { m.paint = i; if (gar.show === c.id) dress(); B.querySelector('p').textContent = Cars.PAINT[i][0]; }); B.append(d); }
    const ul = document.createElement('ul'); ul.className = 'cars'; Cars.LIST.forEach((k, i) => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('i'), t = document.createElement('b'), r = document.createElement('small'); n.textContent = String(i + 1).padStart(2, '0'); t.textContent = k.n; r.textContent = k.id === save.car ? '✓' : save.own.includes(k.id) ? '' : rs(k.price); b.setAttribute('aria-current', i === gar.idx); b.append(n, t, r); b.onclick = () => show(i); li.append(b); ul.append(li); });
    const u = m.up, V = [['Speed', c.top * (1 + .022 * u[0]) / 86, Math.round(c.top * (1 + .022 * u[0]) * 3.6) + ' km/h'], ['Acceleration', c.acc * (1 + .06 * u[0]) / 29], ['Grip', c.grip * (1 + .06 * u[1]) / 14.500], ['Drift', cl(1.45 - c.slide * .62)], ['Weight', c.kg / 2100, c.kg + ' kg'], ['Off-road', c.off ? 1 : .6]];
    const dl = document.createElement('div'); dl.className = 'bars'; for (const [n, v, t] of V) { const a = document.createElement('span'), b = document.createElement('i'), e = document.createElement('b'); a.textContent = n; b.style.setProperty('--v', cl(v)); e.textContent = t || Math.round(cl(v) * 100); dl.append(a, b, e); } B.prepend(dl);
    const b = document.createElement('button'); b.className = 'pr'; if (own) { b.textContent = 'Selected'; b.disabled = true; } else { b.style.marginBottom = '12px'; b.textContent = save.coins >= c.price ? `Buy for ${rs(c.price)}` : `${rs(c.price)}: you need ${rs(c.price - save.coins)} more`; b.disabled = save.coins < c.price; b.onclick = () => { save.coins -= c.price; save.own.push(c.id); save.car = c.id; tune(); chime(4); store(); panel(); }; } if (!own) B.append(b); B.append(ul); return;
  }
  if (gar.tab === 1) { row('Colour', S(Cars.PAINT), m.paint, set('paint')); row('Finish', N(Cars.FINISH), m.finish, set('finish')); row('Rim', S(Cars.RIMS), m.rim, set('rim')); row('Windows', [{ n: 'Clear' }, { n: 'Normal' }, { n: 'Dark' }], m.tint, set('tint')); }
  if (gar.tab === 2) { row('Fog light', S(Cars.FOG), m.fog, set('fog')); row('Tyre smoke', S(Cars.SMOKE), m.smoke, i => { m.smoke = i; const own = save.car; save.car = c.id; for (let k = 0; k < 14; k++) puff(1, 'smoke'); save.car = own; }); row('Underglow', S(Cars.GLOW), m.glow, set('glow')); row('Spoiler', [{ n: 'Stock' }, { n: 'Black' }, { n: 'Body colour' }], m.wing, set('wing')); }
  if (gar.tab === 3 && own) { TUNE.forEach(([n, t, l], k) => { row(n + ': ' + t, l.map(n => ({ n })), m.tn[k], i => { m.tn = m.tn.map((v, q) => q === k ? i : v); tune(); store(); }); B.lastChild.classList.add('five'); }); const b = document.createElement('button'); b.className = 'txt'; b.textContent = 'Reset to normal'; b.onclick = () => { m.tn = [...TN]; tune(); store(); panel(); }; B.append(b); }
  if (gar.tab === 4) UPS.forEach(([n, t], k) => { const l = m.up[k], cost = upCost(c, l), d = document.createElement('div'), a = document.createElement('div'), b = document.createElement('button'); d.className = 'up'; const h = document.createElement('b'), s = document.createElement('small'); h.textContent = `${n}  ${'●'.repeat(l)}${'○'.repeat(5 - l)}`; s.textContent = t; a.append(h, s); b.className = 'txt'; b.textContent = l > 4 ? 'Full' : rs(cost); b.disabled = l > 4 || save.coins < cost; b.onclick = () => { save.coins -= cost; m.up = m.up.map((v, i) => i === k ? v + 1 : v); tune(); chime(3); store(); panel(); }; d.append(a, b); B.append(d); });
}

// ---- loop
// the dark patch where the car all but touches the ground; it ties the car to the road
const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.3).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, alphaMap: World.canvasTex(128, 256, c => { const d = c.createImageData(128, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) { const x = Math.abs(i / 127 - .5) * 2.7, z = Math.abs(j / 255 - .5) * 5.3, e = Math.hypot(Math.max(0, x - .84), Math.max(0, z - 1.95)), w = Math.exp(-(((x - .82) / .16) ** 2) - (((Math.abs(z) - 1.34) / .28) ** 2)), v = 255 * Math.min(1, .86 * Math.exp(-e * e * 13) + .5 * w) * Math.min(1, (1.35 - x) * 6) * Math.min(1, (2.65 - z) * 6); d.data.set([v, v, v, 255], (j * 128 + i) * 4); } c.putImageData(d, 0, 0); }) })); blob.renderOrder = -1; scene.add(blob);
const hideRefl = [Gfx.rain, Gfx.hits, Gfx.leaves, Gfx.motes, sk, blob]; const DT = 1 / 120; let acc = 0, T = 0, hudT = 0;
function tick(dt, I) {
  drive(dt, I); st.road = World.onRoad(st.x, st.z); scoring(dt);
  if (st.road && !st.air && st.spd > 4 && (clock * 2 | 0) !== ((clock - dt) * 2 | 0)) { const n = World.nearRoad(st.x, st.z); if (n && n.d < 8) st.lastRoad = { x: n.p.x, z: n.p.z, a: Math.atan2(n.p.tx, n.p.tz) + (n.p.tx * st.vx + n.p.tz * st.vz < 0 ? PI : 0) }; }
  if (st.y < -1) { reset('Splash! Too deep'); thump(.6); }
  clock += dt;
}
let ride = .1;
function pose(dt) {
  const hc = gar.on ? GY : World.ground(st.x, st.z), G = gar.on ? () => GY : (x, z) => { const h = World.ground(x, z); return Math.abs(h - hc) > 1 ? hc : h; }, sa = Math.sin(st.a), c = Math.cos(st.a), hf = G(st.x + sa * 1.35, st.z + c * 1.35), hb = G(st.x - sa * 1.35, st.z - c * 1.35), hl = G(st.x + c * .82, st.z - sa * .82), hr = G(st.x - c * .82, st.z + sa * .82), k = 1 - Math.exp(-dt * (st.air ? 2 : 18));
  st.pitch += ((st.air ? -.04 : -Math.atan(cl((hf - hb) / 2.7, -.8, .8))) - st.pitch) * k; st.roll += ((st.air ? 0 : Math.atan(cl((hl - hr) / 1.64, -.8, .8))) - st.roll) * k;
  // road surfaces lie a hand above the bare ground, pavements do not
  ride += ((gar.on ? 0 : World.skin(st.x, st.z)) - ride) * (1 - Math.exp(-dt * 12)); look.g.position.set(st.x, st.y + ride, st.z); look.g.rotation.set(st.pitch, st.a, st.roll);
  blob.material.opacity = .8 * Math.exp(-Math.max(0, st.air) * 6) * (gar.on ? .8 : 1); blob.position.set(st.x, st.y + ride + .025, st.z); blob.rotation.set(st.pitch, st.a, st.roll); look.body.position.y = look.lift + sus.y + P.lift; look.body.rotation.set(sus.p, 0, sus.r);
  const vf = st.vx * sa + st.vz * c, ws0 = lp(st.slip, st.aim || 0, .3), turn = st.drifting ? -st.steer * .74 * P.ang - (1 - Math.min(1, Math.abs(st.steer) * 2)) * Math.sign(ws0) * Math.min(.5, Math.abs(ws0) * .8, Math.max(0, PI - Math.abs(ws0))) : -st.steer * lp(.6, .2, sm(6, 34, st.spd)), ws = st.drifting && st.gas ? Math.max(st.spd * 1.5, 12) : gar.dir === 1 ? 14 : Math.abs(vf); look.blurM.opacity = .82 * sm(9, 24, ws); // in a drift the front wheels steer against the slide, as in a real drift: nose to the right, wheels to the left. They lead the swing a little
  look.wheels.forEach((w, i) => { w.position.y = look.RW + sus.w[i]; w.getObjectByName('spin').rotation.x += (i > 1 && ((st.drifting && st.gas) || st.burn || gar.dir === 1) ? Math.max(st.spd * 1.5, 12) : (st.hand && i > 1) || (st.drifting && st.brk && !st.gas) ? 0 : vf) / look.RW * dt; if (i < 2) { w.rotation.order = 'YXZ'; w.rotation.z = (w.position.x > 0 ? 1 : -1) * P.cam; } if (i < 2) w.rotation.y += (turn - w.rotation.y) * (1 - Math.exp(-dt * (st.rev ? 9 : 16))); }); look.tail.emissiveIntensity = st.brk || st.hand ? 5 : isNight() ? 2 : 1.3;
  lamp.position.set(st.x + sa * 2.4, st.y + 2.1, st.z + c * 2.4); lamp.target.position.set(st.x + sa * 20, st.y - .4 - 20 * Math.tan(st.pitch), st.z + c * 20); // set a little high, so that the road far ahead is lit as well as the road by the bumper
}
const gearOf = () => { const v = st.spd / (P.top * 1.05), b = [0, .13, .27, .43, .61, .81, 1.4]; let g = 1; while (g < 6 && v > b[g]) g++; return [!st.drifting && st.vx * Math.sin(st.a) + st.vz * Math.cos(st.a) < -1 ? 'R' : g, cl((v - b[g - 1]) / (b[g] - b[g - 1])) * .72 + .2]; };
// rev counter: red dial, needle, and the nitro left as a blue arc inside it
const dl = $('dial'), dx2 = dl.getContext('2d'); function gauge(r) {
  const c = dx2, n = dl.width, m = n / 2, A = k => PI * (.78 + 1.44 * k), P = (k, d) => [m + Math.cos(A(k)) * d, m + Math.sin(A(k)) * d]; c.clearRect(0, 0, n, n); c.fillStyle = '#0a0b0e8c'; c.beginPath(); c.arc(m, m, m - 2, 0, 7); c.fill(); c.lineCap = 'butt';
  c.lineWidth = 13; c.strokeStyle = '#ff2f1c'; c.beginPath(); c.arc(m, m, m - 13, A(.8), A(1)); c.stroke(); for (let k = 0; k <= 45; k++) { const b = k % 5 === 0, [x, y] = P(k / 45, m - 6), [u, w] = P(k / 45, m - (b ? 27 : 17)); c.strokeStyle = k >= 36 ? '#ff5a3c' : '#ffb9a6'; c.lineWidth = b ? 5 : 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(u, w); c.stroke(); if (b) { const [e, f] = P(k / 45, m - 44); c.fillStyle = k >= 36 ? '#ff6a50' : '#ffe3da'; c.font = '700 27px Rj'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k / 5, e, f); } }
  c.lineWidth = 9; c.strokeStyle = '#ffffff22'; c.beginPath(); c.arc(m, m, m - 68, A(0), A(1)); c.stroke(); c.strokeStyle = '#37c8ff'; if (st.nos > .01) { c.beginPath(); c.arc(m, m, m - 68, A(0), A(st.nos)); c.stroke(); }
  const k = cl(r * .96), [x, y] = P(k, m - 20), [u, w] = P(k, m - 62); c.strokeStyle = '#ff3a22'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(u, w); c.lineTo(x, y); c.stroke();
}
function hud() {
  $('score').textContent = Math.round(score).toLocaleString('en-IN'); $('sub').textContent = rs(save.coins); $('kmh').textContent = Math.round(st.spd * 3.6); const [g, r] = gearOf(); $('gear').textContent = g; gauge(cl(r + (st.drifting && st.gas ? .2 : 0)));
  const d = chain * mult > 30; $('drift').hidden = !d; if (d) { $('dpts').textContent = Math.round(chain).toLocaleString('en-IN') + (mult > 1 ? ` x${mult}` : ''); $('dinfo').textContent = st.drifting ? st.rev || Math.abs(st.slip) > 1.65 ? 'Spin' : `${rate(Math.abs(st.slip))}  ${Math.round(Math.abs(st.slip) * 57.3)}°  ${Math.round(st.spd * 3.6)} km/h` : 'Hold on...'; }
  let t = ''; if (job) { const j = job.j, s = Math.max(0, Math.ceil(job.limit - job.t)), G = j.goal; t = j.kind === 'race' ? `${rank()}/4   ${j.laps > 1 ? `Lap ${cl(job.lap + 1, 1, j.laps)}/${j.laps}   ` : ''}${mmss(job.t)}` : j.kind === 'lap' ? `Lap ${mmss(job.t)}${save.rec.lap ? '   Best ' + mmss(save.rec.lap) : ''}` : job.gates ? `${s}s   Gate ${job.i}/${job.gates.length}` : j.kind === 'speed' ? `${s}s   ${Math.round(job.top)} / ${G.find(q => job.top < q) || G[2]} km/h` : (p => `${s}s   ${Math.round(p).toLocaleString('en-IN')} / ${(G.find(q => p < q) || G[2]).toLocaleString('en-IN')}`)(job.pts + chain * mult); } else if (gps) t = `${gps.n}  ${(Math.max(0, gps.L.len - gps.L.pts[gps.k].s) / 1000).toFixed(1)} km`;
  $('jt').textContent = t; $('job').hidden = !t; $('quit').hidden = !job; miniMap();
}
let slow = 0, seen = 0, planeY = 6; const sp3 = new V3();
// reflections leave out what stands far off
let still = null; function beyond() { if (!still) { still = []; for (const o of scene.children) if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position.count > 3) { o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere; if (b.radius < 260 && o !== G.dome) still.push({ o, x: b.center.x + o.position.x, z: b.center.z + o.position.z, r: b.radius }); } } return still.filter(q => q.o.visible && Math.hypot(q.x - st.x, q.z - st.z) > q.r + 170).map(q => q.o); }
const at3 = new V3(), idle = { s: 0, g: 0, b: 1, h: 0, n: 0 };
const FPS = [30, 60, 0]; if (!FPS.includes(save.fps)) save.fps = 0; let nextT = 0, fN = 0, fT = 0;
function frame(ms) {
  requestAnimationFrame(frame); if (save.fps) { const step = 1000 / save.fps; if (ms < nextT - 2) return; nextT = ms > nextT + step ? ms + step : nextT + step; }
  const raw = (ms - T) / 1000 || 0, dt = Math.min(.11, raw); // down to 9 pictures a second the game still runs at full speed, not in slow motion
  T = ms; if (save.meter) { fN++; if (ms - fT > 500) { $('meter').textContent = Math.round(fN * 1000 / (ms - fT)) + ' FPS'; fN = 0; fT = ms; } }
  if (playing && !modal) {
    acc += dt; const I = job?.wait > 0 ? { ...readInput(), g: 0, b: st.spd > .3 ? 1 : 0, h: 0, n: 0 } : readInput(); while (acc >= DT) { tick(DT, I); acc -= DT; } sus.jolt *= Math.exp(-dt * 7); objects(dt); effects(dt); leafFall(dt); weather(dt); bounceLight(dt); tread(dt); msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0;
    steady(raw);
    pose(dt); glowNear(); camera(dt); if ((hudT -= dt) < 0) { hudT = .06; hud(); }
  } else if (gar.on) { clock += dt; garageStep(dt); pose(dt); }
  else { clock += dt * .5; if (!begun) life.step(dt, st, world.gates, world.signals); pose(dt); if (!begun && !calm) { const a = clock * .22; cam.position.set(st.x + Math.sin(a + 2.6) * 7, st.y + 1.7, st.z + Math.cos(a + 2.6) * 7); cam.lookAt(st.x, st.y + (cam.aspect < 1 ? .2 : .9), st.z); } }
  if ((wetN = (wetN + 1) % 10) === 0) { wetBy = Gfx.U.uWet.value > .3 || gar.on || World.lakeR(st.x, st.z) < 300; for (let i = 0; i < 24 && !wetBy && Gfx.U.uWet.value > .001; i++) { const a = i * .785, r = [5, 16, 34][i >> 3]; wetBy = Gfx.puddle(st.x + Math.cos(a) * r, st.z + Math.sin(a) * r) > .02 && World.onRoad(st.x + Math.cos(a) * r, st.z + Math.sin(a) * r); } } // nothing wet near by: no need to draw the world a second time upside down
  const live = (playing && !modal) || gar.on || !begun, t = ms / 1000 * .035; world.flyer.position.set(Math.cos(t) * 1200, 260, Math.sin(t) * 1200); world.flyer.rotation.set(0, -t, .15, 'YXZ'); world.mark.rotation.y += dt * .5; (world.spin || []).forEach((h, i) => h.rotation.z = ms / 1000 * .7 + i);
  // the shadow area sits ahead of the car and moves in whole texels, so edges do not crawl
  const fx = cam.position.x, fz = cam.position.z; ct.set(0, 0, -1).applyQuaternion(cam.quaternion); sp3.set(st.x + ct.x * 32, st.y, st.z + ct.z * 32); sr.set(sunDir.z, 0, -sunDir.x).normalize(); su.crossVectors(sunDir, sr); const tx = 2 * SH / sun.shadow.mapSize.x, a = sp3.dot(sr), b = sp3.dot(su); sp3.addScaledVector(sr, Math.round(a / tx) * tx - a).addScaledVector(su, Math.round(b / tx) * tx - b); sun.target.position.copy(sp3); sun.position.copy(sp3).addScaledVector(sunDir, 340);
  if (!gar.on) { if (Q.tier > 1) world.blades.count = Q.tier > 2 && !Q.lite ? 2400 : 1200, world.grow(fx + ct.x * 34, fz + ct.z * 34, fx + ct.x * 13, fz + ct.z * 13); world.lod(cam.position, [0, .55, .75, 1][Q.tier] * [1, .8, .62, .52, .52, .52][load]); { const h = Math.hypot(ct.x, ct.z) || 1; fleet.draw(rivals.length ? [...life.all, ...rivals] : life.all, cam.position, ct.x / h, ct.z / h, [0, .55, .8, 1][Q.tier] * [1, .8, .62, .52, .52, .52][load]); life.crowd(live ? dt : 0, st, cam.position, () => { honk(); }); } headlamps(); patches(); }
  const lake = !gar.on && World.lakeR(st.x, st.z) < 300, gy = gar.on ? GY : lake ? .02 : World.base(st.x, st.z) + .1; world.lake.visible = !gar.on && World.lakeR(st.x, st.z) < 1500; { const s = !gar.on && Math.hypot(st.x, st.z) > 700; world.waves.visible = s; world.waves.position.set(st.x, 0, st.z); Gfx.U.uSeaP.value.set(s ? st.x : 1e7, st.z); } planeY += (gy - planeY) * (Math.abs(gy - planeY) > 3 ? 1 : .25); Gfx.rain.material.uniforms.cv.value.set(st.vx, 0, st.vz); sound(); const movers = [...fleet.meshes(), ...life.parts], far = [...(world.farOnes || []), ...beyond()];
  G.render(scene, cam, dt, { far: st, near: { x: sp3.x, z: sp3.z }, noFar: [sk, look.g, world.grass, world.blades, world.flyer, ...rings, ...marks, ...gateM, ...movers, ...world.trains.flatMap(t => t.cars.map(c => c.g))], flash: wx.flash, speed: lp(.1, .5, sm(8, 48, st.spd)) + (st.boost ? .15 : 0), sharp: gar.on ? 1 : cl(look2.rate / 1.2), still: !wetBy, plane: planeY, hide: [...hideRefl, ...(lake ? [world.lake, ...world.bed, Gfx.points] : []), world.grass, world.blades, ...world.small, ...far, ...life.parts], cube: Q.tier > 1 ? { at: at3.set(st.x, st.y + 1.15, st.z), hide: [...far, ...hideRefl, look.g, world.grass, world.blades, Gfx.points, ...world.small, ...life.parts, ...rings, ...gateM] } : null });
  if (first && !--first) { loading(1); uncover(); } warm();
}
let wetN = -1, wetBy = true, first = 4; // pictures to draw before the first loading screen lifts

// ---- start; a page update mid-drive puts the car back where it was
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ begun, score, x: gar.on ? gar.was.x : st.x, z: gar.on ? gar.was.z : st.z, a: gar.on ? gar.was.a : st.a }));
function start(d) {
  pick($('gfx'), ['Auto', 'Low', 'Medium', 'High'].map(n => ({ n })), save.gfx, i => { quality(i); seen = slow = 0; }); pick($('fps'), FPS.map(n => ({ n: n ? n + '' : 'Max' })), FPS.indexOf(save.fps), i => { save.fps = FPS[i]; seen = slow = 0; });
  pick($('fpss'), [{ n: 'Off' }, { n: 'On' }], save.meter, i => { save.meter = i; $('meter').hidden = !i; }); $('meter').hidden = !save.meter;
  loading(.45); loading(.85, 'Building the island', 4); requestAnimationFrame(() => setTimeout(() => { setup(); loading(.9, 'Opening the garage'); if (d?.begun) { place(d.x, d.z, d.a); score = d.score || 0; } hud(); $('purse').textContent = count(); $('go').disabled = $('gar').disabled = false; $('go').textContent = d?.begun ? 'Continue' : 'Drive!';
    if (TEST) window.game = { poseT: d => pose(d), st, now, wx, weather, sus, save, JOBS, SPOTS, tick, objects, G, SKIES, quality, look2, world, AX, setSky, scene, gl, cam, life, rivals, net, path, offer, begin, finish, quitJob, openGarage, closeGarage, show, tabs, gar, wear, tune, setGps, targets, lineOf, get P() { return P; }, get look() { return look; }, get modal() { return modal; }, set playing(v) { playing = v; }, get score() { return score; }, get chain() { return chain * mult; }, get job() { return job; }, put: place, view: camera, camMode: v => camMode = v }; if (!TEST && !d?.begun) openGarage(); requestAnimationFrame(frame); }, 30));
}
Promise.all([document.fonts.load('40px L'), document.fonts.load('40px Rj'), document.fonts.load('600 20px Rj')]).catch(() => 0).then(() => hot?.ready ? hot.ready(start) : start(hot?.data));
}
