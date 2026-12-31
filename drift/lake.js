// The lake village: timber-framed houses round the water, golden trees, jetties and rowing boats.
const Lake = (() => {
const PI = Math.PI;
function build(X) {
  const W = World, { cl, grid, addSolid, nearRoad, LAKE } = W, { inst, lamps } = X, { B, T } = Town, wm = X.wallMat, R = W.rn2, gold = X.gold = [];
  const beam = (b, x, y0, y1, z, lean, d = .07) => { const g = new THREE.BoxGeometry(.17, Math.hypot(y1 - y0, lean), d); g.rotateZ(-Math.atan2(lean, y1 - y0)); g.translate(x, (y0 + y1) / 2, z); if (!b.lo) b.raw(g, '#33241a'); };
  // stone foot, timber frame that steps out floor by floor, steep roof, chimney, flower boxes
  const house = (w, d, tall) => b => {
    b.base(w, d); b.room(w, d, .1, 3, [T.TIMBER, T.DOOR, T.TIMBER], [T.PLASTER, T.TIMBER], T.TIMBER, [T.TIMBER, T.PLASTER], '#fff3da'); let y = 3; const W1 = w + .45, D1 = d + .45, n = tall ? 2 : 1;
    for (let f = 0; f < n; f++) { b.box(0, y - .14, 0, W1 + .05, .3, D1 + .05, '#33241a'); b.room(W1, D1, y, y + 2.8, T.TIMBER, T.TIMBER, T.TIMBER, T.TIMBER, '#fff3da'); for (const s of [-1, 1]) for (const x of [-W1 + .9, -.2, W1 - 1.6]) beam(b, x, y + .1, y + 2.7, s * (D1 + .03), x < 0 ? .75 : -.75); y += 2.8; }
    b.gable(W1, D1, y, d * 1.15, .75, '#9a6248', T.PLASTER); for (const s of [-1, 1]) if (!b.lo) for (const q of [-.55, 0, .55]) { const g = new THREE.BoxGeometry(.07, d * 1.15 * (1 - Math.abs(q)) - .15, .16); g.translate(s * (W1 + .03), y + d * 1.15 * (1 - Math.abs(q)) / 2, q * D1); b.raw(g, '#33241a'); }
    b.box(w * .5, y + .6, -d * .35, .5, d * 1.15 + .5, .45, '#8a5a48'); b.box(w * .5, y + d * 1.15 + 1.1, -d * .35, .6, .22, .55, '#6d6a64'); b.box(-w * .4, y + .5, D1 * .55, .8, 1.9, .9, '#f3e6cc'); b.face([[-w * .4 - .6, y + .9, D1 * .55 + .92], [-w * .4 + .6, y + .9, D1 * .55 + .92], [-w * .4 + .6, y + 2.2, D1 * .55 + .92], [-w * .4 - .6, y + 2.2, D1 * .55 + .92]], T.TIMBER, '#fff3da', [.56, .4, .97, .78]);
    for (const x of [-w * .6, w * .55]) { b.det(x, 1.25, d + .2, .75, .22, .18, '#5b4030'); for (let k = 0; k < 6; k++) b.det(x - .6 + k * .24, 1.45, d + .2, .1, .2, .13, ['#c4452f', '#e0a62c', '#d8607a', '#5b8a3a'][k % 4]); } b.pot(w - .5, d + .8, 1.5); b.hit(0, 0, w + .2, d + .2);
  };
  const KIND = [house(5, 4.2, 0), house(5.6, 4.4, 1), house(6.6, 4.8, 0)], size = [[5.6, 5], [6.2, 5.2], [7.2, 5.6]], put = KIND.map(() => []), boxes = [];
  const at = (r, a) => [LAKE.x + Math.cos(a) * r, LAKE.z + Math.sin(a) * r];
  const ok = (x, z, a, w, d) => { const c = Math.cos(a), s = Math.sin(a); let lo = 1e9, hi = -1e9; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const px = x + u * w * c + v * d * s, pz = z - u * w * s + v * d * c, n = nearRoad(px, pz); if (n && n.d < n.p.w + 2) return null; const h = grid(px, pz); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (lo < 1.1 || hi - lo > 3.3 || boxes.some(b => Math.hypot(b[0] - x, b[1] - z) < 15.5)) return null; return hi + .08; };
  let n = 0; for (const [r0, turn] of [[178, 1], [174, 1], [234, 1], [238, 1]]) for (let a = .1; a < 2 * PI; a += .045) { const k = n % 3, r = r0 + Math.sin(a * 7) * 4, [x, z] = at(r, a), f = Math.atan2(-Math.cos(a), -Math.sin(a)), [w, d] = size[k], y = ok(x, z, f, w, d); if (y == null || (r0 > 200 && Math.sin(a * 5) < -.2)) continue; boxes.push([x, z]); put[k].push([x, y, z, f]); addSolid({ x, z, w: w - .3, d: d - .3, a: f }); n++; }
  put.forEach((l, k) => { if (l.length) for (const lo of [false, true]) { const b = new B(lo); KIND[k](b); inst(b.mesh(wm).geometry, wm, l, (e, i) => ({ p: [e[0], e[1], e[2]], s: 1, a: e[3], c: ['#ffffff', '#f7e6cb', '#efe0d0'][i % 3] }), true, lo ? 1800 : 190, lo ? 190 : 0); } });
  const free = (x, z, m) => { const q = nearRoad(x, z); return grid(x, z) > .7 && (!q || q.d > q.p.w + m) && !boxes.some(b => Math.hypot(b[0] - x, b[1] - z) < 9) && !gold.some(t => Math.hypot(t[0] - x, t[1] - z) < 6); };
  for (let k = 0; k < 1500 && gold.length < 120; k++) { const [x, z] = at(150 + R() * 108, R() * 2 * PI); if (free(x, z, 3)) gold.push([x, z, .8 + R() * .5]); }
  // jetties run out from the shore; each keeps a boat
  const wood = W.lam({ color: '#fff', vertexColors: true, roughness: .85 }), jb = new B(false), bb = new B(false);
  jb.box(0, .62, 9, 1.3, .12, 11, '#6f5641'); for (let k = -10; k < 11; k++) jb.box(0, .75, 9 + k, 1.34, .05, .43, k % 3 ? '#8b6e52' : '#7a5f47'); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.13, .15, 4.4, 10); g.translate(s * 1.35, -.3, k * 4 - 1); jb.raw(g, '#4a3829'); } for (const s of [-1, 1]) jb.box(s * 1.35, 1.72, 9, .05, .09, 10, '#6f5641');
  { const g = new THREE.SphereGeometry(1, 24, 12, 0, 2 * PI, PI / 2, PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * .85 * (1 - .25 * p.getZ(i) ** 2), p.getY(i) * .55 + .38 + .14 * p.getZ(i) ** 2, p.getZ(i) * 2.3); g.computeVertexNormals(); bb.raw(g, '#7b3b22'); for (const z of [-1, .1, 1.1]) bb.box(0, .2, z, .68, .05, .16, '#a98256'); bb.box(0, .02, 0, .6, .04, 1.7, '#5a4230'); }
  wood.side = THREE.DoubleSide; const J = [], boats = []; for (const a of [.45, 1.05, 1.75, 2.35, 3.7, 4.3, 4.95, 5.7]) { let r = 172; while (r > 100 && grid(...at(r, a)) > .55) r -= 1; const [x, z] = at(r + 2, a), f = Math.atan2(-Math.cos(a), -Math.sin(a)); J.push([x, 0, z, f]); const c = Math.cos(f), s = Math.sin(f); for (let k = 0; k < 6; k++) addSolid({ x: x + s * (k * 4 - 1), z: z + c * (k * 4 - 1), r: 1.5 }); boats.push([x + c * 3 + s * 13, .03, z - s * 3 + c * 13, f + .2]); }
  const pl = e => ({ p: [e[0], e[1], e[2]], s: 1, a: e[3] }); inst(jb.mesh(wood).geometry, wood, J, pl, true, 700); inst(bb.mesh(wood).geometry, wood, boats, pl, true, 500); for (const b of boats) addSolid({ x: b[0], z: b[2], r: 1.3 });
  const ring = W.roads.find(r => r.n === 'lake'); let last = -30; for (const p of ring.pts) { if (p.s - last < 42) continue; const o = p.w + 1.1, x = p.x - p.tz * o, z = p.z + p.tx * o, q = nearRoad(x, z, 1, p.r); if ((q && q.d < q.p.w + 1.5) || boxes.some(b => Math.hypot(b[0] - x, b[1] - z) < 8)) continue; last = p.s; lamps.push([x, z, p.tz, -p.tx, grid(x, z) + .05]); }
  X.houses += boxes.length;
}
return { build };
})();
