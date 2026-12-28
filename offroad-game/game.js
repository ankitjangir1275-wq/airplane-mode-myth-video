// Game loop, camera, controls, missions, sound and HUD.
{
const $ = id => document.getElementById(id), view = $('view'), body = document.body;
const isTouch = matchMedia('(pointer: coarse)').matches; if (isTouch) body.classList.add('touch');
const TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const SAVE = 'dhool-offroad-1';
const save = Object.assign({ money: 0, kites: [], best: {}, engine: 0, tyres: 0, paint: { thar: '#b3202c', bike: '#1f7f8c' } }, (() => { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { return {}; } })());
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch {} };

let renderer, scene, camera, sun, hemi, sky, head, vehicles, me, active = null, mode = 'title', high = true;
let day = .17, camYaw = 0, camPitch = .28, orbit = 0, orbitP = 0, orbitT = 9, camView = 0, camPos = v3(), time = 0;
const keys = {}, trucks = [], animals = [], kites = [], dyn = [];

/* ---------- Setup ---------- */
function init() {
  renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 180, 1050); camera = new THREE.PerspectiveCamera(62, 1, .15, 2600);
  hemi = new THREE.HemisphereLight(0xcfe6ff, 0x9a7048, 1); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 10, far: 420 }); scene.add(sun, sun.target);
  head = new THREE.SpotLight(0xfff0c8, 0, 75, .55, .6, 1.1); scene.add(head, head.target);
  sky = new THREE.Mesh(new THREE.SphereGeometry(2200, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: v3() }, glow: { value: new THREE.Color() }, night: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,low,sun,glow;uniform float night;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5);}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(low,top,pow(y,.55));float s=max(dot(n,sun),0.);
      c+=glow*(pow(s,8.)*.35+pow(s,900.)*3.);c+=step(.9988,h(floor(n*420.)))*night*smoothstep(.02,.3,n.y);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }));
  sky.frustumCulled = false; scene.add(sky);
  buildHeights(); buildTerrain(scene); buildPlaces(scene); scatter(scene); buildGrass(); buildDust(); buildTracks(); buildLife();
  vehicles = { thar: new Vehicle('thar', save.paint.thar, scene), bike: new Vehicle('bike', save.paint.bike, scene) };
  vehicles.thar.place(-3, 118, -1.9); vehicles.bike.place(-2.6, 121.6, -1.75); vehicles.bike.m.driver.visible = vehicles.thar.m.driver.visible = false; applyUps();
  for (let i = 0; i < 240; i++) for (const k in vehicles) vehicles[k].step(1 / 120, idle);
  me = { p: v3(0, 0, 120), yaw: 0, vy: 0, m: person('#b5532d'), walk: 0, speed: 0 }; me.m.visible = false; scene.add(me.m);
  resize(); addEventListener('resize', resize);
}
function resize() {
  renderer.setPixelRatio(high ? Math.min(devicePixelRatio, 1.75) : Math.min(devicePixelRatio, 1) * .8);
  renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
function applyUps() { for (const k in vehicles) { vehicles[k].power = 1 + save.engine * .14; vehicles[k].grip = save.tyres * .09; } }

/* ---------- Grass, dust, tyre tracks ---------- */
let grass, grassCells = []; const GR = 46;
function buildGrass() {
  const g = new THREE.BufferGeometry(), P = [], C = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.cos(a) * .12, z = Math.sin(a) * .12, w = .05; P.push(x - w * Math.sin(a), 0, z + w * Math.cos(a), x + w * Math.sin(a), 0, z - w * Math.cos(a), x * 2.6, .42 + (i % 3) * .1, z * 2.6); C.push(.6, .6, .6, .6, .6, .6, 1.25, 1.25, 1.1); }
  for (let i = 0, n = P.length; i < n; i += 9) { P.push(...P.slice(i + 3, i + 6), ...P.slice(i, i + 3), ...P.slice(i + 6, i + 9)); C.push(...C.slice(i, i + 9)); } // both windings, so both faces keep the upward normal
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const n = isTouch ? 900 : 2600; grass = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), n); grass.frustumCulled = false; grass.receiveShadow = true;
  for (let i = 0; i < n; i++) { grassCells.push({ x: rnd() * GR * 2, z: rnd() * GR * 2, s: .6 + rnd() * .8, r: rnd() * 6, cx: 1e9, cz: 1e9 }); grass.setColorAt(i, new THREE.Color(1, 1, 1)); }
  scene.add(grass);
}
const tmpO = new THREE.Object3D(), tmpC = new THREE.Color();
function moveGrass(px, pz) {
  let ch = false; const W = GR * 2;
  grassCells.forEach((q, i) => {
    const x = q.x + Math.round((px - q.x) / W) * W, z = q.z + Math.round((pz - q.z) / W) * W; if (x === q.cx && z === q.cz) return;
    q.cx = x; q.cz = z; ch = true; const h = heightAt(x, z), b = biome(x, z), ok = roadDist(x, z) > 7 && h > WATER + 1 && b.mtn * h < 62 && rnd() > b.desert * .93 && Math.hypot(x - PLACES.village.x, z - PLACES.village.z) > 62;
    tmpO.position.set(x, h - .03, z); tmpO.rotation.y = q.r; tmpO.scale.setScalar(ok ? q.s : 0); tmpO.updateMatrix(); grass.setMatrixAt(i, tmpO.matrix);
    const c = b.desert > .5 ? [.62, .5, .2] : groundColor(x, z, h, 1); grass.setColorAt(i, tmpC.setRGB(c[0] ** 2 * 1.25, c[1] ** 2 * 1.3, c[2] ** 2));
  });
  if (ch) { grass.instanceMatrix.needsUpdate = true; grass.instanceColor.needsUpdate = true; }
}
let dust, dustN = 420, dustI = 0; const D = { p: new Float32Array(420 * 3), c: new Float32Array(420 * 4), s: new Float32Array(420), v: [], life: new Float32Array(420) };
function buildDust() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(D.p, 3)); g.setAttribute('tint', new THREE.BufferAttribute(D.c, 4)); g.setAttribute('size', new THREE.BufferAttribute(D.s, 1));
  for (let i = 0; i < dustN; i++) D.v.push(v3());
  dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 600 }, light: { value: 1 } },
    vertexShader: 'attribute vec4 tint;attribute float size;varying vec4 c;uniform float px;void main(){c=tint;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(size*px/max(-m.z,.5),260.);}',
    fragmentShader: 'varying vec4 c;uniform float light;void main(){float d=length(gl_PointCoord-.5)*2.;float a=c.a*smoothstep(1.,.15,d);if(a<.004)discard;gl_FragColor=vec4(c.rgb*light,a);\n#include <colorspace_fragment>\n}' }));
  dust.frustumCulled = false; scene.add(dust);
}
const DUSTC = { road: [.60, .38, .20], sand: [.80, .52, .27], grass: [.42, .33, .17], snow: [.9, .93, 1], water: [.75, .9, .92] };
function puff(x, y, z, vx, vy, vz, surf, size, a) { const i = dustI++ % dustN; D.p.set([x, y, z], i * 3); D.v[i].set(vx, vy, vz); D.c.set([...DUSTC[surf], a], i * 4); D.s[i] = size; D.life[i] = 1; }
function stepDust(dt) {
  for (let i = 0; i < dustN; i++) if (D.life[i] > 0) {
    D.life[i] -= dt * .85; const v = D.v[i]; v.multiplyScalar(1 - dt * 1.8); D.p[i * 3] += v.x * dt; D.p[i * 3 + 1] += v.y * dt; D.p[i * 3 + 2] += v.z * dt; D.s[i] += dt * 2.6; D.c[i * 4 + 3] *= 1 - dt * 1.7; if (D.life[i] <= 0) D.c[i * 4 + 3] = 0;
  }
  for (const k of ['position', 'tint', 'size']) dust.geometry.attributes[k].needsUpdate = true;
}
let tracks, trackI = 0; const TN = 1400, last = {};
function buildTracks() {
  const g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < TN; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 12), 3)); g.setIndex(idx);
  tracks = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x3a2110, transparent: true, opacity: .22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide })); tracks.frustumCulled = false; scene.add(tracks);
}
function track(id, x, z, w) {
  const l = last[id], y = heightAt(x, z) + .035; if (!l || Math.hypot(x - l.x, z - l.z) > 3) { last[id] = { x, z }; return; }
  const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d < .55) return;
  const ox = -dz / d * w, oz = dx / d * w, a = tracks.geometry.attributes.position, e = l.e || [l.x - ox, heightAt(l.x, l.z) + .035, l.z - oz, l.x + ox, heightAt(l.x, l.z) + .035, l.z + oz], n = [x - ox, heightAt(x - ox, z - oz) + .035, z - oz, x + ox, heightAt(x + ox, z + oz) + .035, z + oz];
  a.array.set([...e, ...n], (trackI++ % TN) * 12); a.needsUpdate = true; last[id] = { x, z, e: n };
}

/* ---------- Trucks, animals, kites, beacons ---------- */
let beam, goalRing, starts = [];
function buildLife() {
  const loop = ROADS[0].pts, paints = ['#d9432f', '#e39a1f', '#2a8f86', '#3566a8', '#b3406b'];
  for (let i = 0; i < 5; i++) {
    const b = new Build().box(2.3, 1.7, 1.7, paints[i], 0, 1.75, 2.5).box(2.1, .6, .05, '#22343c', 0, 2.1, 3.37).box(2.5, .5, 1.6, '#ffc42e', 0, 2.8, 2.5).box(2.4, 1.6, 4.6, paints[(i + 2) % 5], 0, 2, -.8).box(2.45, .22, 4.65, '#ffc42e', 0, 1.5, -.8).box(2.45, .22, 4.65, '#fff4d6', 0, 2.5, -.8).box(2.2, .3, 6.6, BLACK, 0, .85, .1).box(2.2, .35, .2, '#dcdcdc', 0, .8, 3.45);
    if (i % 2) b.ball(1.05, '#d8b878', 0, 2.9, -1.8).ball(1.1, '#caa665', .2, 2.9, -.3); 
    for (const z of [2.3, -1.7]) for (const s of [1, -1]) b.cyl(.55, .55, .4, 12, RUBBER, s, .55, z, 0, 0, 1.57).cyl(.25, .25, .43, 8, '#ffc42e', s, .55, z, 0, 0, 1.57);
    const m = b.mesh(); scene.add(m); const t = { m, s: (i + .5) / 5 * loop.length, dir: i % 2 ? 1 : -1, v: 9, c: [0, 1].map(() => ({ r: 1.35, x: 0, z: 0, top: 0 })) }; dyn.push(...t.c); trucks.push(t);
  }
  const mk = kind => {
    const g = new THREE.Group(), b = new Build(), legs = [], c = kind === 'camel' ? '#b98549' : ['#efe6d6', '#8a5a37', '#2f2824'][Math.floor(rnd() * 3)];
    if (kind === 'camel') b.ball(.62, c, 0, 1.75, 0, 0, 0, 0, .75, .72, 1.5).ball(.38, '#a97539', 0, 2.25, -.05, 0, 0, 0, .8, 1, 1).box(.9, .1, .9, '#c4392b', 0, 2.0, .05).cyl(.11, .17, 1.3, 7, c, 0, 2.15, 1.15, .55).box(.22, .25, .5, c, 0, 2.75, 1.6, .15).cyl(.03, .03, .7, 4, c, 0, 1.6, -1, .3);
    else b.box(.62, .72, 1.5, c, 0, 1.05).box(.3, .5, .4, c, 0, 1.4, .85, .5).box(.28, .32, .55, c, 0, 1.55, 1.15, .25).cyl(.02, .04, .35, 5, '#e9dcc0', .14, 1.82, 1, 0, 0, -.4).cyl(.02, .04, .35, 5, '#e9dcc0', -.14, 1.82, 1, 0, 0, .4).cyl(.02, .03, .8, 4, c, 0, .95, -.8, .1).ball(.25, c, 0, 1.45, .4);
    g.add(b.mesh()); const hgt = kind === 'camel' ? 1.4 : .75;
    for (const [x, z] of [[.22, .5], [-.22, .5], [.22, -.5], [-.22, -.5]]) { const l = new THREE.Group(); l.position.set(x, hgt, z); l.add(new Build().cyl(.09, .06, hgt, 5, c, 0, -hgt / 2).mesh()); g.add(l); legs.push(l); }
    return { g, legs };
  };
  const spots = [[-360, 60, 'camel', 4], [-650, 120, 'camel', 4], [-480, 330, 'camel', 3], [40, 150, 'cow', 3], [120, -40, 'cow', 4], [330, 120, 'cow', 3], [60, 560, 'cow', 4]];
  for (const [x, z, k, n] of spots) for (let i = 0; i < n; i++) { const a = mk(k), px = x + (rnd() - .5) * 26, pz = z + (rnd() - .5) * 26; scene.add(a.g); const o = { ...a, x: px, z: pz, hx: px, hz: pz, yaw: rnd() * 6, v: 0, t: rnd() * 5, ph: 0, kind: k, r: k === 'camel' ? .9 : .7, top: 1e9 }; animals.push(o); dyn.push(o); }
  // Kites to collect: fixed spots, so saved ones stay collected
  const at = [[24, 28], [-60, 90], [-310, 260], [-560, 90], [-600, 405], [-760, -70], [-498, -456], [-150, -250], [70, -200], [150, -752], [-100, -600], [265, -735], [360, -230], [600, -330], [820, -60], [560, 60], [262, 134], [795, 640], [330, 700], [-330, 600]];
  const cols = ['#e8532c', '#12b5a6', '#e23f7a', '#ffc42e'];
  at.forEach(([x, z], i) => { const sh = new THREE.Shape(); sh.moveTo(0, .9); sh.lineTo(.7, 0); sh.lineTo(0, -.9); sh.lineTo(-.7, 0); const m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: cols[i % 4], side: THREE.DoubleSide }))); m.add(new Build().box(.05, 1.8, .06, '#5b3a22').box(1.4, .05, .06, '#5b3a22').box(.3, .25, .04, '#fff4d6', 0, -1.1).box(.3, .25, .04, '#fff4d6', 0, -1.5).mesh()); m.position.set(x, heightAt(x, z) + 2.1, z); m.visible = !save.kites.includes(i); scene.add(m); kites.push({ m, i, x, z }); });
  const beamM = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const mkBeam = c => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 90, 14, 1, true).translate(0, 45, 0), beamM(c)), new THREE.Mesh(new THREE.TorusGeometry(6, .22, 8, 36).rotateX(1.571).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: c }))); scene.add(g); return g; };
  beam = mkBeam('#ffc42e'); beam.visible = false;
  for (const M of MISSIONS) { M.m = mkBeam('#12b5a6'); M.m.position.set(M.x, heightAt(M.x, M.z), M.z); }
}
const loopPt = f => { const p = ROADS[0].pts, i = ((f % (p.length - 1)) + p.length - 1) % (p.length - 1), a = p[Math.floor(i)], b = p[Math.floor(i) + 1], t = i % 1; return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), yaw: Math.atan2(b.x - a.x, b.z - a.z) }; };
function stepLife(dt) {
  const f = focus();
  for (const t of trucks) {
    const q0 = loopPt(t.s), ahead = Math.hypot(q0.x + Math.sin(q0.yaw) * 9 * t.dir - f.x, q0.z + Math.cos(q0.yaw) * 9 * t.dir - f.z) < 7;
    t.v += ((ahead ? 0 : 9) - t.v) * Math.min(1, dt * 2); t.s += t.dir * t.v * dt / 3;
    const q = loopPt(t.s), yaw = q.yaw + (t.dir < 0 ? Math.PI : 0), ox = Math.cos(yaw) * 2.3, oz = -Math.sin(yaw) * 2.3, x = q.x + ox, z = q.z + oz, sx = Math.sin(yaw), cz = Math.cos(yaw), y1 = heightAt(x + sx * 2.3, z + cz * 2.3), y2 = heightAt(x - sx * 1.7, z - cz * 1.7);
    t.m.position.set(x, (y1 + y2) / 2, z); t.m.rotation.set(-Math.atan2(y1 - y2, 4), yaw, 0, 'YXZ');
    t.c.forEach((c, i) => { const o = i ? -1.8 : 1.9; c.x = x + sx * o; c.z = z + cz * o; c.vx = sx * t.v; c.vz = cz * t.v; c.top = t.m.position.y + 3.4; });
  }
  for (const a of animals) {
    const dx = a.x - f.x, dz = a.z - f.z, d = Math.hypot(dx, dz); if (d > 260) continue;
    const fast = active && active.v.length() > 4, scared = d < (fast ? 17 : 0); a.t -= dt;
    if (scared) { a.v = 7.5; a.yaw += wrap(Math.atan2(dx, dz) - a.yaw) * Math.min(1, dt * 6); a.t = 2; }
    else if (a.t < 0) { a.t = 3 + Math.random() * 5; const far = Math.hypot(a.x - a.hx, a.z - a.hz) > 22; a.v = far || Math.random() < .5 ? 1 : 0; a.yaw = far ? Math.atan2(a.hx - a.x, a.hz - a.z) : a.yaw + (Math.random() - .5) * 2; }
    const nx = a.x + Math.sin(a.yaw) * a.v * dt, nz = a.z + Math.cos(a.yaw) * a.v * dt; let ok = !(inLake(nx, nz) && heightAt(nx, nz) < WATER + .5); for (const c of nearby(nx, nz)) if (hit(c, nx, nz, .8)) ok = false;
    if (ok) { a.x = nx; a.z = nz; } else a.yaw += dt * 4;
    a.ph += a.v * dt * 3.2; a.legs.forEach((l, i) => l.rotation.x = a.v ? Math.sin(a.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * .5 : 0); a.g.position.set(a.x, heightAt(a.x, a.z), a.z); a.g.rotation.y = a.yaw;
  }
  for (const k of kites) if (k.m.visible) {
    k.m.rotation.y = time * 1.6; k.m.position.y = heightAt(k.x, k.z) + 2.1 + Math.sin(time * 2 + k.i) * .25;
    if (Math.hypot(k.x - f.x, k.z - f.z) < 3.4 && Math.abs(k.m.position.y - f.y) < 5) { k.m.visible = false; save.kites.push(k.i); earn(150); chime([660, 880, 1100]); toast(save.kites.length === kites.length ? 'All 20 kites found!' : `Kite found: ${save.kites.length} of ${kites.length}`); }
  }
}

/* ---------- Missions ---------- */
const MISSIONS = [
  { id: 'rally', name: 'Desert rally', info: 'Follow the sand loop west, through every gate.', x: -24, z: 101, need: null, pay: 900, pace: 17, build: () => along(ROADS[0], 14, i => Math.hypot(ROADS[0].pts[i].x + 260, ROADS[0].pts[i].z + 330) < 6, 85) },
  { id: 'peak', name: 'Peak climb', info: 'Take the Thar up the mountain track to the summit.', x: 12, z: -318, need: 'thar', pay: 1000, pace: 9.5, build: () => along(ROADS[4], 8, null, 48) },
  { id: 'lake', name: 'Lake sprint', info: 'Race the bike around the far side of the lake.', x: 704, z: 270, dx: 30, need: 'bike', pay: 800, pace: 19, build: () => along(ROADS[2], 10, null, 65) },
  { id: 'chai', name: 'Chai delivery', info: 'Take hot chai to the old fort by any route. Crashes and hard landings spill it.', x: 440, z: 234, dx: -50, need: null, pay: 1200, limit: 150, build: () => [[PLACES.fort.x - 8, PLACES.fort.z]] },
  { id: 'air', name: 'Jump show', info: 'Collect 4 seconds of air time in 75 seconds.', x: -634, z: 334, dx: 90, dy: 4, need: null, pay: 900, limit: 75, target: 4, build: () => [] }
];
function along(road, from, stop, every) { const out = [], n = Math.round(every / 3); for (let i = from + n; i < road.pts.length; i++) { const end = stop ? stop(i) : i === road.pts.length - 1; if (end || (i - from) % n === 0) out.push([road.pts[i].x, road.pts[i].z]); if (end) break; } return out; }
let run = null;
function startMission(M) {
  const V = active; if (!V) return toast('Get in a vehicle first');
  if (M.need && V.kind !== M.need) return toast(`This one needs the ${SPECS[M.need].label}`);
  const pts = M.build(); let L = 0, a = [M.x, M.z]; for (const p of pts) { L += Math.hypot(p[0] - a[0], p[1] - a[1]); a = p; }
  run = { M, pts, i: 0, t: M.limit || Math.round(L / M.pace + 12), t0: 0, chai: 100, air: 0 }; run.t0 = run.t; toast(M.name + '. Go!'); chime([440, 440, 880]);
}
function endMission(win, why) {
  const M = run.M, left = run.t; let msg = why;
  if (win) { const pay = Math.round((M.pay * (M.id === 'chai' ? run.chai / 100 : 1) + left * 8) / 10) * 10, used = run.t0 - left; earn(pay); const old = save.best[M.id]; if (M.id !== 'air' && (!old || used < old)) save.best[M.id] = +used.toFixed(1); store(); msg = `${M.name} complete! +₹${pay}`; chime([523, 659, 784, 1046]); } else chime([300, 220]);
  toast(msg, 4); run = null; beam.visible = false;
}
function stepMission(dt) {
  if (!run) return; const V = active, M = run.M; run.t -= dt;
  if (V) {
    if (M.need && V.kind !== M.need) return endMission(false, 'Wrong vehicle. Mission over');
    if (M.id === 'chai' && V.jolt > 5) { const s = Math.round((V.jolt - 3) * 1.4); run.chai = Math.max(0, run.chai - s); toast(`Chai spilled: ${run.chai}% left`); if (run.chai <= 0) return endMission(false, 'All the chai spilled'); }
    if (M.target) { if (V.air > .25) run.air += dt; if (run.air >= M.target) return endMission(true); }
    const p = run.pts[run.i]; if (p && Math.hypot(p[0] - V.p.x, p[1] - V.p.z) < 9) { run.i++; chime([880, 1175]); if (run.i === run.pts.length) return endMission(true); }
  }
  if (run.t <= 0) endMission(false, 'Out of time');
}
function earn(n) { save.money += n; store(); }

/* ---------- Player actions ---------- */
const focus = () => active ? active.p : mode === 'title' ? vehicles.thar.p : me.p;
function enter() {
  if (active) {
    if (active.v.length() > 6) return toast('Slow down to get out');
    const h = active.heading(); let side = 1.9; const V = active; me.p.set(V.p.x - Math.cos(h) * side, 0, V.p.z + Math.sin(h) * side); me.p.y = heightAt(me.p.x, me.p.z); me.yaw = h; V.m.driver.visible = false; active = null; me.m.visible = true;
  } else { const V = nearest(); if (V) ride(V); else toast('No vehicle close by. Swap calls one to you'); }
}
function ride(V) { active = V; for (const k in vehicles) vehicles[k].m.driver.visible = vehicles[k] === V; me.m.visible = false; $('veh').textContent = V.S.label; }
function nearest() { let b = null, bd = 4; for (const k in vehicles) { const d = Math.hypot(vehicles[k].p.x - me.p.x, vehicles[k].p.z - me.p.z); if (d < bd) { b = vehicles[k]; bd = d; } } return b; }
function swap() {
  if (!active) { const V = vehicles.thar; if (nearest()) return ride(nearest()); V.place(me.p.x + Math.sin(me.yaw) * 4, me.p.z + Math.cos(me.yaw) * 4, me.yaw); return; }
  const A = active, B = A.kind === 'thar' ? vehicles.bike : vehicles.thar, h = A.heading(), p = A.p.clone(), v = A.v.clone(), bp = B.p.clone(), bh = B.heading();
  B.place(p.x, p.z, h); B.p.y = Math.max(B.p.y, p.y); B.v.copy(v); A.place(bp.x, bp.z, bh); ride(B); toast('Now on the ' + B.S.label);
}
function reset() {
  if (!active) return; const V = active; let x = V.p.x, z = V.p.z;
  if (V.wet > .5 || Math.max(Math.abs(x), Math.abs(z)) > 940) { let b = null, bd = 1e9; for (const r of ROADS) for (const q of r.pts) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } } x = b.x; z = b.z; }
  V.place(x, z, V.heading());
}
let prompt = null, still = 0;
function findPrompt() {
  prompt = null; const f = focus(), sp = active ? active.v.length() : 0, k = isTouch ? '' : ' (F)';
  if (Math.hypot(PLACES.pump.x + 6 - f.x, PLACES.pump.z - 6 - f.z) < 18 && sp < 5) prompt = { t: 'Open the garage' + k, f: () => sheet('garage') };
  else if (run) { if (still > 3) prompt = { t: 'Quit mission' + k, f: () => endMission(false, 'Mission cancelled') }; }
  else for (const M of MISSIONS) if (Math.hypot(M.x - f.x, M.z - f.z) < 8 && sp < 14) { const b = save.best[M.id]; prompt = { t: `Start ${M.name}${k}`, d: `${M.info}${b ? ` Best ${b} s.` : ''}`, f: () => startMission(M) }; }
  if (!prompt && !active && nearest()) prompt = { t: `Get on the ${nearest().S.label}`.replace('on the Thar', 'in the Thar') + (isTouch ? '' : ' (E)'), f: enter };
  const el = $('prompt'), key = prompt ? prompt.t + (prompt.d || '') : ''; if (el.dataset.k !== key) { el.dataset.k = key; el.hidden = !prompt; el.textContent = ''; if (prompt) { const b = document.createElement('b'); b.textContent = prompt.t; el.append(b); if (prompt.d) { const s = document.createElement('div'); s.style.fontWeight = 500; s.textContent = prompt.d; el.append(s); } } }
}

/* ---------- Input ---------- */
const MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hand', ShiftLeft: 'boost', ShiftRight: 'boost', KeyH: 'horn' };
const ACT = { enter, swap, reset, cam: () => { camView = (camView + 1) % 3; }, act: () => prompt && prompt.f(), pause: () => sheet('menu'), map: () => sheet('map') };
const KEYACT = { KeyE: 'enter', KeyV: 'swap', KeyR: 'reset', KeyC: 'cam', KeyF: 'act', Escape: 'pause', KeyP: 'pause', KeyM: 'map' };
addEventListener('keydown', e => {
  if (mode === 'title') return; if (mode !== 'play') { if (['Escape', 'KeyP', 'KeyM'].includes(e.code)) sheet(null); return; }
  if (MAP[e.code]) { keys[MAP[e.code]] = true; e.preventDefault(); if (document.activeElement !== body) document.activeElement?.blur?.(); } else if (KEYACT[e.code] && !e.repeat) { ACT[KEYACT[e.code]](); e.preventDefault(); }
});
addEventListener('keyup', e => { if (MAP[e.code]) keys[MAP[e.code]] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
for (const b of document.querySelectorAll('#touch button')) {
  const k = b.dataset.k, on = v => { if (k) { keys[k] = v; b.classList.toggle('held', v); } };
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} on(true); if (b.dataset.a) ACT[b.dataset.a](); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => on(false));
}
let drag = null;
view.addEventListener('pointerdown', e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { view.setPointerCapture(e.pointerId); } catch {} });
view.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; orbit -= (e.clientX - drag.x) * .006; orbitP = clamp(orbitP + (e.clientY - drag.y) * .004, -.35, .9); drag.x = e.clientX; drag.y = e.clientY; orbitT = 0; });
for (const ev of ['pointerup', 'pointercancel']) view.addEventListener(ev, () => { drag = null; });
view.addEventListener('contextmenu', e => e.preventDefault());
const padPrev = {};
function readInput() {
  const i = { gas: (keys.up ? 1 : 0) - (keys.down ? 1 : 0), steer: (keys.left ? 1 : 0) - (keys.right ? 1 : 0), hand: !!keys.hand, boost: !!keys.boost, horn: !!keys.horn };
  const g = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (g) {
    const ax = g.axes[0] || 0, b = n => g.buttons[n]?.value || 0; if (Math.abs(ax) > .15) i.steer = -ax; const t = b(7) - b(6); if (Math.abs(t) > .05) i.gas = t; i.hand ||= b(0) > .5; i.boost ||= b(1) > .5;
    for (const [n, a] of [[3, 'enter'], [2, 'act'], [4, 'swap'], [5, 'cam'], [8, 'reset'], [9, 'pause']]) { const d = b(n) > .5; if (d && !padPrev[n]) ACT[a](); padPrev[n] = d; }
  }
  return i;
}

/* ---------- On foot ---------- */
function walk(dt, i) {
  const f = i.gas, s = i.steer, mv = Math.min(1, Math.hypot(f, s)), sp = mv * (i.boost ? 8 : 4.2); me.speed += (sp - me.speed) * Math.min(1, dt * 10);
  if (mv > .1) { const want = camYaw + orbit + Math.atan2(s, f); me.yaw += wrap(want - me.yaw) * Math.min(1, dt * 10); }
  me.p.x += Math.sin(me.yaw) * me.speed * dt; me.p.z += Math.cos(me.yaw) * me.speed * dt;
  const push = c => { const h = hit(c, me.p.x, me.p.z, .35); if (h) { me.p.x += h.nx * h.pen; me.p.z += h.nz * h.pen; } };
  nearby(me.p.x, me.p.z).forEach(push); dyn.forEach(push); for (const k in vehicles) push({ x: vehicles[k].p.x, z: vehicles[k].p.z, hw: vehicles[k].S.box[0], hd: vehicles[k].S.box[2], a: vehicles[k].heading() });
  me.p.x = clamp(me.p.x, -955, 955); me.p.z = clamp(me.p.z, -955, 955);
  const g = Math.max(heightAt(me.p.x, me.p.z), inLake(me.p.x, me.p.z) ? WATER - 1.2 : -1e9); if (i.hand && me.p.y <= g + .05) me.vy = 5.2; me.vy -= 15 * dt; me.p.y += me.vy * dt; if (me.p.y < g || (me.vy <= 0 && me.p.y < g + .35)) { me.p.y = g; me.vy = 0; }
  me.walk += me.speed * dt * 2.3; const a = Math.min(1, me.speed / 4) * .75, S = Math.sin(me.walk), { legs, arms } = me.m.userData;
  legs.forEach(([l, sh], k) => { const q = k ? -S : S; l.rotation.x = q * a; sh.rotation.x = Math.max(0, -Math.cos(me.walk + (k ? Math.PI : 0))) * a * 1.2; }); arms.forEach((r, k) => { r.rotation.x = (k ? S : -S) * a; });
  me.m.position.copy(me.p); me.m.rotation.y = me.yaw;
}

/* ---------- Camera, sky ---------- */
const look = v3(), want = v3();
function stepCamera(dt) {
  if (mode === 'title') {
    const p = vehicles.thar.p, a = -1.9 + .75 + Math.sin(time * .12) * .3, wide = innerWidth > innerHeight; const R = wide ? 8.2 : 12; camera.position.set(p.x + .5 + Math.sin(a) * R, 0, p.z + 1.6 + Math.cos(a) * R); camera.position.y = heightAt(camera.position.x, camera.position.z) + 1.7; camera.lookAt(p.x + .5, p.y + .45, p.z + 1.6); camPos.copy(camera.position); camYaw = vehicles.thar.heading(); return;
  }
  orbitT += dt; const moving = active ? active.v.length() > 3 : me.speed > 1; if (orbitT > 1.6 && moving && !drag) { orbit *= 1 - Math.min(1, dt * 2.2); orbitP *= 1 - Math.min(1, dt * 2.2); }
  if (active) {
    const V = active, sp = V.v.length(), hd = V.heading(); let tgt = hd; if (sp > 5 && V.speed() > 0) tgt = hd + wrap(Math.atan2(V.v.x, V.v.z) - hd) * .45;
    camYaw += wrap(tgt - camYaw) * Math.min(1, dt * 4.2);
    if (camView === 2) { want.set(V.kind === 'thar' ? 0 : 0, V.kind === 'thar' ? .72 : .95, V.kind === 'thar' ? .75 : .35).applyQuaternion(V.q).add(V.p); camera.position.copy(want); look.set(Math.sin(orbit), -.07 - orbitP * .5, Math.cos(orbit)).applyQuaternion(V.q).add(want); camera.up.set(0, 1, 0); camera.lookAt(look); camPos.copy(camera.position); }
    else {
      const base = V.kind === 'thar' ? 6.4 : 4.9, R = (camView ? base * 1.8 : base) + sp * .035, pt = clamp((camView ? .34 : .24) + orbitP, -.05, 1.3), y = camYaw + orbit;
      want.set(V.p.x - Math.sin(y) * Math.cos(pt) * R, V.p.y + .9 + Math.sin(pt) * R, V.p.z - Math.cos(y) * Math.cos(pt) * R); placeCam(want, dt, 22); camera.lookAt(V.p.x, V.p.y + (V.kind === 'thar' ? .95 : .75), V.p.z);
    }
    const fov = 62 + clamp(sp - 8, 0, 30) * .45 + (V.boosting ? 7 : 0); camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
  } else {
    if (me.speed > .5) camYaw += wrap(me.yaw - camYaw - orbit) * Math.min(1, dt * (keys.down ? 0 : .9));
    const R = 4.4, pt = clamp(.22 + orbitP, -.05, 1.3), y = camYaw + orbit; want.set(me.p.x - Math.sin(y) * Math.cos(pt) * R, me.p.y + 1.4 + Math.sin(pt) * R, me.p.z - Math.cos(y) * Math.cos(pt) * R); placeCam(want, dt, 14); camera.lookAt(me.p.x, me.p.y + 1.4, me.p.z); if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); }
  }
}
function placeCam(w, dt, k) { if (camPos.distanceTo(w) > 40) camPos.copy(w); camPos.lerp(w, 1 - Math.exp(-dt * k)); camPos.y = Math.max(camPos.y, heightAt(camPos.x, camPos.z) + .5, inLake(camPos.x, camPos.z) ? WATER + .4 : -1e9); camera.position.copy(camPos); }

const SKY = [ // sun height, top, horizon, light colour, light power, ambient
  [-.35, '#0a1330', '#1c2a4e', '#8fa8e8', .5, 1.9], [-.06, '#27336b', '#c26a4e', '#ff9a5a', .5, 1.4], [.14, '#4b86c4', '#f7bd82', '#ffbe78', 2.3, 1.15], [.5, '#3f8fd6', '#dcd9c0', '#fff0d2', 3.1, 1.35], [1, '#2f7fd0', '#d5e3e0', '#fff8e8', 3.3, 1.45]].map(r => [r[0], new THREE.Color(r[1]), new THREE.Color(r[2]), new THREE.Color(r[3]), r[4], r[5]]);
const sd = v3();
function stepSky(dt) {
  if (mode !== 'title') day = (day + dt / 720) % 1; const a = day * TAU, e = Math.sin(a) * .85 + .08; sd.set(Math.cos(a), e, .42).normalize();
  let i = 0; while (i < SKY.length - 2 && sd.y > SKY[i + 1][0]) i++; const A = SKY[i], B = SKY[i + 1], t = clamp((sd.y - A[0]) / (B[0] - A[0]), 0, 1), u = sky.material.uniforms;
  u.top.value.lerpColors(A[1], B[1], t); u.low.value.lerpColors(A[2], B[2], t); u.glow.value.lerpColors(A[3], B[3], t); u.sun.value.copy(sd); u.night.value = smooth(.02, -.25, sd.y); if (sd.y < -.1) u.glow.value.multiplyScalar(0);
  scene.fog.color.copy(u.low.value); sun.color.lerpColors(A[3], B[3], t); hemi.intensity = lerp(A[5], B[5], t); hemi.color.copy(u.top.value).lerp(tmpC.set('#ffffff'), .55);
  let p = lerp(A[4], B[4], t); const L = sd.clone(); if (sd.y < .06) { p *= smooth(-.06, .06, sd.y); if (sd.y < -.06) { L.set(-sd.x, .7, .4).normalize(); p = 1.1 * smooth(-.06, -.2, sd.y); } else L.y = Math.max(L.y, .06); } sun.intensity = p;
  const f = focus(), snap = 110 / 2048; sun.target.position.set(Math.round(f.x / snap) * snap, f.y, Math.round(f.z / snap) * snap); sun.position.copy(sun.target.position).addScaledVector(L, 200); sky.position.copy(camera.position);
  const dark = smooth(.16, -.02, sd.y); head.intensity = active ? dark * 160 : 0; dust.material.uniforms.light.value = .25 + .75 * (1 - dark);
  if (active) { const V = active; head.position.set(0, .35, 1.6).applyQuaternion(V.q).add(V.p); head.target.position.set(0, -1.2, 16).applyQuaternion(V.q).add(V.p); head.target.updateMatrixWorld(); }
}

/* ---------- Sound ---------- */
let AC, snd = true, A = {};
function initSound() {
  if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  A.master = AC.createGain(); A.master.gain.value = .5; A.master.connect(AC.destination);
  A.eg = AC.createGain(); A.eg.gain.value = 0; A.lp = AC.createBiquadFilter(); A.lp.type = 'lowpass'; A.lp.frequency.value = 400; A.lp.connect(A.eg); A.eg.connect(A.master);
  A.o = [['sawtooth', 1, .3], ['square', .5, .3], ['sawtooth', 1.51, .1]].map(([t, m, g]) => { const o = AC.createOscillator(), q = AC.createGain(); o.type = t; q.gain.value = g; o.connect(q); q.connect(A.lp); o.start(); return [o, m]; });
  A.am = AC.createOscillator(); A.amg = AC.createGain(); A.amg.gain.value = 0; A.am.connect(A.amg); A.amg.connect(A.eg.gain); A.am.start();
  const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = (type, f) => { const s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; s.loop = true; q.type = type; q.frequency.value = f; g.gain.value = 0; s.connect(q); q.connect(g); g.connect(A.master); s.start(); return g; };
  A.dirt = n('bandpass', 700); A.wind = n('lowpass', 420); A.horn = AC.createGain(); A.horn.gain.value = 0; A.horn.connect(A.master); for (const f of [392, 494]) { const o = AC.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(A.horn); o.start(); }
}
const setG = (g, v, t = .06) => g.setTargetAtTime(v, AC.currentTime, t);
function stepSound(inp) {
  if (!AC) return; const on = mode === 'play', V = active; setG(A.master.gain, snd ? .5 : 0);
  if (V && on) {
    const s = Math.abs(V.speed()), bike = V.kind === 'bike', G = bike ? 9 : 10.5, gear = Math.min(4, Math.floor(s / G)), rev = clamp((s - gear * G) / G * .65 + (gear ? .35 : 0) + (V.ground ? 0 : .3 * Math.max(0, inp.gas)), 0, 1.2), f = (bike ? 46 : 38) + rev * (bike ? 105 : 78);
    for (const [o, m] of A.o) setG(o.frequency, f * m); setG(A.am.frequency, f / (bike ? 4 : 2)); setG(A.amg.gain, bike ? .07 : .03); setG(A.lp.frequency, 260 + rev * 700 + Math.abs(inp.gas) * 500); setG(A.eg.gain, .13 + Math.abs(inp.gas) * .13); setG(A.dirt.gain, V.ground ? clamp(s * .004 + V.slip * .025, 0, .28) : 0); setG(A.wind.gain, clamp(s * .006, 0, .22)); setG(A.horn.gain, inp.horn ? .1 : 0, .01);
  } else { setG(A.eg.gain, 0); setG(A.amg.gain, 0); setG(A.dirt.gain, 0); setG(A.horn.gain, 0); setG(A.wind.gain, on ? .035 : 0); }
}
function chime(fs) { if (!AC || !snd) return; fs.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * .1; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(g); g.connect(A.master); o.start(t); o.stop(t + .4); }); }
function thud(v) { if (!AC || !snd) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(32, t + .2); g.gain.setValueAtTime(clamp(v * .06, .1, .8), t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g); g.connect(A.master); o.start(); o.stop(t + .3); }

/* ---------- HUD ---------- */
let toastT = 0; function toast(s, d = 2.4) { const e = $('toast'); e.textContent = s; e.classList.add('on'); toastT = d; }
const target = () => run ? run.pts[run.i] : null, mx = $('mini').getContext('2d');
function dot(c, x, y, r, col) { c.fillStyle = col; c.strokeStyle = '#3f0a16'; c.lineWidth = r * .45; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.fill(); }
function drawMini() {
  const f = focus(), S = 300, z = 300 / 420, rot = camYaw + orbit; mx.setTransform(1, 0, 0, 1, 0, 0); mx.fillStyle = '#6d5a3a'; mx.fillRect(0, 0, S, S); mx.translate(S / 2, S / 2); mx.rotate(rot + Math.PI); mx.scale(z, z);
  mx.drawImage(mapCanvas, -HALF - f.x, -HALF - f.z, SIZE, SIZE);
  const mark = (x, zz, c, r, clampIt) => { let dx = x - f.x, dz = zz - f.z; const d = Math.hypot(dx, dz), R = 185; if (d > R) { if (!clampIt) return; dx *= R / d; dz *= R / d; } dot(mx, dx, dz, r, c); };
  for (const k of kites) if (k.m.visible) mark(k.x, k.z, '#e23f7a', 7); for (const t of trucks) mark(t.m.position.x, t.m.position.z, '#fff4d6', 6);
  if (!run) for (const M of MISSIONS) mark(M.x, M.z, '#12b5a6', 11, true); mark(PLACES.pump.x, PLACES.pump.z, '#ff8a2a', 11, true);
  for (const k in vehicles) if (vehicles[k] !== active) mark(vehicles[k].p.x, vehicles[k].p.z, '#e8322c', 9, true); const t = target(); if (t) mark(t[0], t[1], '#ffc42e', 15, true);
  mx.setTransform(1, 0, 0, 1, S / 2, S / 2); mx.rotate(rot - (active ? active.heading() : me.yaw)); mx.fillStyle = '#fff'; mx.strokeStyle = '#3f0a16'; mx.lineWidth = 4; mx.beginPath(); mx.moveTo(0, -17); mx.lineTo(12, 13); mx.lineTo(0, 6); mx.lineTo(-12, 13); mx.closePath(); mx.stroke(); mx.fill();
}
function drawBig() {
  const c = $('bigmap').getContext('2d'); c.drawImage(mapCanvas, 0, 0, 1000, 1000); const X = v => (v + HALF) / SIZE * 1000; c.font = '700 27px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
  const label = (s, x, y) => { c.lineWidth = 7; c.strokeStyle = '#3f0a16'; c.strokeText(s, x, y); c.fillStyle = '#fff4d6'; c.fillText(s, x, y); };
  for (const k of kites) if (k.m.visible) dot(c, X(k.x), X(k.z), 7, '#e23f7a');
  for (const p of Object.values(PLACES)) label(p.name, X(p.x), X(p.z) + (p.below ? 34 : -20)); for (const M of MISSIONS) { dot(c, X(M.x), X(M.z), 11, '#12b5a6'); label(M.name, X(M.x) + (M.dx || 0), X(M.z) + (M.dy || 36)); }
  dot(c, X(PLACES.pump.x), X(PLACES.pump.z), 11, '#ff8a2a'); const t = target(); if (t) dot(c, X(t[0]), X(t[1]), 15, '#ffc42e');
  const f = focus(); c.save(); c.translate(X(f.x), X(f.z)); c.rotate(Math.PI - (active ? active.heading() : me.yaw)); c.fillStyle = '#fff'; c.strokeStyle = '#3f0a16'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -22); c.lineTo(15, 16); c.lineTo(0, 8); c.lineTo(-15, 16); c.closePath(); c.stroke(); c.fill(); c.restore();
}
const put = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function hud(dt) {
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  put('money', '₹' + save.money.toLocaleString('en-IN')); put('kites', `Kites ${save.kites.length} / ${kites.length}`); $('speedo').hidden = !active;
  if (active) { put('kmh', String(Math.round(active.v.length() * 3.6))); $('boost').firstElementChild.style.transform = `scaleX(${active.boost})`; }
  $('goal').hidden = !run; const t = target(); $('arrow').hidden = !t; beam.visible = !!t;
  for (const M of MISSIONS) M.m.visible = !run && Math.hypot(M.x - focus().x, M.z - focus().z) < 700, M.m.children[0].visible = Math.hypot(M.x - focus().x, M.z - focus().z) > 16;
  if (run) { const s = Math.max(0, run.t); put('goalname', run.M.name); put('goaltime', `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`); put('goalinfo', run.M.id === 'chai' ? `Chai left: ${run.chai}%` : run.M.target ? `Air: ${run.air.toFixed(1)} of ${run.M.target} s` : `Gate ${run.i + 1} of ${run.pts.length}`); }
  if (t) { const f = focus(), dx = t[0] - f.x, dz = t[1] - f.z; beam.position.set(t[0], heightAt(t[0], t[1]), t[1]); $('arrow').firstElementChild.style.transform = `rotate(${-wrap(Math.atan2(dx, dz) - camYaw - orbit)}rad)`; put('dist', Math.round(Math.hypot(dx, dz)) + ' m'); }
  findPrompt(); drawMini();
}

/* ---------- Sheets ---------- */
function sheet(id) { for (const s of ['menu', 'garage', 'map']) $(s).hidden = s !== id; mode = id ? 'paused' : 'play'; for (const k in keys) keys[k] = false; if (id === 'garage') garage(); if (id === 'map') drawBig(); if (id) $(id).querySelector('button.main').focus({ preventScroll: true }); }
$('keys').innerHTML = [['W A S D or arrows', 'Drive, steer, walk'], ['Shift', 'Boost, or run on foot'], ['Space', 'Handbrake, or jump on foot'], ['E', 'Get in or out'], ['V', 'Swap Thar and bike'], ['F', 'Start mission, open garage'], ['C / drag', 'Change view, look around'], ['R', 'Turn upright'], ['M', 'Map'], ['H', 'Horn'], ['Gamepad', 'Triggers and left stick']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
$('pausebtn').onclick = () => sheet('menu'); $('resume').onclick = $('gclose').onclick = $('mapclose').onclick = () => sheet(null); $('prompt').onclick = () => prompt && prompt.f(); $('mini').style.pointerEvents = 'auto'; $('mini').onclick = () => sheet('map');
$('sound').onclick = () => { snd = !snd; put('sound', 'Sound: ' + (snd ? 'on' : 'off')); };
function setGfx(h) { high = h; put('gfx', 'Graphics: ' + (h ? 'high' : 'low')); sun.castShadow = h; resize(); }
$('gfx').onclick = () => { autoG = false; setGfx(!high); };
const PAINTS = ['#b3202c', '#1f7f8c', '#e0a11b', '#23262b', '#e9e4d6', '#3b5a34', '#2c4f9e', '#d0561f'], PNAMES = ['Red', 'Teal', 'Yellow', 'Black', 'White', 'Green', 'Blue', 'Orange'];
let lastRide = 'thar';
function garage() {
  const V = active || vehicles[lastRide], k = V.kind; put('gmoney', `You have ₹${save.money.toLocaleString('en-IN')}`); put('gveh', V.S.label);
  $('paints').replaceChildren(...PAINTS.map((c, i) => { const b = document.createElement('button'); b.style.background = c; b.ariaLabel = PNAMES[i]; b.className = save.paint[k] === c ? 'on' : ''; b.onclick = () => { save.paint[k] = c; V.m.paint.color.set(c); store(); garage(); }; return b; }));
  $('ups').replaceChildren(...[['engine', 'Engine', 'Faster and stronger on climbs'], ['tyres', 'Tyres', 'More grip on sand and snow']].map(([id, n, d]) => { const r = document.createElement('div'), t = document.createElement('span'), b = document.createElement('button'), lv = save[id], cost = 800 * (lv + 1); r.className = 'up'; t.textContent = `${n}, level ${lv} of 4. ${d}.`; b.textContent = lv >= 4 ? 'Maxed' : `Buy ₹${cost.toLocaleString('en-IN')}`; b.disabled = lv >= 4 || save.money < cost; b.onclick = () => { save.money -= cost; save[id]++; applyUps(); store(); chime([523, 784]); garage(); }; r.append(t, b); return r; }));
}

/* ---------- Loop ---------- */
let prev = 0, acc = 0, slow = 0, autoG = true, topAir = 0; const H1 = 1 / 120, idle = { gas: 0, steer: 0, park: true };
const list = V => (x, z) => [...nearby(x, z), ...dyn.filter(c => Math.abs(c.x - x) < 6 && Math.abs(c.z - z) < 6), ...Object.values(vehicles).filter(o => o !== V && Math.abs(o.p.x - x) < 6 && Math.abs(o.p.z - z) < 6).map(o => ({ x: o.p.x, z: o.p.z, hw: o.S.box[0], hd: o.S.box[2], a: o.heading() }))];
function play(dt) {
  const inp = readInput(); if (mode !== 'play') return inp; time += dt; acc = Math.min(acc + dt, .1);
  while (acc >= H1) { acc -= H1; for (const k in vehicles) { const V = vehicles[k]; if (V !== active && V.v.lengthSq() < .01 && V.ground > 2) continue; V.step(H1, V === active ? inp : idle); if (Math.round(acc / H1) % 2 === 0) V.collide(list(V)); } }
  if (active) {
    const V = active, sp = V.v.length(); lastRide = V.kind; if (V.jolt > 3) thud(V.jolt);
    if (V.air > .15) topAir = V.air; else if (topAir) { if (topAir > .9) { const r = Math.round(topAir * 4) * 10; earn(r); if (!run || run.M.target) toast(`${topAir.toFixed(1)} s of air! +₹${r}`); } topAir = 0; }
    V.contacts.forEach((c, i) => { if (!c.on) { delete last[V.kind + i]; return; } const bike = V.kind === 'bike'; if (bike && i % 2) return; let x = c.x, z = c.z; if (bike) { x = (x + V.contacts[i + 1].x) / 2; z = (z + V.contacts[i + 1].z) / 2; } track(V.kind + i, x, z, bike ? .06 : .14); const rate = (V.surf === 'grass' ? .35 : 1) * clamp((sp - 3) * .035 + c.slip * .07 + (V.boosting ? .3 : 0), 0, .9); if (i > 1) for (let n = Math.floor(rate * dt * 60 + Math.random()); n > 0; n--) puff(x + (Math.random() - .5) * .3, heightAt(x, z) + .2, z + (Math.random() - .5) * .3, V.v.x * .25 + Math.random() - .5, .7 + Math.random() * 1.3, V.v.z * .25 + Math.random() - .5, V.surf, .8 + sp * .025, .5); });
    if (V.wet > .1 && sp > 2) puff(V.p.x, WATER + .2, V.p.z, (Math.random() - .5) * 5, 3 + Math.random() * 2, (Math.random() - .5) * 5, 'water', .5, .5);
    if (V.wet > 1.7) { toast('Too deep! Back to the road'); reset(); }
    if (Math.max(Math.abs(V.p.x), Math.abs(V.p.z)) > 965) { toast('End of the map'); reset(); }
    if (!Number.isFinite(V.p.x + V.p.y + V.q.w)) V.place(0, 90, 0);
  } else walk(dt, inp);
  still = active && active.v.length() < .6 ? still + dt : 0; stepMission(dt); if (active) active.jolt = 0; stepLife(dt); return inp;
}
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - prev) / 1000 || .016); prev = t; if (mode === 'title') { time += dt; }
  const inp = play(dt); for (const k in vehicles) vehicles[k].draw(dt); stepCamera(dt); stepSky(dt); if (mode === 'play') { stepDust(dt); hud(dt); } stepSound(inp);
  const f = focus(); moveGrass(f.x, f.z); for (const s of sectors) s.m.visible = Math.hypot(s.x - f.x, s.z - f.z) < (s.small ? 400 : high ? 900 : 560); dust.material.uniforms.px.value = renderer.domElement.height * .9;
  if (autoG && high && mode === 'play') { slow = dt > .034 ? slow + dt : Math.max(0, slow - dt * 2); if (slow > 5) { autoG = false; setGfx(false); } }
  renderer.render(scene, camera);
}
function begin(kind) { initSound(); AC?.resume?.(); body.classList.remove('title'); mode = 'play'; ride(vehicles[kind]); toast(isTouch ? 'Explore! Teal lights are missions' : 'Explore! Teal lights are missions. Esc shows the controls', 5); }
$('goThar').onclick = () => begin('thar'); $('goBike').onclick = () => begin('bike');

function boot(old) {
  if (!window.THREE) { put('load', 'The 3D library could not load. Check your connection and reload.'); return; }
  try { init(); } catch (e) { console.error(e); put('load', 'This device could not start 3D graphics (WebGL).'); return; }
  $('load').hidden = true; $('choose').hidden = false;
  if (old && old.kind) { begin(old.kind); active.place(old.x, old.z, old.h); day = old.day; }
  window.game = { vehicles, get active() { return active; }, get run() { return run; }, get mode() { return mode; }, ACT, tick: play, keys, startMission, MISSIONS, begin, me, set day(v) { day = v; } };
  requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => active ? { kind: active.kind, x: active.p.x, z: active.p.z, h: active.heading(), day } : {});
const start = d => setTimeout(() => boot(d), 60);
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(null);
}
