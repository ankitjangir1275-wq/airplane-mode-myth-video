{
const $ = id => document.getElementById(id), { cl, lp, sm, lam } = World, PI = Math.PI, V3 = THREE.Vector3;
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let save = { best: 0, stars: {}, got: [], paint: 0, sky: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem('drift-island') || '{}') }; } catch {}
const store = () => { try { localStorage.setItem('drift-island', JSON.stringify(save)); } catch {} };
const PAINT = [['Laal', '#ff4d4d'], ['Peela', '#ffcf33'], ['Teal', '#22b8c7'], ['Hara', '#35c98a'], ['Safed', '#f4f1ea'], ['Jamuni', '#8a5cff']];
const SKIES = [
  { n: 'Shaam', top: '#5b3f9e', mid: '#ff8a5c', low: '#ffd08a', fog: '#ffb27a', sun: '#ffd9a0', amb: '#b79ad8', gnd: '#a9705c', si: .95, ai: .75, dir: [-.75, .42, .35], disc: '#fff0b8', night: 0, sea: '#3b8fb0' },
  { n: 'Din', top: '#2f9be0', mid: '#8ad6f7', low: '#dff6ff', fog: '#cfeefb', sun: '#fff6df', amb: '#cfe6ff', gnd: '#9aa088', si: .68, ai: .62, dir: [.5, .8, .35], disc: '#fffbe0', night: 0, sea: '#27a3c4' },
  { n: 'Raat', top: '#0c1030', mid: '#232a66', low: '#4a3f86', fog: '#2a2c62', sun: '#9fb4ff', amb: '#5a66b0', gnd: '#2f3160', si: .45, ai: .72, dir: [.5, .6, -.5], disc: '#f3f0ff', night: 1, sea: '#1d3f78' },
];

// ---- renderer, light and sky
const cv = $('view'), gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(touch ? 1.5 : 2, devicePixelRatio || 1);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .4, 3600); scene.fog = new THREE.Fog('#ffb27a', 180, 1500);
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
const sun = new THREE.DirectionalLight('#fff', 1), amb = new THREE.HemisphereLight('#fff', '#888', .7); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 420 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .15; scene.add(sun, sun.target, amb);
const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 24, 32), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -2; dome.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dome.geometry.attributes.position.count * 3), 3));
const disc = new THREE.Mesh(new THREE.CircleGeometry(170, 40), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false })); disc.renderOrder = -1; const heaven = new THREE.Group(); heaven.add(dome, disc); scene.add(heaven);
function fit() { gl.setPixelRatio(ratio); gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', fit); fit();

let world, car, look;
const sunDir = new V3();
function setSky(i) {
  save.sky = i; const s = SKIES[i], p = dome.geometry.attributes.position, k = dome.geometry.attributes.color, a = new THREE.Color(s.top), b = new THREE.Color(s.mid), c = new THREE.Color(s.low), q = new THREE.Color();
  for (let j = 0; j < p.count; j++) { const h = p.getY(j) / 3000; h < .16 ? q.copy(c).lerp(b, sm(0, .16, h)) : q.copy(b).lerp(a, sm(.16, .7, h)); k.setXYZ(j, q.r, q.g, q.b); } k.needsUpdate = true;
  scene.fog.color.set(s.low).lerp(new THREE.Color(s.fog), .5); sun.color.set(s.sun); sun.intensity = s.si; amb.color.set(s.amb); amb.groundColor.set(s.gnd); amb.intensity = s.ai; sunDir.set(...s.dir).normalize(); disc.material.color.set(s.disc);
  disc.position.set(s.dir[0], s.dir[1] * (i === 0 ? .42 : .6), s.dir[2]).normalize().multiplyScalar(2700); disc.lookAt(0, 0, 0);
  world.setNight(s.night); world.seaMat.color.set(s.sea); if (look) look.beams.visible = !!s.night;
}

// ---- car model. It faces +z; wheels sit at y = 0.
const EX = (pts, w, m, bev = .1) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -w / 2 + bev); g.rotateY(-PI / 2); const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
const wheelG = new THREE.CylinderGeometry(.36, .36, .3, 18), rimG = new THREE.CylinderGeometry(.23, .23, .32, 6); wheelG.rotateZ(PI / 2); rimG.rotateZ(PI / 2);
const black = lam({ color: '#1b1c2e' }), glass = lam({ color: '#26305e', emissive: '#10183a' }), rimM = lam({ color: '#fff4dc' }), white = new THREE.MeshBasicMaterial({ color: '#fffbe6' });
const bodyShape = [[-2.1, .32], [2.12, .28], [2.2, .55], [2.05, .74], [.95, .92], [-1.55, .98], [-2.14, .95], [-2.2, .6]];
const cabShape = [[1.0, .86], [.25, 1.36], [-.85, 1.4], [-1.75, .92]], roofShape = [[.2, 1.38], [-.8, 1.43], [-.8, 1.5], [.14, 1.45]];
function makeCar(color, hero) {
  const g = new THREE.Group(), body = new THREE.Group(), paint = lam({ color }), box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = hero; body.add(o); return o; };
  const tail = new THREE.MeshBasicMaterial({ color: '#c8102e' });
  body.add(EX(bodyShape, 1.86, paint), EX(cabShape, 1.5, glass), EX(roofShape, 1.36, paint, .03));
  for (const s of [-1, 1]) { box(.46, .15, .1, white, s * .62, .66, 2.2); box(.5, .15, .08, tail, s * .6, .78, -2.27); }
  if (hero) { box(1.9, .1, .5, black, 0, .26, 2.12); box(1.8, .2, .3, black, 0, .32, -2.18); for (const s of [-1, 1]) { box(.12, .14, 3, black, s * .93, .3, 0); box(.08, .3, .22, black, s * .62, 1.1, -1.95); } box(1.86, .07, .42, paint, 0, 1.28, -2); box(.34, .012, 1.05, rimM, .2, .905, 1.28).rotation.x = .16; box(.34, .012, 1.05, rimM, -.2, .905, 1.28).rotation.x = .16; }
  g.add(body); const wheels = [[-.86, 1.32], [.86, 1.32], [-.86, -1.3], [.86, -1.3]].map(([x, z]) => { const o = new THREE.Group(), r = new THREE.Group(); r.add(new THREE.Mesh(wheelG, black), new THREE.Mesh(rimG, rimM)); r.children[0].castShadow = hero; o.add(r); o.position.set(x, .36, z); g.add(o); return o; });
  const beams = new THREE.Group(); if (hero) { const bm = new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .42, blending: THREE.AdditiveBlending, depthWrite: false, map: World.canvasTex(64, 64, c => { const q = c.createRadialGradient(32, 60, 2, 32, 40, 32); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }), polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }); const p = new THREE.PlaneGeometry(11, 24); p.rotateX(-PI / 2); p.rotateY(PI); const o = new THREE.Mesh(p, bm); o.position.set(0, .3, 13.5); beams.add(o); g.add(beams); }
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
    const grip = (s.drifting ? (I.h ? 1.05 : I.g ? 1.55 : 2.4) : 9) * (s.road ? 1 : .75), before = Math.hypot(vf, vr); vr *= Math.exp(-grip * dt);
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
  world = World.build(scene); look = makeCar(PAINT[save.paint][1], true); scene.add(look.g);
  for (const j of JOBS) { const m = new THREE.MeshBasicMaterial({ color: '#ffcf33', transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, fog: false }), g = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(6, .35, 8, 40), m), b = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 60, 32, 1, true), m.clone()); t.rotation.x = PI / 2; t.position.y = .6; b.material.opacity = .16; b.position.y = 30; g.add(t, b); g.position.set(j.x, World.grid(j.x, j.z), j.z); scene.add(g); rings.push(g); }
  const qm = lam({ color: '#ffcf33', emissive: '#8a6400' }); SPOTS.forEach(([x, z], i) => { const g = World.questionMark(.62, qm); g.position.set(x, World.grid(x, z) + 2.6, z); g.visible = !save.got.includes(i); scene.add(g); marks.push(g); });
  const cars = ['#f4f1ea', '#22b8c7', '#ff8a5c', '#8a5cff', '#35c98a', '#ffcf33'];
  const lane = (road, k, dir, v) => { const c = makeCar(cars[traffic.length % 6], false); scene.add(c.g); traffic.push({ r: World.roads[road], s: k * World.roads[road].len, dir, v, cv: v, m: c.g, x: 0, z: 0, y: 0, stop: 0 }); };
  for (let i = 0; i < 7; i++) lane(0, i / 7, i % 2 ? 1 : -1, 15 + i % 3 * 2); for (let i = 0; i < 3; i++) lane(2, i / 3, i % 2 ? 1 : -1, 12); for (const r of [12, 18, 19, 25]) { lane(r, .2, 1, 10); lane(r, .7, -1, 10); }
  for (const [x, z, n, dx, dz] of [[10, 815, 7, 14, 0], [10, 895, 7, 14, 0], [-650, -538, 8, 24, 0], [-650, -562, 8, 24, 0]]) for (let i = 0; i < n; i++) cones.push({ x: x + dx * i, z: z + dz * i, y: 0, vx: 0, vz: 0, vy: 0, r: 0, hit: 0 });
  const cg = new THREE.ConeGeometry(.38, 1, 8); cg.translate(0, .5, 0); coneM = new THREE.InstancedMesh(cg, lam({ color: '#ff7a3c' }), cones.length); coneM.castShadow = true; coneM.frustumCulled = false; scene.add(coneM); cones.forEach(c => c.y = World.grid(c.x, c.z)); setCones();
  setSky(save.sky); drawMap(); snapCam();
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
const SK = 900, skG = new THREE.BufferGeometry(), skP = new Float32Array(SK * 18); skG.setAttribute('position', new THREE.BufferAttribute(skP, 3).setUsage(THREE.DynamicDrawUsage)); const sk = new THREE.Mesh(skG, new THREE.MeshBasicMaterial({ color: '#15162a', transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); sk.frustumCulled = false; scene.add(sk); let ski = 0; const last = [null, null];
const wheelAt = i => { const s = i ? 1 : -1, sa = Math.sin(st.a), ca = Math.cos(st.a); return [st.x - sa * 1.3 + ca * .86 * s, st.z - ca * 1.3 - sa * .86 * s]; };
function skid(on) { for (let i = 0; i < 2; i++) { if (!on) { last[i] = null; continue; } const [x, z] = wheelAt(i), l = last[i]; if (l && Math.hypot(x - l.x, z - l.z) < .45) continue; const dx = l ? x - l.x : 0, dz = l ? z - l.z : 0, n = Math.hypot(dx, dz) || 1, ox = -dz / n * .16, oz = dx / n * .16, y = World.ground(x, z) + .17, e = { x, z, a: [x + ox, y, z + oz], b: [x - ox, y, z - oz] }; if (l && n < 6) { skP.set([...(l.a2 || e.a.map((v, k) => v - (k === 0 ? dx : k === 2 ? dz : 0))), ...(l.b2 || e.b.map((v, k) => v - (k === 0 ? dx : k === 2 ? dz : 0))), ...e.a], ski * 18); skP.set([...(l.b2 || e.b.map((v, k) => v - (k === 0 ? dx : k === 2 ? dz : 0))), ...e.b, ...e.a], ski * 18 + 9); ski = (ski + 1) % SK; skG.attributes.position.needsUpdate = true; last[i] = { x, z, a2: e.a, b2: e.b }; } else last[i] = { x, z }; } }
const PN = 260, pP = new Float32Array(PN * 3), pC = new Float32Array(PN * 4), pS = new Float32Array(PN), parts = Array.from({ length: PN }, () => ({ l: 0 })), pG = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pP, 3], ['tint', pC, 4], ['size', pS, 1]]) pG.setAttribute(n, new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage));
const pM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'attribute vec4 tint;attribute float size;uniform float k;varying vec4 c;void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;vec4 q=p;q.z=min(-.5,q.z+size*.6);q=projectionMatrix*q;gl_Position.z=q.z/q.w*gl_Position.w;gl_PointSize=min(300.,size*k/-p.z);}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.28,d));}' }); const pts = new THREE.Points(pG, pM); pts.frustumCulled = false; scene.add(pts); let pi = 0;
function emit(x, y, z, o) { const p = parts[pi = (pi + 1) % PN]; Object.assign(p, { x, y, z, vx: 0, vy: 1, vz: 0, l: 1, t: 1, s: 1, g: 2.4, c: [1, 1, 1], a: .5, f: 0 }, o); p.l = p.t; }
function puff(n = 1) { for (let k = 0; k < n; k++) for (let i = 0; i < 2; i++) { const [x, z] = wheelAt(i), d = save.sky === 2 ? .55 : 1; emit(x, st.y + .3, z, { vx: st.vx * .25 + Math.random() * 2 - 1, vz: st.vz * .25 + Math.random() * 2 - 1, vy: .8 + Math.random(), t: .9 + Math.random() * .5, s: .9, g: 3.6, c: st.road ? [d, .96 * d, .93 * d] : [.82 * d, .64 * d, .42 * d], a: st.road ? .42 : .2 }); } }
function spark(n) { for (let i = 0; i < n; i++) emit(st.x + Math.sin(st.a) * 1.8, st.y + .7, st.z + Math.cos(st.a) * 1.8, { vx: Math.random() * 14 - 7, vy: Math.random() * 7, vz: Math.random() * 14 - 7, t: .5, s: .25, g: 0, c: [1, .8, .2], a: 1, f: 14 }); }
let emitT = 0;
function effects(dt) {
  const sl = st.drifting && Math.abs(st.slip) > .14 && !st.air; skid((sl || (st.hand && st.spd > 4)) && !st.air); emitT -= dt;
  if (emitT < 0) { emitT = .028; if (sl) puff(); else if (!st.road && st.spd > 9 && !st.air) puff(); if (st.boost) for (const q of [-.5, .5]) emit(st.x - Math.sin(st.a) * 2.4 + Math.cos(st.a) * q, st.y + .4, st.z - Math.cos(st.a) * 2.4 - Math.sin(st.a) * q, { vx: st.vx * .7, vz: st.vz * .7, vy: 0, t: .22, s: .9, g: -2.5, c: [.3, .9, 1], a: .9 }); }
  parts.forEach((p, i) => { if (p.l > 0) { p.l -= dt; p.vy -= p.f * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt; p.vz *= 1 - dt; p.s = Math.max(.05, p.s + p.g * dt); } const k = Math.max(0, p.l / (p.t || 1)); pP.set([p.x || 0, p.y || -99, p.z || 0], i * 3); pC.set([...(p.c || [1, 1, 1]), p.l > 0 ? p.a * k : 0], i * 4); pS[i] = p.s || 0; }); for (const n of ['position', 'tint', 'size']) pG.attributes[n].needsUpdate = true;
}

// ---- camera
let shakeT = 0; const cp = new V3(), ct = new V3(); let ca0 = START.a;
function snapCam() { ca0 = st.a; camera(1); }
function camera(dt) {
  const back = st.vx * Math.sin(st.a) + st.vz * Math.cos(st.a) < -2, mv = st.spd > 5 && !back ? Math.atan2(st.vx, st.vz) : st.a; let d = mv - st.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const want = st.a + cl(d, -1, 1) * .62; let e = want - ca0; e = Math.atan2(Math.sin(e), Math.cos(e)); ca0 += e * (1 - Math.exp(-dt * 5));
  const tall = cam.aspect < .8 ? 1.35 : 1, D = [7.4, 11.5, -.1][camMode] * (camMode < 2 ? tall : 1) + (camMode < 2 ? st.spd * .035 : 0), Hh = [2.9, 4.8, 1.45][camMode], a = camMode === 2 ? st.a : ca0;
  cp.set(st.x - Math.sin(a) * D, st.y + Hh, st.z - Math.cos(a) * D); cp.y = Math.max(cp.y, World.ground(cp.x, cp.z) + 1.3);
  const k = camMode === 2 || dt >= 1 ? 1 : 1 - Math.exp(-dt * 14); cam.position.set(cp.x, lp(cam.position.y, cp.y, k), cp.z);
  ct.set(st.x + Math.sin(a) * 6, st.y + (camMode === 2 ? 1.3 : 1.1), st.z + Math.cos(a) * 6); if (shakeT > 0) { shakeT -= dt; cam.position.x += (Math.random() - .5) * shakeT; cam.position.y += (Math.random() - .5) * shakeT; } cam.lookAt(ct);
  const fov = (cam.aspect < .8 ? 72 : 60) + cl(st.spd / 60) * 12 + (st.boost ? 6 : 0); cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 4)); cam.updateProjectionMatrix(); pM.uniforms.k.value = innerHeight * ratio / (2 * Math.tan(cam.fov * PI / 360));
}

// ---- map
const mapC = document.createElement('canvas'), mv = $('map').firstChild, mx = mv.getContext('2d'); const MS = 900, mk = MS / World.SIZE, w2 = v => (v + World.HALF) * mk;
function drawMap() {
  mapC.width = mapC.height = MS; const c = mapC.getContext('2d'); c.fillStyle = '#2a8fb5'; c.fillRect(0, 0, MS, MS); const s = MS / 300;
  for (let j = 0; j < 300; j++) for (let i = 0; i < 300; i++) { const h = World.H[World.vi(i, j)]; if (h < 0) continue; const x = i * World.CELL - World.HALF, z = j * World.CELL - World.HALF; c.fillStyle = h < 3 ? '#f0d596' : Math.hypot((x - 530) * .85, z - 440) < 360 ? '#eda75f' : h > 60 ? '#b8a392' : h > 25 ? '#5f9f5c' : '#8cc152'; c.fillRect(i * s, j * s, s + 1, s + 1); }
  c.lineCap = c.lineJoin = 'round'; for (const [col, e] of [['#1d1b3a', 12], ['#fff4dc', 4]]) { c.strokeStyle = c.fillStyle = col; for (const p of World.LOTS) c.fillRect(w2(p.x - p.w) - e / 4, w2(p.z - p.d) - e / 4, 2 * p.w * mk + e / 2, 2 * p.d * mk + e / 2); for (const r of World.roads) { c.lineWidth = r.w * 2 * mk * .8 + e * .55; c.beginPath(); for (const p of r.pts) c.lineTo(w2(p.x), w2(p.z)); c.stroke(); } }
}
let mapBig = false; function bigMap() { mapBig = !mapBig; $('map').classList.toggle('big', mapBig); mv.width = mv.height = mapBig ? 1000 : 400; miniMap(); }
$('map').onclick = () => { bigMap(); $('map').blur(); };
function miniMap() {
  const n = mv.width, span = mapBig ? World.SIZE : 520, k = n / span, X = v => (v - (mapBig ? 0 : st.x)) * k + n / 2, Z = v => (v - (mapBig ? 0 : st.z)) * k + n / 2; mx.fillStyle = '#2a8fb5'; mx.fillRect(0, 0, n, n); const sw = span * mk; mx.drawImage(mapC, mapBig ? 0 : w2(st.x) - sw / 2, mapBig ? 0 : w2(st.z) - sw / 2, sw, sw, 0, 0, n, n);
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
const DT = 1 / 120; let acc = 0, T = 0, hudT = 0;
function tick(dt, I) {
  drive(dt, I); st.road = World.onRoad(st.x, st.z); scoring(dt);
  if (st.road && !st.air && st.spd > 4 && (clock * 2 | 0) !== ((clock - dt) * 2 | 0)) { const n = World.nearRoad(st.x, st.z); if (n && n.d < 8) st.lastRoad = { x: n.p.x, z: n.p.z, a: Math.atan2(n.p.tx, n.p.tz) + (n.p.tx * st.vx + n.p.tz * st.vz < 0 ? PI : 0) }; }
  if (st.y < -1) { reset('Chhapaak! Paani mein gaye'); thump(.6); }
  clock += dt;
}
function pose(dt) {
  const G = World.ground, sa = Math.sin(st.a), c = Math.cos(st.a), hf = G(st.x + sa * 1.4, st.z + c * 1.4), hb = G(st.x - sa * 1.4, st.z - c * 1.4), hl = G(st.x + c * .9, st.z - sa * .9), hr = G(st.x - c * .9, st.z + sa * .9), k = 1 - Math.exp(-dt * (st.air ? 2 : 16));
  st.pitch += ((st.air ? -.04 : -Math.atan(cl((hf - hb) / 2.8, -.8, .8))) - st.pitch) * k; st.roll += ((st.air ? 0 : Math.atan(cl((hl - hr) / 1.8, -.8, .8))) - st.roll) * k;
  look.g.position.set(st.x, st.y + .1, st.z); look.g.rotation.set(st.pitch, st.a, st.roll); const br = look.body.rotation; br.z += (cl(-st.w * st.spd * .0035, -.09, .09) - br.z) * (1 - Math.exp(-dt * 8)); br.x += ((st.boost ? -.035 : -st.gas * .012) - br.x) * (1 - Math.exp(-dt * 6));
  const vf = st.vx * sa + st.vz * c, turn = st.drifting ? cl(st.slip * .8, -.6, .6) : -st.steer * .45; look.wheels.forEach((w, i) => { w.children[0].rotation.x += (i > 1 && st.drifting ? st.spd * 1.5 : vf) / .36 * dt; if (i < 2) w.rotation.y += (turn - w.rotation.y) * (1 - Math.exp(-dt * 12)); }); look.tail.color.set(on('B') || st.hand ? '#ff5a5a' : '#c8102e');
}
function hud() {
  $('score').textContent = Math.round(score).toLocaleString('en-IN'); $('sub').textContent = `"?" ${save.got.length}/${SPOTS.length}`; $('kmh').textContent = Math.round(st.spd * 3.6); $('nos').firstElementChild.style.width = st.nos * 100 + '%';
  const d = chain * mult > 30; $('drift').hidden = !d; if (d) { $('dpts').textContent = Math.round(chain) + (mult > 1 ? ` x${mult}` : ''); $('dinfo').textContent = st.drifting ? `Drift ${Math.round(Math.abs(st.slip) * 57.3)}°` : 'Sambhal ke...'; }
  $('job').textContent = job ? `${job.j.n}: ${Math.ceil(job.t)}s, ${Math.round(job.pts + chain * mult)} / ${job.j.t.find(q => job.pts + chain * mult < q) || job.j.t[2]}` : ''; miniMap();
}
let slow = 0, seen = 0, shadowOff = 0;
function frame(ms) {
  requestAnimationFrame(frame); const raw = (ms - T) / 1000 || 0, dt = Math.min(.05, raw); T = ms;
  if (playing) {
    acc += dt; const I = readInput(); while (acc >= DT) { tick(DT, I); acc -= DT; } objects(dt); effects(dt); msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0;
    // a slow device gets a lower resolution first, then no shadows
    seen += raw; slow += raw > 1 / 38 ? raw : 0; if (seen > 2.5) { if (slow > seen * .6) { if (ratio > .8) { ratio = Math.max(.75, ratio * .8); fit(); } else if (!shadowOff) { shadowOff = 1; sun.castShadow = false; } } seen = slow = 0; }
    pose(dt); camera(dt); if ((hudT -= dt) < 0) { hudT = .06; hud(); }
  } else { pose(dt); if (!begun && !calm) { const a = clock += dt * .16; cam.position.set(st.x + Math.sin(a + 2.6) * 8.5, st.y + 2.6, st.z + Math.cos(a + 2.6) * 8.5); cam.lookAt(st.x, st.y + (cam.aspect < 1 ? .2 : .9), st.z); } }
  const t = ms / 1000 * .035; world.flyer.position.set(Math.cos(t) * 900, 230, Math.sin(t) * 900); world.flyer.rotation.set(0, -t, .15, 'YXZ'); world.mark.rotation.y += dt * .5;
  heaven.position.copy(cam.position); sun.target.position.set(st.x, st.y, st.z); sun.position.copy(sun.target.position).addScaledVector(sunDir, 200); sound(); gl.render(scene, cam);
}

// ---- start; a page update mid-drive puts the car back where it was
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ begun, score, x: st.x, z: st.z, a: st.a }));
function start(d) {
  pick($('paint'), PAINT, save.paint, i => { save.paint = i; look.paint.color.set(PAINT[i][1]); }, true); pick($('sky'), SKIES, save.sky, setSky);
  requestAnimationFrame(() => setTimeout(() => { setup(); if (d?.begun) { Object.assign(st, { x: d.x, z: d.z, a: d.a, y: World.ground(d.x, d.z) }); score = d.score || 0; snapCam(); } hud(); $('go').disabled = false; $('go').textContent = d?.begun ? 'Jaari rakho' : 'Chalo!'; if (location.hash === '#test') window.game = { st, save, JOBS, SPOTS, tick, objects, setSky, scene, gl, cam, traffic, get score() { return score; }, get chain() { return chain * mult; }, get job() { return job; }, put(x, z, a) { Object.assign(st, { x, z, a, y: World.ground(x, z), vx: 0, vz: 0, vy: 0, w: 0, air: 0, drifting: false }); snapCam(); }, view: camera, camMode: v => camMode = v }; requestAnimationFrame(frame); }, 30));
}
document.fonts.load('40px L').catch(() => 0).then(() => hot?.ready ? hot.ready(start) : start(hot?.data));
}
