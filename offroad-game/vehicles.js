// Vehicle models and the shared suspension physics. Local axes: +z forward, +y up, +x left.
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RUBBER = '#1d1c1f', STEEL = '#8b8d92', BLACK = '#26262a';

function wheelMesh(r, w, spokes, rim) {
  const b = new Build(), side = Math.PI / 2;
  if (spokes) {
    b.add(new THREE.TorusGeometry(r - w * .5, w * .5, 8, 22), RUBBER, 0, 0, 0, 0, side).add(new THREE.TorusGeometry(r - w * 1.1, .02, 5, 22), rim, 0, 0, 0, 0, side).cyl(.06, .06, .16, 8, rim, 0, 0, 0, 0, 0, side);
    for (let i = 0; i < 9; i++) b.cyl(.007, .007, (r - w) * 2, 4, '#c9ccd2', 0, 0, 0, i / 9 * Math.PI, 0, 0);
  } else {
    b.cyl(r, r, w, 20, RUBBER, 0, 0, 0, 0, 0, side).cyl(r * .62, r * .62, w + .03, 12, rim, 0, 0, 0, 0, 0, side).cyl(r * .2, r * .2, w + .07, 8, BLACK, 0, 0, 0, 0, 0, side);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; for (const s of [-1, 1]) b.box(.03, .1, .1, BLACK, s * (w / 2 + .012), Math.cos(a) * r * .42, Math.sin(a) * r * .42, a); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; b.box(w * .98, .045, .07, '#111013', 0, Math.cos(a) * r, Math.sin(a) * r, a); }
  }
  return b.mesh();
}

function person(shirt, sit) {
  const g = new THREE.Group(), skin = '#a86f47', legs = [], arms = [];
  g.add(new Build().box(.42, .56, .24, shirt, 0, 1.15).box(.4, .16, .24, '#2c3a55', 0, .84).ball(.14, skin, 0, 1.62).cyl(.06, .07, .12, 6, skin, 0, 1.47).mesh());
  const head = new Build().add(new THREE.SphereGeometry(.17, 10, 8, 0, 6.3, 0, 1.75), sit === 'bike' ? '#f2f2ee' : '#2a1a14', 0, 1.65, -.01);
  if (sit === 'bike') head.box(.26, .1, .08, '#22303a', 0, 1.62, .13).add(new THREE.TorusGeometry(.13, .05, 6, 12), '#f2f2ee', 0, 1.55, .03, 1.57);
  g.add(head.mesh());
  for (const s of [1, -1]) {
    const leg = new THREE.Group(); leg.position.set(s * .11, .84, 0);
    const shin = new THREE.Group(); shin.position.y = -.42;
    leg.add(new Build().box(.15, .44, .17, '#2c3a55', 0, -.21).mesh(), shin); shin.add(new Build().box(.13, .4, .14, '#2c3a55', 0, -.2).box(.14, .1, .28, '#3b2418', 0, -.4, .06).mesh()); g.add(leg); legs.push([leg, shin]);
    const arm = new THREE.Group(); arm.position.set(s * .27, 1.38, 0); arm.add(new Build().box(.11, .32, .13, shirt, 0, -.14).box(.09, .28, .1, skin, 0, -.42).mesh()); g.add(arm); arms.push(arm);
  }
  if (sit) { legs.forEach(([l, s], i) => { l.rotation.x = sit === 'bike' ? -1.15 : -1.45; l.rotation.z = (i ? -1 : 1) * (sit === 'bike' ? .3 : .05); s.rotation.x = sit === 'bike' ? 1.5 : 1.2; }); arms.forEach(a => a.rotation.x = -1.2); }
  g.userData = { legs, arms }; return g;
}

const lampOn = new THREE.MeshBasicMaterial({ color: '#fff3c4' }), tail = new THREE.MeshLambertMaterial({ color: '#d4211c', emissive: '#7a0906' });
const glass = new THREE.MeshPhongMaterial({ color: '#16303a', transparent: true, opacity: .42, shininess: 100, side: THREE.DoubleSide });

function profile(points, width, bevel = .04) {
  const s = new THREE.Shape(); points(s);
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g;
}

function makeThar(paint) {
  const g = new THREE.Group(), body = new THREE.Group(), FZ = 1.27, RZ = -1.2, WY = -.33, AR = .56;
  const pm = new THREE.MeshPhongMaterial({ color: paint, shininess: 70, specular: 0x553333 });
  const add = (geo, mat = pm) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; body.add(m); return m; };
  // One side profile: flat bonnet, upright cowl, square tub and both wheel arches.
  add(profile(s => { s.moveTo(-1.84, -.3); s.lineTo(RZ - AR, -.3); s.absarc(RZ, WY, AR, Math.PI, 0, true); s.lineTo(RZ + AR, -.42); s.lineTo(FZ - AR, -.42); s.absarc(FZ, WY, AR, Math.PI, 0, true); s.lineTo(1.86, -.2); s.lineTo(1.86, .27); s.lineTo(1.75, .33); s.lineTo(.62, .39); s.lineTo(.55, .37); s.lineTo(-1.84, .37); s.closePath(); }, 1.52));
  const b = new Build();
  // Flat black fenders, sills, bumpers
  for (const s of [1, -1]) {
    for (const z of [FZ, RZ]) b.box(.3, .07, .98, BLACK, s * .86, .27, z).box(.3, .07, .36, BLACK, s * .86, .13, z + .57, .9).box(.3, .07, .36, BLACK, s * .86, .13, z - .57, -.9);
    b.box(.2, .07, 1.25, BLACK, s * .86, -.44, .03);
    b.box(.03, .05, .3, '#dcdcdc', s * .785, .16, -.33).box(.012, .72, .02, '#4a0c14', s * .772, -.02, .5).box(.012, .72, .02, '#4a0c14', s * .772, -.02, -.52);
    b.box(.08, .16, .26, BLACK, s * .98, .5, .56);
  }
  b.box(1.72, .22, .2, BLACK, 0, -.3, 1.98).box(1.6, .2, .16, BLACK, 0, -.3, -1.93).box(.7, .1, .12, STEEL, 0, -.42, 2.02);
  b.box(1.02, .44, .05, BLACK, 0, .04, 1.89);
  b.box(.09, .03, .5, BLACK, .3, .39, 1.2).box(.09, .03, .5, BLACK, -.3, .39, 1.2);
  // Interior, dash and seats
  b.box(1.36, .06, 2.1, '#2f2b2b', 0, .36, -.75).box(1.36, .22, .22, BLACK, 0, .46, .5);
  for (const s of [.36, -.36]) b.box(.46, .14, .46, '#5b4030', s, .43, -.3).box(.46, .56, .12, '#5b4030', s, .72, -.56, -.12);
  b.add(new THREE.TorusGeometry(.17, .025, 6, 14), BLACK, -.36, .66, .26, -.4);
  // Pillars, hardtop and roof rack
  for (const s of [1, -1]) b.box(.07, .74, .08, BLACK, s * .72, .73, .5, -.16).box(.07, .72, .09, BLACK, s * .72, .73, -.62).box(.07, .72, .12, BLACK, s * .72, .73, -1.76).box(.07, .3, 1.1, BLACK, s * .73, .5, -1.2);
  b.box(1.52, .1, 2.3, BLACK, 0, 1.13, -.68).box(1.46, .06, .08, BLACK, 0, 1.08, .42);
  for (const s of [.6, 0, -.6]) b.box(.05, .05, 1.9, STEEL, s, 1.24, -.7);
  for (const z of [.1, -.7, -1.5]) b.box(1.3, .05, .05, STEEL, 0, 1.22, z);
  b.cyl(.13, .13, .5, 8, '#b7342b', .3, 1.38, -1.2, 0, 0, 1.57).box(.5, .22, .5, '#4d6b3a', -.3, 1.36, -.9);
  body.add(b.mesh());
  // Grille: painted bars over a black panel
  for (let i = 0; i < 7; i++) add(new THREE.BoxGeometry(.055, .4, .04).translate((i - 3) * .15, .04, 1.915));
  const pane = (w, h, x, y, z, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); body.add(m); };
  pane(1.4, .68, 0, .73, .51, -.16, 0); pane(1.38, .6, 0, .76, -1.8, 0, Math.PI); for (const s of [1, -1]) pane(1.05, .4, s * .74, .87, -1.2, 0, Math.PI / 2);
  for (const s of [1, -1]) {
    const L = new THREE.Mesh(new THREE.CylinderGeometry(.145, .145, .07, 16).rotateX(1.571), lampOn); L.position.set(s * .63, .08, 1.9); body.add(L);
    const T = new THREE.Mesh(new THREE.BoxGeometry(.13, .28, .05), tail); T.position.set(s * .68, .05, -1.89); body.add(T);
  }
  const spare = wheelMesh(.4, .24, false, STEEL); spare.rotation.y = Math.PI / 2; spare.position.set(0, .2, -2.02); body.add(spare);
  const driver = person('#f0ece0', 'car'); driver.position.set(-.36, -.38, -.32); body.add(driver);
  g.add(body);
  const wheels = [[.79, FZ], [-.79, FZ], [.79, RZ], [-.79, RZ]].map(() => { const h = new THREE.Group(), w = wheelMesh(.42, .29, false, '#c4c6ca'); h.add(w); g.add(h); return h; });
  return { g, body, wheels, driver, paint: pm };
}

function makeBike(paint) {
  const g = new THREE.Group(), body = new THREE.Group(), pivot = new THREE.Group();
  const pm = new THREE.MeshPhongMaterial({ color: paint, shininess: 80, specular: 0x444444 });
  const GY = -.64; pivot.position.y = GY; body.position.y = -GY; pivot.add(body); g.add(pivot);
  const tube = (B, a, b, r, c) => { const d = v3(...b).sub(v3(...a)), m = v3(...a).add(v3(...b)).multiplyScalar(.5), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize())); B.cyl(r, r, d.length(), 7, c, m.x, m.y, m.z, e.x, e.y, e.z); };
  const b = new Build();
  for (const s of [.09, -.09]) { tube(b, [s, .28, .42], [s, -.36, .2], .025, BLACK); tube(b, [s, -.36, .2], [s, -.36, -.2], .025, BLACK); tube(b, [s, .22, .38], [s, .2, -.8], .025, BLACK); tube(b, [s, -.3, -.15], [s, .18, -.72], .02, BLACK); tube(b, [s * 1.2, -.28, -.1], [s * 1.2, -.28, -.7], .035, STEEL); tube(b, [s * 1.4, -.24, -.62], [s * 1.4, .14, -.5], .03, '#c0392b'); }
  b.box(.26, .3, .36, '#4a4b50', 0, -.2, .02).cyl(.13, .14, .3, 12, '#9a9ca2', 0, .02, .1, .2);
  for (let i = 0; i < 5; i++) b.cyl(.17, .17, .018, 12, '#6b6d73', 0, -.08 + i * .055, .09 + i * .011, .2);
  b.cyl(.15, .15, .3, 14, STEEL, 0, -.22, -.02, 0, 0, 1.57);
  tube(b, [-.12, 0, .24], [-.15, -.34, .22], .028, '#b9bbc0'); tube(b, [-.15, -.34, .22], [-.17, -.3, -.35], .028, '#b9bbc0'); tube(b, [-.17, -.3, -.35], [-.2, -.12, -.95], .055, '#c9cbd0');
  b.box(.26, .09, .62, '#3d2519', 0, .28, -.4).box(.24, .07, .22, '#3d2519', 0, .32, -.68);
  b.box(.5, .025, .025, STEEL, 0, -.32, -.02).box(.3, .03, .32, BLACK, 0, .3, -.95);
  for (const s of [1, -1]) b.box(.16, .34, .42, '#5b5a4a', s * .27, .06, -.78).box(.165, .04, .43, STEEL, s * .27, .18, -.78);
  body.add(b.mesh());
  const tank = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12).scale(.85, .78, 1.45), pm); tank.position.set(0, .34, .12); tank.rotation.x = .12; tank.castShadow = true; body.add(tank);
  const rear = new THREE.Mesh(new THREE.TorusGeometry(.42, .07, 6, 14, 1.9).rotateY(Math.PI / 2).scale(1.1, 1, 1), pm); rear.position.set(0, -.28, -.7); rear.rotation.x = -.25; body.add(rear);
  // Steering head turns with the front wheel
  const fork = new THREE.Group(); fork.position.set(0, .3, .47); const f = new Build();
  for (const s of [.1, -.1]) tube(f, [s, .2, -.06], [s, -.56, .23], .024, STEEL);
  tube(f, [.38, .32, -.16], [.1, .24, -.05], .017, BLACK); tube(f, [-.38, .32, -.16], [-.1, .24, -.05], .017, BLACK); tube(f, [.1, .24, -.05], [-.1, .24, -.05], .017, BLACK);
  for (const s of [1, -1]) { f.cyl(.024, .024, .14, 7, '#111', s * .4, .325, -.17, 0, 0, 1.57); tube(f, [s * .26, .29, -.11], [s * .32, .47, -.1], .008, BLACK); f.cyl(.06, .06, .015, 10, STEEL, s * .32, .5, -.1, 1.57); }
  f.box(.28, .3, .03, '#22343c', 0, .34, .09, -.4); fork.add(f.mesh());
  const guard = new THREE.Mesh(new THREE.BoxGeometry(.14, .03, .5), pm); guard.position.set(0, -.12, .26); guard.rotation.x = .12; fork.add(guard);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.1, .08, .1, 14).rotateX(1.571), lampOn); lamp.position.set(0, .1, .12); fork.add(lamp); body.add(fork);
  const T = new THREE.Mesh(new THREE.BoxGeometry(.14, .07, .04), tail); T.position.set(0, .22, -1.13); body.add(T);
  const driver = person('#b5532d', 'bike'); driver.position.set(0, -.5, -.36); driver.rotation.x = .12; body.add(driver);
  const wheels = [0, 1].map(i => { const h = new THREE.Group(); h.add(wheelMesh(.36, i ? .13 : .11, true, '#d7d9dd')); pivot.add(h); return h; });
  return { g, body, pivot, fork, wheels, driver, paint: pm };
}

const SPECS = {
  thar: { label: 'Thar', make: makeThar, at: [[.79, 1.27], [-.79, 1.27], [.79, -1.2], [-.79, -1.2]], ay: -.1, L: .45, r: .42, sag: .18, I: v3(1.9, 2, .9), top: 36, acc: 7.4, steer: .58, box: [.85, -.3, 1.95, 1.05], circles: [[1.05, .98], [-1.05, .98]], upright: 1.5, mu: 1.05, drag: .0035 },
  bike: { label: 'Bike', make: makeBike, at: [[.32, .72], [-.32, .72], [.32, -.7], [-.32, -.7]], ay: -.05, L: .42, r: .36, sag: .13, I: v3(.75, .75, .6), top: 42, acc: 9.2, steer: .55, box: [.28, -.3, .85, .7], circles: [[.45, .42], [-.5, .42]], upright: 26, mu: 1.12, drag: .003 }
};
const GRAV = 11.5, GRIP = { road: 1, grass: .92, sand: .8, snow: .66 };
const _a = v3(), _n = v3(), _r = v3(), _pv = v3(), _f = v3(), _s = v3(), _F = v3(), _t = v3(), _up = v3(), _fw = v3(), _lf = v3(), _iq = new THREE.Quaternion(), _dq = new THREE.Quaternion();

class Vehicle {
  constructor(kind, paint, scene) {
    this.kind = kind; this.S = SPECS[kind]; this.m = this.S.make(paint); scene.add(this.m.g);
    this.p = v3(); this.v = v3(); this.q = new THREE.Quaternion(); this.w = v3();
    this.steer = 0; this.air = 0; this.ground = 0; this.spin = 0; this.lean = 0; this.slip = 0; this.jolt = 0; this.boost = 1;
    this.comp = [0, 0, 0, 0]; this.d = [0, 0, 0, 0]; this.contacts = [0, 1, 2, 3].map(() => ({ on: false, x: 0, z: 0, slip: 0 })); this.power = 1; this.grip = 0;
    this.k = GRAV / (4 * this.S.sag); this.c = .5 * Math.sqrt(this.k * 4) / 2.2;
  }
  place(x, z, heading) { this.p.set(x, heightAt(x, z) + .85, z); this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.q.setFromAxisAngle(_up.set(0, 1, 0), heading); this.air = 0; this.jolt = 0; }
  heading() { _fw.set(0, 0, 1).applyQuaternion(this.q); return Math.atan2(_fw.x, _fw.z); }
  speed() { _fw.set(0, 0, 1).applyQuaternion(this.q); return this.v.dot(_fw); }
  push(F, r) { this.v.addScaledVector(F, this.dt); _t.crossVectors(r, F); this.torque(_t); }
  torque(t) { t.applyQuaternion(_iq.copy(this.q).invert()); t.set(t.x / this.S.I.x, t.y / this.S.I.y, t.z / this.S.I.z).applyQuaternion(this.q); this.w.addScaledVector(t, this.dt); }

  // input: {gas -1..1, steer -1..1 (left positive), hand, boost, park}
  step(dt, input) {
    this.dt = dt; const S = this.S, p = this.p, v = this.v, w = this.w, sp = this.speed(), abs = Math.abs(sp);
    const lim = S.steer / (1 + (abs / 13) ** 1.6); this.steer += clamp(input.steer * lim - this.steer, -2.4 * dt, 2.4 * dt);
    const boosting = input.boost && this.boost > .02 && input.gas > 0; this.boosting = boosting;
    this.boost = clamp(this.boost + (boosting ? -dt / 3.2 : dt / 11), 0, 1);
    const surf = this.surf = surfaceAt(p.x, p.z), mu = (S.mu + this.grip) * GRIP[surf];
    v.y -= GRAV * dt;
    _up.set(0, 1, 0).applyQuaternion(this.q); _fw.set(0, 0, 1).applyQuaternion(this.q); const up = _up.clone(), fw = _fw.clone();
    let drive = 0, brake = 0;
    const top = S.top * (1 + (this.power - 1) * .5) * (boosting ? 1.22 : 1);
    if (input.gas > 0) { if (sp < -1) brake = 1; else drive = input.gas * S.acc * this.power * (boosting ? 1.6 : 1) * clamp((top - sp) / (top * .55), 0, 1); }
    else if (input.gas < 0) { if (sp > 1) brake = -input.gas; else drive = input.gas * S.acc * .55 * clamp((9 + sp) / 5, 0, 1); }
    else if (abs < 1.2 || input.park) brake = .6; else brake = .035;
    this.ground = 0; this.slip = 0;
    for (let i = 0; i < 4; i++) {
      const [ax, az] = S.at[i], c = this.contacts[i];
      _a.set(ax, S.ay, az).applyQuaternion(this.q).add(p); normalAt(_a.x, _a.z, _n);
      const un = up.dot(_n), full = S.L + S.r; let d = un > .25 ? (_a.y - heightAt(_a.x, _a.z)) * _n.y / un : full;
      const comp = full - d; c.on = comp > 0; this.d[i] = clamp(d, S.r * .75, full);
      if (!c.on) continue;
      this.ground++;
      _r.copy(_a).addScaledVector(up, -clamp(d, 0, full)).sub(p); c.x = _r.x + p.x; c.z = _r.z + p.z;
      _pv.crossVectors(w, _r).add(v); const vn = _pv.dot(_n);
      const over = Math.max(0, comp - S.L * .8), Nf = clamp(this.k * comp + over * 130 - vn * (this.c + (over > 0 ? 5 : 0)), 0, 45);
      const st = i < 2 ? this.steer : 0; _f.set(Math.sin(st), 0, Math.cos(st)).applyQuaternion(this.q); _f.addScaledVector(_n, -_f.dot(_n)).normalize(); _s.crossVectors(_n, _f);
      const vl = _pv.dot(_f), vs = _pv.dot(_s), hand = input.hand && i > 1, cap = mu * Nf;
      let Fl = drive / 4 - vl * brake * 9 * (hand ? 0 : 1) - (hand ? clamp(vl * 9, -cap * .75, cap * .75) : 0);
      if (surf === 'sand' || surf === 'snow') Fl -= vl * .035;
      let Fs = -vs * 11; const lat = cap * (hand ? .5 : 1); Fs = clamp(Fs, -lat, lat);
      Fl = clamp(Fl, -cap, cap); const tot = Math.hypot(Fl, Fs); if (tot > cap && tot > 0) { const k = cap / tot; Fl *= k; Fs *= k; }
      c.slip = Math.abs(vs) + (hand ? Math.abs(vl) * .5 : 0); this.slip = Math.max(this.slip, c.slip);
      this.push(_F.copy(_n).multiplyScalar(Nf), _r);
      _r.addScaledVector(up, .42); // apply grip above the contact patch so hard turns slide before they roll
      this.push(_F.copy(_f).multiplyScalar(Fl).addScaledVector(_s, Fs), _r);
    }
    // Chassis corners against the ground
    const [bx, by0, bz, by1] = S.box;
    for (let i = 0; i < 8; i++) {
      _a.set(i & 1 ? bx : -bx, i & 2 ? by1 : by0, (i & 4 ? bz : -bz) * (i & 2 ? .7 : 1)).applyQuaternion(this.q); const gy = heightAt(_a.x + p.x, _a.z + p.z), pen = gy - (_a.y + p.y);
      if (pen <= 0) continue;
      normalAt(_a.x + p.x, _a.z + p.z, _n); _pv.crossVectors(w, _a).add(v); const vn = _pv.dot(_n), Nf = clamp(pen * 90 - vn * 5, 0, 40);
      _pv.addScaledVector(_n, -vn); _F.copy(_n).multiplyScalar(Nf).addScaledVector(_pv, -Math.min(2, Nf * .5 / (_pv.length() + .1))); this.push(_F, _a);
      if (vn < -5) this.jolt = Math.max(this.jolt, -vn);
    }
    // Keep it shiny side up; in the air the player can pitch
    normalAt(p.x, p.z, _n); if (!this.ground) _n.set(0, 1, 0); else _n.lerp(_t.set(0, 1, 0), this.kind === 'bike' ? .25 : .1).normalize();
    _t.crossVectors(up, _n).multiplyScalar(S.upright * (this.ground ? 1 : .8)); this.torque(_t);
    if (!this.ground) { _lf.crossVectors(up, fw); _t.copy(_lf).multiplyScalar(input.gas * 1.5).addScaledVector(up, input.steer * 1.4); this.torque(_t); this.air += dt; } else if (this.ground > 1) { this.landed = this.air; this.air = 0; }
    w.multiplyScalar(1 - dt * (this.ground ? .9 : 1.1)); if (this.kind === 'bike') w.addScaledVector(up, -w.dot(up) * dt * .8).addScaledVector(fw, -w.dot(fw) * dt * 6);
    v.addScaledVector(v, -S.drag * v.length() * dt);
    // Water
    if (inLake(p.x, p.z) && p.y < WATER + .4) { const depth = WATER + .4 - p.y; v.multiplyScalar(1 - dt * clamp(depth * 2.2, 0, 3)); v.y += clamp(depth * 7, 0, 10) * dt; this.wet = depth; } else this.wet = 0;
    if (v.length() > 70) v.setLength(70); if (w.length() > 9) w.setLength(9);
    p.addScaledVector(v, dt);
    _dq.set(w.x * dt / 2, w.y * dt / 2, w.z * dt / 2, 0).multiply(this.q); this.q.set(this.q.x + _dq.x, this.q.y + _dq.y, this.q.z + _dq.z, this.q.w + _dq.w).normalize();
    const g = heightAt(p.x, p.z); if (p.y < g + .12) { p.y = g + .12; if (v.y < 0) v.y *= -.1; }
    this.spin += sp * dt / S.r;
  }
  collide(list) {
    const p = this.p; let hard = 0;
    for (const [cz, r] of this.S.circles) {
      _a.set(0, 0, cz).applyQuaternion(this.q);
      for (const c of list(p.x + _a.x, p.z + _a.z)) {
        if (c.owner === this || (c.top !== undefined && p.y > c.top)) continue;
        const h = hit(c, p.x + _a.x, p.z + _a.z, r); if (!h) continue;
        p.x += h.nx * h.pen; p.z += h.nz * h.pen;
        const cvx = c.vx || 0, cvz = c.vz || 0, vn = (this.v.x - cvx) * h.nx + (this.v.z - cvz) * h.nz;
        if (vn < 0) { this.v.x -= vn * 1.25 * h.nx; this.v.z -= vn * 1.25 * h.nz; this.w.y += clamp((_a.z * h.nx - _a.x * h.nz) * -vn * .22, -2.5, 2.5); hard = Math.max(hard, -vn); }
      }
    }
    if (hard) this.jolt = Math.max(this.jolt, hard); return hard;
  }
  draw(dt) {
    const m = this.m, S = this.S; m.g.position.copy(this.p); m.g.quaternion.copy(this.q);
    const y = i => S.ay - (this.d[i] - S.r);
    if (this.kind === 'thar') m.wheels.forEach((h, i) => { h.position.set(S.at[i][0], lerp(h.position.y, y(i), Math.min(1, dt * 25)), S.at[i][1]); h.rotation.y = i < 2 ? this.steer : 0; h.children[0].rotation.x = this.spin; });
    else {
      _lf.set(1, 0, 0).applyQuaternion(this.q); const roll = Math.asin(clamp(_lf.y, -1, 1)), turn = clamp(this.speed() * this.w.y / GRAV, -.85, .85);
      this.lean += (turn - this.lean) * Math.min(1, dt * 7); m.pivot.rotation.z = (this.ground ? -roll * .8 : 0) - this.lean;
      if (!m.driver.visible) m.pivot.rotation.z = -.2;
      const gy = -.64; [[0, .74], [2, -.7]].forEach(([i, z], k) => { const h = m.wheels[k]; h.position.set(0, lerp(h.position.y, (y(i) + y(i + 1)) / 2 - gy, Math.min(1, dt * 25)), z); h.rotation.y = k ? 0 : this.steer; h.children[0].rotation.x = this.spin; });
      m.fork.rotation.y = this.steer;
    }
  }
}
