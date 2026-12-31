// Life on the streets: traffic that drives endless loops (so that no car ever disappears), signals, and people on foot.
const Life = (() => {
const PI = Math.PI, { cl, lp, CITY } = World;
let R0 = 5; const R = () => (R0 = (R0 * 16807) % 2147483647) / 2147483647;
// a closed line with a point every 3 m. Each point knows its direction and how sharply the line turns there
function loop(P) {
  const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3)); for (let k = 0; k < n; k++) o.push([lp(a[0], b[0], k / n), lp(a[1], b[1], k / n)]); }
  const n = o.length, pts = o.map((p, i) => { const a = o[(i + n - 1) % n], b = o[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: p[0], z: p[1], tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l, bend: 0 }; }); let len = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % n], w = pts[(i + 3) % n]; p.s = len; len += Math.hypot(q.x - p.x, q.z - p.z); p.bend = Math.abs(p.tx * w.tz - p.tz * w.tx) + (p.tx * w.tx + p.tz * w.tz < 0 ? 1 : 0); }); return { pts, len };
}
// left lane of a line, travelled forwards (keep left, as in India). o is the distance from the middle
const left = (pts, o) => pts.map(p => [p.x + p.tz * o, p.z - p.tx * o]), back = pts => [...pts].reverse().map(p => ({ ...p, tx: -p.tx, tz: -p.tz }));
// there, turn round, and back again
function shuttle(r, o, cut0 = 0, cut1 = 0) { const p = r.pts.slice(cut0, r.pts.length - cut1), a = p[0], b = p[p.length - 1], arc = (c, dx, dz) => Array.from({ length: 5 }, (_, i) => { const t = (i + 1) / 6 * PI, u = Math.cos(t) * o, v = Math.sin(t) * o; return [c.x + dz * u + dx * v, c.z - dx * u + dz * v]; }); return loop([...left(p, o), ...arc(b, b.tx, b.tz), ...left(back(p), o), ...arc(a, -a.tx, -a.tz)]); }
// round a rectangle of city streets
function block(i0, i1, j0, j1, cw) { const x0 = CITY.xs[i0], x1 = CITY.xs[i1], z0 = CITY.zs[j0], z1 = CITY.zs[j1], o = cw ? 2.7 : -2.7, q = cw ? 7 : 10, c = [[x0 - o, z0 - o], [x1 + o, z0 - o], [x1 + o, z1 + o], [x0 - o, z1 + o]], P = []; for (let k = 0; k < 4; k++) { const a = c[(k + 3) % 4], b = c[k], d = c[(k + 1) % 4], u = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], v = [Math.sign(d[0] - b[0]), Math.sign(d[1] - b[1])]; for (let t = 0; t <= 5; t++) { const f = t / 5, e = (1 - f) * (1 - f), g = f * f; P.push([b[0] - u[0] * q * e + v[0] * q * g, b[1] - u[1] * q * e + v[1] * q * g]); } } return loop(cw ? P : P.reverse()); }

function create(scene, fleet) {
  const roads = World.roads, cars = [], lanes = [], C = Cars.COL, kinds = ['chhotu', 'raja', 'pahadi', 'chhotu', 'raja', 'auto', 'raja', 'chhotu', 'bus', 'pahadi', 'auto', 'baaz', 'truck'];
  const fill = (L, n, v, ks = kinds) => { const id = lanes.push(L) - 1; L.cars = []; for (let i = 0; i < n; i++) { const kind = ks[(cars.length * 5 + i) % ks.length], t = { L, id, kind, s: (i + .15 + R() * .5) / n * L.len, v: v * (.85 + R() * .3) * (kind === 'auto' ? .7 : kind === 'bus' || kind === 'truck' ? .8 : 1), cv: v, len: kind === 'bus' ? 11 : kind === 'truck' ? 8.5 : 4.6, col: kind === 'bus' ? ['#a8322a', '#2f6b8f', '#c98a1c'][i % 3] : kind === 'truck' ? ['#c0541d', '#2d5f86', '#8a2b22'][i % 3] : kind === 'auto' ? '#ffffff' : C[R() * C.length | 0], x: 0, y: 0, z: 0, a: 0, pitch: 0, roll: 0, stop: 0, kx: 0, kz: 0, kw: 0, kr: 0, ox: 0, oz: 0 }; cars.push(t); L.cars.push(t); } };
  const city = kinds, open = kinds.filter(k => k !== 'auto');
  for (const [a, b, c, d, w, n] of [[0, 6, 0, 6, 1, 11], [0, 6, 0, 6, 0, 11], [1, 3, 1, 4, 1, 7], [3, 5, 2, 5, 0, 7], [2, 4, 0, 3, 1, 7], [1, 5, 3, 5, 1, 9], [0, 3, 2, 6, 0, 9], [3, 6, 0, 3, 1, 8], [2, 5, 3, 6, 1, 7], [1, 4, 1, 5, 0, 8]]) fill(block(a, b, c, d, w), n, 11.5, city);
  fill(loop(left(roads[0].pts.slice(0, -1), 4.2)), 13, 18, open); fill(loop(left(back(roads[0].pts.slice(1)), 4.2)), 13, 18, open);
  roads.forEach(r => { if (r.to) fill(shuttle(r, r.w * .47, 6, r.to === 'track' || r.to === 'stunt' || r.to === 'run' || r.to === 'harbour' ? 6 : 3), r.to === 'high' ? 7 : 3, r.to === 'high' ? 20 : 14, r.to === 'track' ? ['baaz', 'raja', 'pahadi'] : open); });
  fill(loop(left(roads[2].pts.slice(0, -1), 3.4)), 3, 13, ['pahadi', 'truck']); const lake = roads.find(r => r.n === 'lake'); fill(loop(left(lake.pts.slice(0, -1), 3.4)), 3, 12, open); fill(loop(left(back(lake.pts.slice(1)), 3.4)), 3, 12, open);
  for (const r of roads.filter(q => q.town)) fill(shuttle(r, 2.5, 2, 2), r.p.length > 11 ? 5 : 2, 8.5, ['chhotu', 'auto', 'raja', 'pahadi']);
  const sig = cl0 => { const t = cl0 % 24; return t < 9.5 ? [2, 0] : t < 11.5 ? [1, 0] : t < 12 ? [0, 0] : t < 21.5 ? [0, 2] : t < 23.5 ? [0, 1] : [0, 0]; }; // 2 green, 1 amber, 0 red for north-south and east-west
  // parked along the kerbs
  const parked = []; for (const b of CITY.blocks) { if (b.use === 1 || R() < .25) continue; for (const [ax, sg] of [[0, 1], [1, 1], [0, -1]]) for (let k = 0; k < 2; k++) { if (R() < .45) continue; const u = (R() * 1.3 - .65), kind = ['chhotu', 'raja', 'pahadi', 'raja', 'baaz'][R() * 5 | 0], e = 1.25; parked.push(ax ? { kind, x: b.x + u * b.w, z: b.z + sg * (b.d + e), a: sg > 0 ? PI / 2 : -PI / 2 } : { kind, x: b.x + sg * (b.w + e), z: b.z + u * b.d, a: sg > 0 ? 0 : PI }); } }
  { const b = CITY.blocks[21]; for (let k = -12; k < 13; k += 1) if (R() < .5) parked.push({ kind: ['chhotu', 'raja', 'pahadi', 'baaz'][R() * 4 | 0], x: b.x + k * 4.2 + 2.1, z: b.z - b.d + 5, a: 0 }); }
  const lone = []; for (const p of parked) { if (lone.some(q => Math.hypot(q.x - p.x, q.z - p.z) < (Math.abs(q.z - p.z) < 1 ? 2.5 : 6))) continue; lone.push(Object.assign(p, { y: World.grid(p.x, p.z) + .12, col: C[R() * C.length | 0], fixed: 1, v: 0, cv: 0, len: 4.6, kx: 0, kz: 0, kw: 0, kr: 0, ox: 0, oz: 0, hx: p.x, hz: p.z, ha: p.a, stop: 0 })); }
  const all = [...cars, ...lone];
  let clock = 0;
  function step(dt, st, gates, signals, extra) {
    clock += dt; const G = sig(clock); if (signals) signals.forEach((set, ax) => set.forEach((l, i) => l.m.color.copy(l.c).multiplyScalar((i === 0 ? G[ax] === 0 : i === 1 ? G[ax] === 1 : G[ax] === 2) ? 3 : .07)));
    for (const L of lanes) { L.cars.sort((a, b) => a.s - b.s); const n = L.cars.length; L.cars.forEach((t, i) => { const q = L.cars[(i + 1) % n]; t.gap = n > 1 ? ((q.s - t.s) % L.len + L.len) % L.len - (t.len + q.len) / 2 : 99; }); }
    for (const t of all) {
      // a car that was hit slides away, then finds its way back to its lane
      if (t.kx || t.kz || t.ox || t.oz) { t.ox += t.kx * dt; t.oz += t.kz * dt; t.kr += t.kw * dt; const f = Math.exp(-dt * 2.6); t.kx *= f; t.kz *= f; t.kw *= f; if (t.stop <= .6 || t.fixed) { const g = Math.exp(-dt * (t.fixed ? 0 : 1.1)); t.ox *= g; t.oz *= g; t.kr *= g; } if (Math.abs(t.kx) + Math.abs(t.kz) + Math.abs(t.ox) + Math.abs(t.oz) < .01) t.kx = t.kz = t.ox = t.oz = t.kr = 0; }
      t.stop = Math.max(0, t.stop - dt); if (t.fixed) { t.x = t.hx + t.ox; t.z = t.hz + t.oz; t.a = t.ha + t.kr; continue; }
      const P = t.L.pts, n = P.length, i = t.i = cl(t.i ?? (t.s / t.L.len * n | 0), 0, n - 1); let k = i; while (k < n - 1 && P[k + 1].s <= t.s) k++; while (k > 0 && P[k].s > t.s) k--; t.i = k; const a = P[k], b = P[(k + 1) % n], f = cl((t.s - a.s) / (((b.s || t.L.len) - a.s) || 1)), tx = lp(a.tx, b.tx, f), tz = lp(a.tz, b.tz, f);
      let want = t.v; const bend = Math.max(P[(k + 2) % n].bend, P[(k + 5) % n].bend, a.bend); want = Math.min(want, bend > .06 ? Math.max(4, 13 * (1 - bend * .9)) : 99); want = Math.min(want, Math.max(0, (t.gap - 3.5) * .9));
      const dx = st.x - t.x, dz = st.z - t.z, ah = dx * tx + dz * tz, sd = Math.abs(dx * tz - dz * tx); if (ah > 0 && ah < 9 + t.cv * .9 && sd < 2.4) want = Math.min(want, Math.max(0, (ah - 6.5) * .9)); for (const q of cars) { if (q.L === t.L) continue; const ex = q.x - t.x, ez = q.z - t.z; if (ex > 14 || ex < -14 || ez > 14 || ez < -14 || Math.sin(q.a) * tx + Math.cos(q.a) * tz < .5) continue; const f2 = ex * tx + ez * tz; if (f2 > .3 && f2 < 6 + t.cv * .7 && Math.abs(ex * tz - ez * tx) < 1.9) want = Math.min(want, Math.max(0, q.cv - .5 + (f2 - 6.500) * .7)); } // lanes that run together
      if (t.stop) want = 0;
      if (t.x > -414 && t.x < 414 && t.z > -324 && t.z < 324 && Math.max(Math.abs(tx), Math.abs(tz)) > .97) { const ew = Math.abs(tx) > .7 ? 1 : 0; if (G[ew] < 2) { const pos = ew ? t.x : t.z, dr = Math.sign(ew ? tx : tz), D = ew ? 140 : 110, off = ew ? 420 : 330, nx = dr > 0 ? Math.ceil((pos + off) / D) * D - off : Math.floor((pos + off) / D) * D - off, d = Math.abs(nx - pos) - (Math.abs(nx) < 1 ? 8 : 6) - 5.4 - t.len / 2; if (Math.abs(nx) < off - 1 && d > -1.5 && d < 4 + t.cv * 1.4) want = Math.min(want, Math.max(0, d * .8)); } }
      if (gates) for (const g of gates) if (g.open < .75) { const gx = g.x - t.x, gz = g.z - t.z, q = gx * tx + gz * tz; if (q > 4 && q < 24 && Math.abs(gx * tz - gz * tx) < 7) want = Math.min(want, Math.max(0, (q - 8.500 - t.len / 2) * .7)); }
      t.brake = want < t.cv - 1; t.cv += cl(want - t.cv, -13 * dt, 3.2 * dt); if (t.cv < .02) t.cv = 0; t.s = (t.s + t.cv * dt) % t.L.len; t.roll += t.cv * dt / .345;
      t.x = lp(a.x, b.x, f) + t.ox; t.z = lp(a.z, b.z, f) + t.oz; if (Math.hypot(t.x - st.x, t.z - st.z) < 420) { const y = World.base(t.x + tx * 1.4, t.z + tz * 1.4), y2 = World.base(t.x - tx * 1.4, t.z - tz * 1.4); t.y = (y + y2) / 2 + Math.max(.02, World.skin(t.x, t.z)) + .005; t.pitch = -Math.atan((y - y2) / 2.8); } else { t.y = World.grid(t.x, t.z) + .12; t.pitch = 0; } t.a = Math.atan2(tx, tz) + t.kr;
    }
  }

  // ---- people: a body, a head, two legs and two arms each, drawn together
  const G3 = (...l) => Cars.merge(l), cap = (r, h, x, y, z, sx = 1, sz = 1) => { const g = new THREE.CapsuleGeometry(r, h, 4, 10); g.scale(sx, 1, sz); return [g, Cars.mat4(x, y, z)]; }, tone = L => Cars.pack(L.map(([g, c]) => [g, c, [0, 0, 0, 0]]));
  const pm = Gfx.std({ vertexColors: true, roughness: .85 }), sm = Gfx.std({ vertexColors: true, roughness: .55 }, 'skin'), im = (g, n, mt = pm) => { const o = new THREE.InstancedMesh(g, mt, n); o.setColorAt(0, new THREE.Color()); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; scene.add(o); return o; }, N = 70;
  const shirt = im(tone([[G3(cap(.155, .3, 0, 1.2, 0, 1.12, .72), cap(.13, .1, 0, .96, 0, 1.12, .8)), '#ffffff']]), N), kurta = im(tone([[G3(cap(.15, .3, 0, 1.2, 0, 1.05, .74), [new THREE.CylinderGeometry(.14, .27, .72, 14, 1, true).scale(1, 1, .75), Cars.mat4(0, .8, 0)]), '#ffffff']]), N), head = im(tone([[G3([new THREE.SphereGeometry(.105, 14, 12).scale(.9, 1.15, 1), Cars.mat4(0, 1.6, .01)], cap(.05, .06, 0, 1.47, 0)), '#ffffff']]), N, sm), hair = im(tone([[G3([new THREE.SphereGeometry(.118, 14, 10, 0, 7, 0, 1.75).scale(.92, 1.1, 1.02), Cars.mat4(0, 1.62, -.018, -.25)]), '#ffffff']]), N), leg = im(tone([[G3(cap(.07, .3, 0, -.2, 0), cap(.055, .32, 0, -.6, 0)), '#ffffff'], [G3([new THREE.BoxGeometry(.09, .07, .24), Cars.mat4(0, -.84, .05)]), '#2a221c']]), N * 2), arm = im(tone([[G3(cap(.045, .2, 0, -.13, 0)), '#ffffff'], [G3(cap(.035, .26, 0, -.42, .02), [new THREE.SphereGeometry(.045, 8, 6), Cars.mat4(0, -.6, .03)]), '#9a6a48']]), N * 2), parts = [shirt, kurta, head, hair, leg, arm];
  pm.side = THREE.DoubleSide; const SH = ['#b8433a', '#33648f', '#d8d4c8', '#4c7a56', '#c78a2e', '#6b4a80', '#20242b', '#b9688a', '#7f8c96'], PA = ['#22262e', '#3b4a63', '#5a4c3c', '#7b756a'], SK = ['#8d5a3a', '#a9724c', '#6f4329', '#bd8a62'];
  const people = []; const walk = (L, n) => { for (let i = 0; i < n; i++) people.push({ L, s: R() * L.len, dir: R() < .5 ? 1 : -1, v: 1.05 + R() * .5, ph: R() * 6, sh: SH[R() * 9 | 0], pa: PA[R() * 4 | 0], sk: SK[R() * 4 | 0], hr: R() < .12 ? '#8b8780' : '#15110f', k: R() < .4 ? 1 : 0, h: .93 + R() * .14, ox: 0, oz: 0, vx: 0, vz: 0, y: 0, hop: 0, side: (R() - .5) * 1.1 }); };
  for (const b of CITY.blocks) { if (b.use === 2) continue; const w = b.w - 3.4, d = b.d - 3.4; walk(loop([[b.x - w, b.z - d], [b.x + w, b.z - d], [b.x + w, b.z + d], [b.x - w, b.z + d]]), b.use === 1 ? 14 : 10); }
  for (const r of roads.filter(q => q.town && !q.lane)) walk(shuttle(r, r.w + .9, 3, 3), 9);
  const m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), c = new THREE.Color(); let yell = 0;
  function crowd(dt, st, cam, onScare) {
    for (const o of parts) o.count = 0; yell -= dt; const max = 125;
    for (const p of people) {
      p.s = ((p.s + p.dir * p.v * dt) % p.L.len + p.L.len) % p.L.len; const P = p.L.pts, u = p.s / p.L.len * P.length, i = Math.min(P.length - 1, u | 0), a = P[i], b = P[(i + 1) % P.length]; let x = lp(a.x, b.x, u - i) + a.tz * p.side, z = lp(a.z, b.z, u - i) - a.tx * p.side; const dc = Math.hypot(x - cam.x, z - cam.z); if (dc > max) continue;
      // anyone with a car coming at them jumps clear; nobody is ever hit
      const px = x + p.ox, pz = z + p.oz, dx = px - st.x, dz = pz - st.z, d = Math.hypot(dx, dz) || .1; if (st.spd > 2.5 && d < 4 + st.spd * .5) { const f = (dx * st.vx + dz * st.vz) / st.spd, l = (dx * st.vz - dz * st.vx) / st.spd; if (f > -1 && Math.abs(l) < 2.3) { const s = Math.sign(l) || 1, k = 5 + st.spd * .25; p.vx = st.vz / st.spd * s * k; p.vz = -st.vx / st.spd * s * k; p.fear = 1.3; if (yell < 0) { yell = 5; onScare(); } } } if (d < 1.9) { p.ox += dx / d * (1.9 - d); p.oz += dz / d * (1.9 - d); }
      p.fear = Math.max(0, (p.fear || 0) - dt); p.ox += p.vx * dt; p.oz += p.vz * dt; const fr = Math.exp(-dt * 4.5); p.vx *= fr; p.vz *= fr; if (!p.fear) { const g = Math.exp(-dt * .7); p.ox *= g; p.oz *= g; }
      const run = p.fear > 0 || Math.hypot(p.vx, p.vz) > 1, ang = run ? Math.atan2(p.vx, p.vz) : Math.atan2(a.tx * p.dir, a.tz * p.dir); let da = ang - (p.a ?? ang); da = Math.atan2(Math.sin(da), Math.cos(da)); p.a = (p.a ?? ang) + da * (1 - Math.exp(-dt * 7)); p.ph += dt * (run ? 13 : p.v * 4.6); const sw = Math.sin(p.ph) * (run ? .85 : .48), y = World.base(x + p.ox, z + p.oz) + Math.abs(Math.cos(p.ph)) * .03 + .02; if (shirt.count + kurta.count >= N - 1) break;
      m.compose(v.set(x + p.ox, y, z + p.oz), q.setFromEuler(e.set(run ? .14 : .02, p.a, 0, 'YXZ')), v2.set(p.h, p.h, p.h)); const put = (o, col, ox, oy, rx, rz = 0) => { if (ox === undefined) o.setMatrixAt(o.count, m); else { m2.compose(v.set(ox, oy, 0), q.setFromEuler(e.set(rx, 0, rz, 'XYZ')), v2.set(1, 1, 1)).premultiply(m); o.setMatrixAt(o.count, m2); } o.setColorAt(o.count++, c.set(col)); };
      put(p.k ? kurta : shirt, p.sh); put(head, p.sk); put(hair, p.hr); put(leg, p.k ? p.sh : p.pa, -.085, .89, sw); put(leg, p.k ? p.sh : p.pa, .085, .89, -sw); put(arm, p.sh, -.205, 1.36, -sw * .8, -.07); put(arm, p.sh, .205, 1.36, sw * .8, .07);
    }
    for (const o of parts) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; }
  }
  return { cars, all, people, parts, step, crowd };
}
return { create, loop, left, block };
})();
