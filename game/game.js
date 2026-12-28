{
// ---- setup. The scene is 1080x1920 units, centred; backgrounds spill past it on wide screens.
const $ = id => document.getElementById(id), cv = $('c'), ui = $('ui');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let sc = 1, ox = 0, oy = 0, dpr = 1;
function fit() {
  dpr = Math.min(2, devicePixelRatio || 1);
  const w = innerWidth, h = innerHeight;
  cv.width = w * dpr; cv.height = h * dpr;
  sc = Math.min(w / W, h / H); ox = (w - W * sc) / 2; oy = (h - H * sc) / 2;
  ui.style.transform = `translate(${ox}px,${oy}px) scale(${sc})`;
}
addEventListener('resize', fit); fit();

// ---- rules
const LEN = 35;                       // seconds per flight
const COLS = [200, 540, 880], ROWS = [745, 1170, 1595];
const CALLS = [
  ['TURN LEFT', 'TURN RIGHT', 'GO AROUND'],
  ['DESCEND 5000 FT', 'DESCEND 9000 FT', 'CLIMB 5000 FT'],
  ['LAND RUNWAY 27', 'LAND RUNWAY 21', 'HOLD RUNWAY 27'],
  ['CLIMB 8000 FT', 'CLIMB 3000 FT', 'DESCEND 8000 FT'],
  ['SPEED 220', 'SPEED 280', 'HEADING 220'],
];
const WIN_FACTS = [
  'Sach: phone se plane crash nahi hota. Par pilot ko saaf sunai dena zaroori hai.',
  'Hawa mein phone door ke tower dhoondta hai, isliye signal full power par bhejta hai.',
  'Speaker ke paas phone rakhne par jo BZZ BZZ aata hai, wahi pilot ke headphone mein aa sakta hai.',
  'Ek phone se fark kam padta hai. 200 phone ek saath? Tab musibat!',
];
const LOSE_FACT = 'Plane crash nahi hua! Par itne shor mein pilot ko tower ki baat sunai nahi di.';

let mode = 'start', T0 = 0, now = 0, lv = 1, score = 0, combo = 0, buzz = 0, time = 0, spawnIn = 0, shake = 0;
let atc = null, called = false, fx = [], best = 0;
try { best = +localStorage.getItem('apm-best') || 0; } catch {}
const seats = Array.from({ length: 9 }, (_, i) => ({ i, x: COLS[i % 3], y: ROWS[i / 3 | 0], on: false, age: 0, hits: 1, safe: 0, pop: -9 }));
const active = () => seats.filter(s => s.on).length;
const say = (x, y, s, col) => fx.push({ x, y, s, col, t: now });

function begin() {
  mode = 'fly'; time = 0; buzz = 0; combo = 0; spawnIn = .8; atc = null; called = false; fx = [];
  seats.forEach(s => { s.on = false; s.age = 0; });
  for (const id of ['start', 'quiz', 'end']) $(id).hidden = true;
  cv.focus?.();
}
function light(s) { s.on = true; s.age = 0; s.pop = now; s.hits = lv > 1 && s.i % 5 === 3 ? 2 : 1; }
function spawn() {
  const free = seats.filter(s => !s.on && now > s.safe);
  if (free.length) light(free[Math.random() * free.length | 0]);
}
function tap(i) {
  const s = seats[i];
  if (mode !== 'fly' || !s) return;
  if (s.on) {
    s.pop = now;
    if (--s.hits > 0) { say(s.x, s.y - 90, 'EK MINUTE!', Y); beep(300, .08); return; }
    s.on = false; s.safe = now + .6; combo++;
    const pts = (s.age < .8 ? 20 : 10) * Math.min(5, 1 + (combo / 5 | 0));
    score += pts; buzz = Math.max(0, buzz - 2);
    say(s.x, s.y - 90, '+' + pts, '#fff'); beep(520 + Math.min(combo, 12) * 45, .1);
  } else if (now > s.safe) {          // the grace period forgives a double tap
    light(s); s.safe = now; combo = 0; buzz += 4; shake = .3;
    say(s.x, s.y - 90, 'ARRE NAHI!', '#ff6b5e'); beep(140, .22);
  }
}

// ---- the tower call: garbled by whatever phones are on, then you say what you heard
function startCall() {
  called = true;
  const set = CALLS[Math.random() * CALLS.length | 0], k = Math.random() * 3 | 0;
  atc = { msg: set[k], set, t: 0 }; spawn(); if (lv > 1) spawn();
  beep(880, .09); setTimeout(() => beep(660, .12), 120);
}
function askCall() {
  mode = 'quiz'; const a = atc; atc = null;
  const box = $('opts'); box.replaceChildren();
  for (const o of a.set) {
    const b = document.createElement('button'); b.className = 'opt'; b.textContent = o;
    b.onclick = () => {
      if (mode !== 'quiz') return; mode = 'told';
      const ok = o === a.msg;
      for (const q of box.children) if (q.textContent === a.msg) q.classList.add('ok');
      if (ok) { score += 200; buzz = Math.max(0, buzz - 25); beep(660, .1); setTimeout(() => beep(990, .18), 110); }
      else { b.classList.add('no'); buzz = Math.min(92, buzz + 25); beep(140, .3); }
      setTimeout(() => { $('quiz').hidden = true; mode = 'fly'; say(540, 640, ok ? 'ROGER! +200' : 'GALAT SUNA!', ok ? G : '#ff6b5e'); }, 900);
    };
    box.append(b);
  }
  $('quiz').hidden = false; box.firstChild.focus({ preventScroll: true });
}
function finish(won) {
  mode = 'end'; seats.forEach(s => s.on = false); atc = null;
  let bonus = 0;
  if (won) { bonus = Math.round(100 - buzz) * 2; score += bonus; }
  if (score > best) { best = score; try { localStorage.setItem('apm-best', best); } catch {} }
  $('etitle').textContent = won ? `Flight ${lv} safe landing!` : 'Pilot ko kuch sunai nahi diya!';
  $('escore').textContent = score; $('ebest').textContent = best;
  $('efact').textContent = won ? WIN_FACTS[(lv - 1) % WIN_FACTS.length] : LOSE_FACT;
  $('next').textContent = won ? `Flight ${lv + 1} udao` : 'Phir se udao';
  $('next').onclick = () => { if (won) lv++; else { lv = 1; score = 0; } begin(); };
  $('end').hidden = false; $('next').focus({ preventScroll: true });
  if (won) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .16), i * 110)); else beep(90, .6);
}

function step(dt) {
  shake = Math.max(0, shake - dt);
  if (mode !== 'fly') return;
  time += dt; spawnIn -= dt;
  if (spawnIn <= 0) { spawn(); spawnIn = Math.max(.34, (1.25 - time / LEN * .4) * Math.pow(.8, lv - 1)) * (.75 + Math.random() * .5); }
  let n = 0;
  for (const s of seats) if (s.on) { s.age += dt; n += 1 + Math.min(1.5, s.age * .35); }
  buzz = cl(buzz + (n ? n * 3.1 : -7) * dt, 0, 100);
  if (!called && time > LEN * .42) startCall();
  if (atc && (atc.t += dt) > 4.5) askCall();
  if (buzz >= 100) finish(false); else if (time >= LEN) finish(true);
}

// ---- drawing
function seat(s) {
  const t = now, sk = ['#c98a5b', '#e0ab7c', '#8f5a3a', '#b87a4b'][s.i % 4], h = ['#2a1c1c', '#4a2c1c', '#111111', '#5c3a21'][(s.i * 3) % 4],
    sh = [T, Y, '#ff8a5c', '#9b7bff', '#ff9ec4'][(s.i * 2) % 5], j = s.on && !calm.matches ? S(t * 60 + s.i) * 5 : 0;
  at(s.x, s.y, .94, 0, () => {
    rr(-160, -125, 320, 425, 60, '#31458f'); rr(-120, -105, 240, 120, 40, '#4a62b8', 0);
    pt('M-140 298C-140 210-90 170-40 160L40 160C90 170 140 210 140 298Z', sh);
    at(0, 0, .92, 0, () => face({ skin: sk, hair: h, t: t + s.i, id: s.i, ly: 1, lx: s.on ? S(t * 5) * .4 : 0, long: s.i % 3 === 1, beard: s.i % 5 === 3, mouth: s.on ? 'o' : s.i % 4 === 2 ? 'smile' : 'flat', brow: s.on ? -.6 : 0, wide: s.on ? .6 : 0 }));
    if (s.on) waves(0, 178, t + s.i * .3, { n: 2, max: 150, sp: 1.5, col: R, lw: 11 });
    const k = 1 + .25 * (1 - pr(t, s.pop, s.pop + .22));
    at(j, 178, .42 * k, S(s.i) * .08, () => phone(0, 0, 1, 0, s.on
      ? { scr: R, face: 1, t, ly: -.4, lx: S(t * 4), mouth: 'o' }
      : { scr: G, draw() { at(0, -30, .23, -.5, () => plane(0, 0, 1, 0, { acc: '#fff' })); tx('ON', 0, 130, 100, '#fff', 14); } }));
    rr(-150, 268, 300, 36, 16, '#26366f');
  });
}
function garble(m) {
  const p = Math.min(.92, active() * .3), f = now * 12 | 0, GL = '#%&?/*!~$';
  return [...m].map((ch, i) => ch !== ' ' && rnd(i * 3 + f) < p ? GL[rnd(i + f * 2) * GL.length | 0] : ch).join('');
}
function scene() {
  const t = now, hot = buzz / 100, L = -ox / sc - 40, Rr = W + ox / sc + 40, top = -oy / sc - 40, bot = H + oy / sc + 40;
  // cabin
  c.fillStyle = '#f3e3c6'; c.fillRect(L, 560, Rr - L, bot - 560);
  c.fillStyle = '#e6d0ab'; c.fillRect(L, 1500, Rr - L, bot - 1500);
  for (let k = 0; k < 5; k++) for (const x of [-230 - k * 380, 1310 + k * 380]) if (x > L - 150 && x < Rr + 150) {
    c.save(); c.beginPath(); c.roundRect(x - 125, 780, 250, 370, 110); c.clip(); c.fillStyle = gr('#4db8ea', '#bff0ff', 780, 1150); c.fillRect(x - 125, 780, 250, 370);
    for (let i = 0; i < 2; i++) cloud(x - 300 + ((i * 330 + k * 90 - t * 70) % 660 + 660) % 660, 900 + i * 130, .5); c.restore();
    rr(x - 125, 780, 250, 370, 110, null, 26, '#fff8ea'); rr(x - 140, 765, 280, 400, 122, null, 9);
  }
  seats.forEach(seat);
  // cockpit
  const al = hot > .7 && Math.floor(t * 4) % 2;
  c.fillStyle = al ? '#6b2440' : '#26335f'; c.fillRect(L, top, Rr - L, 570 - top);
  for (let y = 24 - Math.ceil((24 - top) / 92) * 92, j = 0; y < 540; y += 92, j++) for (let i = Math.floor(L / 98); i * 98 < Rr; i++) {
    if (i >= 0 && i < 11 && y > 0) continue;
    const n = j * 11 + i + 60, on = rnd(n + Math.floor(t * 2 + rnd(n) * 9)) > .5; rr(20 + i * 98, y, 56, 40, 10, on ? [G, Y, T, '#ff8a5c'][n % 4] : '#1b2347', 6);
  }
  c.save(); c.beginPath(); c.rect(L, top, Rr - L, 560 - top); c.clip();
  const q = calm.matches ? 0 : hot * 7;
  if (hot > .45) for (const d of [-1, 1]) jag(225 + d * 150, 360, 225 + d * 260, 300 + d * 60, t, 26, 6, Y, 10);
  pilot(225 + S(t * 70) * q, 330 + S(t * 83) * q, .98, { t, mouth: hot > .7 ? 'grit' : hot > .3 ? 'wavy' : 'smile', brow: hot > .3 ? -.9 * hot : 0, wide: hot > .5 ? 1 : 0, lx: hot > .5 ? S(t * 9) * .5 : .5, ly: .2, sweat: hot > .4, head: hot > .5 ? 'r' : 1, shake: q });
  c.restore();
  rr(L - 20, 548, Rr - L + 40, 34, 0, '#59627f');
  // score, route, meter
  tx(String(score), 450, 92, 96, '#fff', 18, 'left');
  tx('Flight ' + lv, 1040, 282, 44, Y, 10, 'right');
  c.beginPath(); c.moveTo(470, 205); c.lineTo(1030, 205); fs(null, 20); c.setLineDash([2, 26]); fs(null, 9, '#fff'); c.setLineDash([]);
  at(500 + 480 * Math.min(1, time / LEN), 200, .2, S(t * 3) * .05, () => plane(0, 0, 1, 0, {}));
  tx('Headphone shor', 450, 282, 44, '#fff', 10, 'left');
  rr(450, 314, 590, 62, 31, '#12162e', 10);
  if (buzz > 1) { c.save(); c.beginPath(); c.roundRect(456, 320, 578, 50, 25); c.clip(); c.fillStyle = hot > .7 ? R : hot > .4 ? Y : G; c.fillRect(456, 320, 578 * hot, 50); c.restore(); }
  if (atc) at(745, 466, pop(atc.t, 0, .3), 0, () => {
    rr(-295, -64, 590, 124, 34, '#fff', 10); tx('Tower:', -268, -32, 40, '#2b57c9', 0, 'left'); tx(garble(atc.msg), 0, 20, 62, active() ? '#c8102e' : K);
  }); else if (combo >= 5 && mode === 'fly') tx('COMBO x' + Math.min(5, 1 + (combo / 5 | 0)), 745, 462, 84, Y, 18);
  // floating words
  fx = fx.filter(f => t - f.t < .8);
  for (const f of fx) { const k = (t - f.t) / .8; c.globalAlpha = 1 - k * k; at(f.x, f.y - k * 70, pop(t, f.t, .2), 0, () => tx(f.s, 0, 0, 72, f.col, 18)); c.globalAlpha = 1; }
}
function frame(ms) {
  const dt = Math.min(.05, (ms - T0) / 1000 || 0); T0 = ms; now += dt;
  step(dt);
  const j = shake && !calm.matches ? shake * 40 : 0;
  c.setTransform(sc * dpr, 0, 0, sc * dpr, (ox + S(now * 70) * j * sc) * dpr, (oy + S(now * 57) * j * sc) * dpr);
  scene(); hum(); requestAnimationFrame(frame);
}

// ---- sound: taps, plus the phone-near-a-speaker buzz that grows with the phones left on
let ac, out, hg, muted = false;
function audio() {
  if (ac) { ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
    const o = ac.createOscillator(), lp2 = ac.createBiquadFilter(); hg = ac.createGain(); hg.gain.value = 0;
    o.type = 'square'; o.frequency.value = 217; lp2.type = 'lowpass'; lp2.frequency.value = 1400; o.connect(lp2).connect(hg).connect(out); o.start();
  } catch { ac = null; }
}
function hum() {
  if (!ac) return;
  const p = now * 7 % 7, gate = p < 4 ? p % 1 < .55 : 0;
  hg.gain.setTargetAtTime(mode === 'fly' && gate ? Math.min(.16, active() * .025 + buzz * .0008) * (active() ? 1 : 0) : 0, ac.currentTime, .006);
}
function beep(f, d) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.25, t + d);
  g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d);
}

// ---- input
cv.addEventListener('pointerdown', e => {
  audio();
  const x = (e.clientX - ox) / sc, y = (e.clientY - oy) / sc;
  const s = seats.find(s => Math.abs(x - s.x) < 168 && y > s.y - 125 && y < s.y + 295);
  if (s) tap(s.i);
});
addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.key >= '1' && e.key <= '9') { audio(); tap(e.key - 1); } });
$('play').onclick = () => { audio(); begin(); };
$('mute').onclick = () => { muted = !muted; $('mute').setAttribute('aria-pressed', muted); audio(); if (out) out.gain.value = muted ? 0 : .5; };

// ---- a page update mid-game resumes at the start of the same flight
const hotApi = window.claude?.hot;
hotApi?.snapshot?.(() => ({ lv, score, playing: mode !== 'start' }));
const boot = d => { if (d?.playing) { lv = d.lv || 1; score = d.score || 0; $('play').textContent = `Flight ${lv} jaari rakho`; } };
hotApi?.ready ? hotApi.ready(boot) : boot(hotApi?.data);
if (location.hash === '#test') window.game = { seats, get s() { return { mode, lv, score, buzz, time, atc: atc?.msg }; } };
document.fonts.load('50px L').finally(() => requestAnimationFrame(frame));
}
