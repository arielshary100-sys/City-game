// ניאון ביי תלת מימד: לוגיקת המשחק, מצלמה, קלט ותצוגה
import * as T from 'three';
import { P, R, N, LANE, W, SAND, CURB, cellSolids, palms, trees, yards, lamps, signals, bins, umbrellas, parkedAt, parks, pots, tables, poles, menus, garage, mallAt, station, buildCity } from './city.js';
import { photos } from './photo.js';
import { doorsNear, buildRoom, panes } from './shops.js';
import { load, ready } from './inside.js';
import { EST, SEA, RIDE, buildHouse, buildBeach, boats, loadSea } from './beach.js';
import { buildMall, loadMall, mallReady } from './mall.js';
import { Cars, SPEC, loadCars } from './cars.js';
import { People, PUNCH, loadPeople, Field, HERO, look, palmGeos, treeGeos, bushGeos, lampGeos, signalGeos, binGeos, umbrellaGeos, potGeos, tableGeos, poleGeos, menuGeos } from './models.js';
import { glowTex } from './tex.js';
const TAU = Math.PI * 2, H2 = R / 2, B = P - R, $ = id => document.getElementById(id), hyp = Math.hypot;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], ease = (r, dt) => 1 - Math.exp(-r * dt);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], OFF = [[0, LANE], [-LANE, 0], [0, -LANE], [LANE, 0]];

// ---------- מצב ----------
const KEY = 'neon-bay-1', S = { run: false, began: false, money: 0, mission: 0, stars: 0, cool: 0, bust: 0, t: 0, mute: false };
try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; S.money = o.money | 0; S.mission = o.mission | 0; S.mute = !!o.mute; } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ money: S.money, mission: S.mission, mute: S.mute })); } catch (e) { } };
const me = { x: 8 * P + R + 2.2, y: 6 * P + R + 14, h: CURB, a: Math.PI, walk: 0, sp: 0, car: null, look: HERO, down: 0, dmax: 1, z: 0, vz: 0, air: 0, land: 0, grd: 0, gt: 0, hit: 0, hp: 100, combo: 0, comboT: 0 };
const cam = { yaw: Math.PI / 2, pitch: .2, hold: 0, d: 5, x: 0, y: 3, z: 0, fov: 62 };
let cars = [], peds = [], smoke = [], shake = 0;
const COL = [0xe8e8ea, 0x15161a, 0x8d9299, 0xb3202c, 0x1d4f91, 0x2f8f84, 0xe07a2c, 0xf0c23a, 0xff2e88, 0x5b2a86, 0x23c3dd, 0x6d7a45];
const groundH = (x, y) => { if (x < 0 || y < 0 || y > W) return -.02; if (x > W) { const E = EST; if (x > E.jx0 && x < E.jx1 && Math.abs(y - E.jz) < E.jw + .2) return E.jy; if (x > W + 6 && x < E.x + E.D + 11.6 && y > E.z - 1 && y < E.z + E.L + 1) return CURB; if (x > E.hx - .6 && x < E.hx + 11.6 && y > E.hz - 2 && y < E.hz + 6.8) return .12; return x < W + 6 ? .1 : -.02; } return x % P > R && y % P > R ? CURB : 0; };
function newCar(kind, x, y, a, mode) { return { kind, k: kind, col: pick(COL), x, y, h: groundH(x, y), a, vx: 0, vy: 0, sp: 0, mode, hp: 100, kx: 0, ky: 0, wait: 0, ghost: 0, stuck: 0, i: 0, j: 0, d: 0, nd: 0, st: 0, spin: 0, roll: 0, pitch: 0, lf: 0 }; }
const KINDS = ['sport', 'conv', 'conv', 'jeep', 'jeep', 'pickup', 'pickup', 'taxi', 'taxi', 'taxi', 'ambu', 'bus'];
const onIsland = (i, j) => i >= 0 && j >= 0 && i <= N && j <= N, node = (i, j) => [i * P + H2, j * P + H2], target = () => me.car || me;
function turnPoint(c) { const [x, y] = node(c.i, c.j), a = OFF[c.d], b = OFF[c.nd]; return c.d % 2 === c.nd % 2 ? [x + a[0], y + a[1]] : [x + a[0] + b[0], y + a[1] + b[1]]; }
function chooseDir(c) {
  const o = [0, 1, 2, 3].filter(d => d !== (c.d + 2) % 4 && onIsland(c.i + DIR[d][0], c.j + DIR[d][1]));
  if (c.mode === 'cop') { const t = target(), f = d => { const n = node(c.i + DIR[d][0], c.j + DIR[d][1]); return hyp(n[0] - t.x, n[1] - t.y); }; return o.sort((a, b) => f(a) - f(b))[0]; }
  return Math.random() < (c.k === 'bus' ? 1 : .5) && o.includes(c.d) ? c.d : pick(o);
}
const ahead = (x, y) => (x - cam.x) * Math.cos(cam.yaw) + (y - cam.z) * Math.sin(cam.yaw) > 0;
function spawnOnRoad(kind, mode, near, far, any) {
  const t = target(), ci = Math.round((t.x - H2) / P), cj = Math.round((t.y - H2) / P);
  for (let n = 0; n < 40; n++) {
    const d = Math.random() * 4 | 0, i = ci + Math.round(rnd(-4, 4)), j = cj + Math.round(rnd(-4, 4)); if (!onIsland(i, j) || !onIsland(i - DIR[d][0], j - DIR[d][1])) continue;
    const [x, y] = node(i, j), f = rnd(14, P - 14), px = x - DIR[d][0] * f + OFF[d][0], py = y - DIR[d][1] * f + OFF[d][1], q = hyp(px - t.x, py - t.y);
    if (q < near || q > far || !any && q < near * 2 && ahead(px, py) || cars.some(c => hyp(c.x - px, c.y - py) < 12)) continue;
    const c = newCar(kind, px, py, d * Math.PI / 2, mode); Object.assign(c, { i, j, d, sp: 8 }); c.nd = chooseDir(c); cars.push(c); return c;
  }
}
function spawnPed(near, any) {
  const t = target();
  for (let n = 0; n < 30; n++) {
    const i = Math.floor(t.x / P + rnd(-1.6, 1.6)), j = Math.floor(t.y / P + rnd(-1.6, 1.6)), e = Math.random() * 4 | 0, in_ = pick([2.2, 3.1, 3.8]), s = B - in_ * 2, f = rnd(0, s), x0 = i * P + R + in_, y0 = j * P + R + in_; if (i < 0 || j < 0 || i >= N || j >= N) continue;
    const [x, y] = [[x0 + f, y0], [x0 + s, y0 + f], [x0 + s - f, y0 + s], [x0, y0 + s - f]][e], q = hyp(x - t.x, y - t.y); if (q < near || q > 85 || !any && q < 45 && ahead(x, y)) continue;
    peds.push({ x, y, h: CURB, x0, y0, s, e, cw: Math.random() < .5 ? 1 : -1, v: rnd(1.15, 1.7), sp: 1.3, a: rnd(0, 6), look: look(), walk: rnd(0, 9), down: 0, dmax: 1, flee: 0, fa: 0 }); return;
  }
}

// ---------- משימות ----------
let M = null, next = 1.5; const dist1 = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const roadPoint = () => { const i = Math.random() * (N + 1) | 0, m = (Math.random() * N | 0) * P + R + B / 2; return Math.random() < .5 ? { x: i * P + H2, y: m } : { x: m, y: i * P + H2 }; };
const chain = (n, min, max) => { const o = []; let q = target(); for (let k = 0; k < n; k++) { let p; for (let t = 0; t < 90; t++) { p = roadPoint(); const d = dist1(p, q); if (d > min && d < max) break; } o.push(p); q = p; } return o; };
function startMission() {
  const n = S.mission, up = Math.max(0, n - 4);
  if (n === 0) M = { type: 'car', name: 'הרכב הראשון', text: 'מכונית הספורט הוורודה לידכם. היכנסו אליה', pay: 100 };
  else if (n === 3) { M = { type: 'escape', name: 'חום בעיר', text: 'ברחו מהמשטרה עד שהכוכבים נעלמים', pay: 800 }; setStars(3); }
  else if (n === 2 || n > 3 && n % 3 === 2) M = { type: 'race', name: 'מרוץ החוף', text: 'עברו בכל הנקודות', pts: chain(6, 60, 220), at: 0, pay: 500 + up * 60 };
  else M = { type: 'drop', name: n % 2 ? 'משלוח דחוף' : 'נוסע ממהר', text: n % 2 ? 'אספו את החבילה' : 'אספו את הנוסע', pts: chain(2, 120, 420), at: 0, pay: 250 + up * 60 };
  say(M.name, M.text); beep([440, 660], .1);
}
function endMission(ok, why) {
  if (ok) { S.money += M.pay; S.mission++; say('המשימה הושלמה', '\u2066+$' + M.pay + '\u2069' + (S.mission === 4 ? ' · סיימתם את הסיפור. מכאן העיר שלכם' : '')); beep([523, 659, 784, 1046], .12); } else { say('המשימה נכשלה', why); beep([300, 220], .2); }
  M = null; next = 4; save();
}
const goal = () => !M ? null : M.pts ? M.pts[M.at] : M.type === 'car' && !me.car ? cars.find(c => c.first) : null;
function stepMission(dt) {
  if (!M) { if ((next -= dt) < 0) startMission(); return; } if (M.type === 'car' && me.car || M.type === 'escape' && !S.stars) return endMission(true); if (!M.pts) return;
  const t = target(), p = M.pts[M.at]; if (M.left !== undefined && (M.left -= dt) <= 0) return endMission(false, 'נגמר הזמן');
  if (hyp(p.x - t.x, p.y - t.y) < 6.5) { M.at++; beep([880], .08); if (M.at === M.pts.length) return endMission(true); if (M.at === 1) { let d = 0; for (let k = 1; k < M.pts.length; k++) d += dist1(M.pts[k], M.pts[k - 1]) + 25; M.left = d / 11 + 15; if (M.type === 'drop') M.text = 'הגיעו ליעד בזמן'; } }
}
const cr = v => clamp(Math.round((v - H2) / P), 0, N) * P + H2; // הכביש הקרוב
function route(t, q) { // ניווט לאורך הכבישים
  const qV = Math.abs(q.x - cr(q.x)) < 1, sw = o => qV ? o : { x: o.y, y: o.x }, a = sw(t), b = sw(q); let r;
  if (Math.abs(a.x - b.x) < H2) r = [b]; else if (Math.abs(a.y - cr(a.y)) < H2) r = [{ x: b.x, y: cr(a.y) }, b];
  else { const k = (a.y - H2) / P, y = clamp(b.y > a.y ? Math.ceil(k) : Math.floor(k), 0, N) * P + H2; r = [{ x: cr(a.x), y }, { x: b.x, y }, b]; } return r.map(sw);
}

// ---------- משטרה ----------
function setStars(n) { n = clamp(n, 0, 5); if (n > S.stars) beep([700, 500, 700], .09); S.stars = n; S.cool = 0; }
let crimeT = -9; const crime = () => { if (S.t - crimeT > 2) { crimeT = S.t; setStars(S.stars + 1); } };
const inSolid = (x, y, r, z = 0) => { for (const s of cellSolids(x, y)) if (!s.post && s.z > z && x > s.x - r && x < s.x + s.w + r && y > s.y - r && y < s.y + s.h + r) return true; return false; };
function clearLine(ax, ay, bx, by) { const n = Math.ceil(hyp(bx - ax, by - ay) / 1.4); for (let k = 1; k < n; k++) if (inSolid(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, 1)) return false; return true; }
function stepPolice(dt) {
  const t = target(), cops = cars.filter(c => c.mode === 'cop');
  if (!S.stars) { S.bust = 0; for (const c of cops) { c.mode = 'ai'; nearNode(c); } return; }
  if (cops.length < S.stars) spawnOnRoad('police', 'cop', 45, 130); let near = 1e9; for (const c of cops) near = Math.min(near, hyp(c.x - t.x, c.y - t.y));
  if (me.room) near = near * 2 + 12; // בתוך חנות קשה יותר למצוא אתכם
  if (near > 42) { if ((S.cool += dt) > 6) setStars(S.stars - 1); } else S.cool = Math.max(0, S.cool - dt * 2);
  S.bust = near < 5 && !me.room && (!me.car || me.car.sp < 2.5) ? S.bust + dt / 2.1 : Math.max(0, S.bust - dt);
  if (S.bust >= 1) {
    const fine = Math.min(S.money, Math.max(50, Math.round(S.money * .15))); S.money -= fine; S.bust = 0; setStars(0); if (M) { M = null; } next = 5; if (me.car) { me.car.mode = 'parked'; me.car = null; }
    fade(() => { outside(); cars = cars.filter(c => c.mode !== 'cop'); me.x = station.x; me.y = station.y; me.h = CURB; giveCar(); snapCam(); }); say('נתפסתם', 'הקנס: \u2066$' + fine + '\u2069'); beep([300, 220, 150], .2); save();
  }
}
const fade = f => { $('fade').style.opacity = 1; setTimeout(() => { f(); $('fade').style.opacity = 0; }, 230); };
function giveCar() { const c = newCar('sport', me.x - 4.1, me.y - 2, -Math.PI / 2, 'parked'); c.col = 0xff2e88; c.keep = true; cars = cars.filter(o => o === me.car || hyp(o.x - c.x, o.y - c.y) > 6); cars.push(c); return c; }
function nearNode(c) {
  let best = 1e9; for (let d = 0; d < 4; d++) for (let k = 0; k < 2; k++) { const i = clamp(Math.round((c.x - H2) / P) + DIR[d][0] * k, 0, N), j = clamp(Math.round((c.y - H2) / P) + DIR[d][1] * k, 0, N), [x, y] = node(i, j), q = hyp(x - c.x, y - c.y) + Math.abs(angDiff(c.a, Math.atan2(y - c.y, x - c.x))) * 7; if (q < best && clearLine(c.x, c.y, x, y)) { best = q; c.i = i; c.j = j; c.d = Math.abs(x - c.x) > Math.abs(y - c.y) ? (x > c.x ? 0 : 2) : y > c.y ? 1 : 3; } }
  c.nd = chooseDir(c); c.free = false;
}

// ---------- פיזיקה ----------
const streetPush = (o, r) => pushOut(o, r);
function pushOut(o, r) {
  let nx = 0, ny = 0; for (const s of cellSolids(o.x, o.y)) {
    if (o.x < s.x - r || o.x > s.x + s.w + r || o.y < s.y - r || o.y > s.y + s.h + r) continue; const cx = clamp(o.x, s.x, s.x + s.w), cy = clamp(o.y, s.y, s.y + s.h); let dx = o.x - cx, dy = o.y - cy; const d = hyp(dx, dy); if (d > r) continue;
    if (d < .001) { const e = [o.x - s.x, s.x + s.w - o.x, o.y - s.y, s.y + s.h - o.y], m = Math.min(...e), k = e.indexOf(m); dx = [-1, 1, 0, 0][k]; dy = [0, 0, -1, 1][k]; o.x += dx * (m + r); o.y += dy * (m + r); nx = dx; ny = dy; } else { o.x += dx / d * (r - d); o.y += dy / d * (r - d); nx = dx / d; ny = dy / d; }
  }
  const J = EST; if (r < .5 && o.x > J.jx0 + 2 && Math.abs(o.y - J.jz) < J.jw + (o.x > W + SAND - 2 ? 9 : 0)) { if (o.x > W + SAND - 2.05) { const y = clamp(o.y, J.jz - J.jw + .15, J.jz + J.jw - .15); o.y = y; o.x = Math.min(o.x, J.jx1 - .2); return null; } }
  const lo = 2 - SAND, hi = W + SAND - 2; if (o.x < lo) { o.x = lo; nx = 1; } if (o.x > hi) { o.x = hi; nx = -1; } if (o.y < lo) { o.y = lo; ny = 1; } if (o.y > hi) { o.y = hi; ny = -1; } return nx || ny ? [nx, ny] : null;
}
function wallHit(c) { let hit = 0; for (const f of SPEC[c.k].cs) { const o = { x: c.x + Math.cos(c.a) * f, y: c.y + Math.sin(c.a) * f }, ox = o.x, oy = o.y, n = pushOut(o, SPEC[c.k].r); if (n) { c.x += o.x - ox; c.y += o.y - oy; const v = c.vx * n[0] + c.vy * n[1]; if (v < 0) { c.vx -= v * 1.25 * n[0]; c.vy -= v * 1.25 * n[1]; hit = Math.max(hit, -v); } } } return hit; }
const puff = (x, y, h, s, c, t = 1, up = 1) => { if (smoke.length < 60) smoke.push({ x, y, h, s, c, t, m: t, vx: rnd(-.8, .8), vy: rnd(-.8, .8), up }); };
function hurt(v, x, y) { if (v < 5) return; const c = me.car; c.hp = Math.max(0, c.hp - v * .9); shake = Math.min(.5, v * .022); thud(v); for (let k = 0; k < 7; k++) puff(x + rnd(-.5, .5), y + rnd(-.5, .5), .7, .25, 0xffc860, .35, 3); if (!c.hp) say('הרכב הושבת', 'צאו ומצאו רכב אחר'); }
const TOP = { sport: 46, conv: 44, jeep: 34, pickup: 36, taxi: 34, police: 44, ambu: 33, bus: 23 };
function sway(c, dt, acc, lat) { c.pitch += (clamp(acc * .0035, -.035, .035) - c.pitch) * ease(6, dt); c.roll += (clamp(lat * .0045, -.06, .06) - c.roll) * ease(6, dt); c.h += (groundH(c.x, c.y) - c.h) * ease(16, dt); c.spin += (c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a)) / SPEC[c.k].wr * dt; }
function drive(c, dt) {
  const s = stick(), cos = Math.cos(c.a), sin = Math.sin(c.a), f0 = c.vx * cos + c.vy * sin; let f = f0, l = -c.vx * sin + c.vy * cos; const sand = c.x < 0 || c.y < 0 || c.x > W + 6 || c.y > W, max = TOP[c.kind] * (sand ? .5 : 1), m = Math.min(1, hyp(s.x, s.y));
  const gas = c.hp <= 0 ? 0 : s.kb ? -s.y : m < .18 ? 0 : s.y > .55 ? -s.y : m; c.st += (clamp(s.x * (s.kb ? 1 : 1.15), -1, 1) - c.st) * ease(s.kb ? 6 : 11, dt);
  if (gas > 0) f += (f < 0 ? 24 : 13.5 * (1 - f / max)) * gas * dt; else if (gas < 0) f += (f > .5 ? 26 : 7 * (1 + f / 10)) * gas * dt; else f -= f * Math.min(1, dt * .55); if (f > max) f -= (f - max) * dt * 2.5; if (input.drift) f -= f * dt * .55;
  const g = Math.abs(f), rate = c.st * Math.min(1, g / 6) * 2.35 / (1 + g / 24) * Math.sign(f || 1) * (input.drift ? 1.5 : 1); c.a += rate * dt; l *= Math.exp(-dt * (input.drift ? 1.3 : 7.5));
  const C = Math.cos(c.a), Z = Math.sin(c.a), vx = f * cos - l * sin, vy = f * sin + l * cos, F = vx * C + vy * Z, G = (-vx * Z + vy * C) * (input.drift ? .99 : .88); c.vx = F * C - G * Z; c.vy = F * Z + G * C; c.x += c.vx * dt; c.y += c.vy * dt; c.sp = hyp(c.vx, c.vy);
  if (Math.abs(G) > 3.2 && c.sp > 6) for (const e of [-.75, .75]) { const x = c.x - C * 1.35 - Z * e, y = c.y - Z * 1.35 + C * e; skid(x, y, c.h, Math.atan2(c.vy, c.vx)); if (Math.random() < .3) puff(x, y, .2, .7, 0xe6dfe0, .8, .7); }
  sway(c, dt, (f - f0) / dt, -rate * F); const h = wallHit(c); if (h) hurt(h, c.x + C * 2, c.y + Z * 2);
}
// ---------- שיט ----------
const seaLvl = (x, y) => SEA + .05 + Math.sin(S.t * 1.3 + x * .12 + y * .09) * .07 + Math.sin(S.t * 2.1 + y * .21) * .035;
function keepSea(c) { // לא עולים על החוף, על המזח או על הגלגל הענק
  let hit = 0; const push = (x0, y0, x1, y1) => { if (c.x <= x0 || c.x >= x1 || c.y <= y0 || c.y >= y1) return; const e = [c.x - x0, x1 - c.x, c.y - y0, y1 - c.y], i = e.indexOf(Math.min(...e)), n = [[-1, 0], [1, 0], [0, -1], [0, 1]][i]; c.x += n[0] * e[i]; c.y += n[1] * e[i]; const v = c.vx * n[0] + c.vy * n[1]; if (v < 0) { c.vx -= v * 1.2 * n[0]; c.vy -= v * 1.2 * n[1]; hit = -v; } }, k = SAND + 13, r = RIDE[c.k].r;
  push(-k, -k, W + k, W + k); push(W, EST.jz - EST.jw - r - .15, EST.jx1 + r + .3, EST.jz + EST.jw + r + .15); const pz = 5 * P + H2; push(W, pz - 9 - r, W + 151 + r, pz + 9 + r); const m = 460; c.x = clamp(c.x, -SAND - m, W + SAND + m); c.y = clamp(c.y, -SAND - m, W + SAND + m); return hit;
}
function sail(c, dt) {
  const s = me.car === c ? stick() : { x: 0, y: 0 }, C0 = Math.cos(c.a), Z0 = Math.sin(c.a), top = RIDE[c.k].top, m = Math.min(1, hyp(s.x, s.y)); let f = c.vx * C0 + c.vy * Z0, l = -c.vx * Z0 + c.vy * C0; const gas = me.car !== c || c.hp <= 0 ? 0 : s.kb ? -s.y : m < .18 ? 0 : s.y > .55 ? -s.y : m;
  c.st += (clamp(s.x * 1.1, -1, 1) - c.st) * ease(5, dt); f += (gas > 0 ? 9.5 * gas * (1 - f / top) : gas * 5 * (1 + Math.min(0, f) / 6)) * dt; if (gas <= 0) f *= Math.exp(-dt * .45); l *= Math.exp(-dt * (input.drift ? .7 : 2.1)); const rate = c.st * Math.min(1, Math.abs(f) / 4) * (c.k === 'ski' ? 1.75 : 1.15) * Math.sign(f || 1) / (1 + Math.abs(f) / 60); c.a += rate * dt; const C = Math.cos(c.a), Z = Math.sin(c.a); c.vx = f * C0 - l * Z0; c.vy = f * Z0 + l * C0; if (me.car !== c && c.sp < .3) c.vx = c.vy = 0; c.x += c.vx * dt; c.y += c.vy * dt; c.sp = hyp(c.vx, c.vy); const h = keepSea(c); if (h > 6 && me.car === c) hurt(h * .7, c.x + C * 2, c.y + Z * 2);
  const g = Math.min(1, c.sp / 14); c.h = seaLvl(c.x, c.y) - (c.k === 'boat' ? .1 : 0) + g * (.07 + Math.abs(Math.sin(S.t * 6.2)) * .09 * g); c.pitch += (g * .11 + Math.sin(S.t * 1.7 + c.x) * .02 + Math.sin(S.t * 6.2) * .025 * g - c.pitch) * ease(5, dt); c.roll += (rate * g * (c.k === 'ski' ? .34 : .2) + Math.sin(S.t * 1.1) * .025 - c.roll) * ease(5, dt);
  if (c.sp > 3 && smoke.length < 56) { const L = RIDE[c.k].L / 2; for (const e of [-1, 1]) if (Math.random() < g * .8 + .1) puff(c.x - C * L * .9 - Z * e * .5, c.y - Z * L * .9 + C * e * .5, SEA + .2, .45 + g * .4, 0xf2fbff, .6, .8 + g), smoke.length && (smoke[smoke.length - 1].vx = c.vx * .72 - Z * e * 1.6, smoke[smoke.length - 1].vy = c.vy * .72 + C * e * 1.6); if (g > .5 && Math.random() < .5) puff(c.x + C * L * .2 - Z * L * .3, c.y + Z * L * .2 + C * L * .3, SEA + .25, .35, 0xffffff, .4, 1.4), smoke.length && (smoke[smoke.length - 1].vx = c.vx * .8, smoke[smoke.length - 1].vy = c.vy * .8); }
}
const red = c => (Math.floor(S.t / 8) + c.d) % 2 === 1;
function stepAI(c, dt) {
  const t = target(), cop = c.mode === 'cop', dT = hyp(t.x - c.x, t.y - c.y); let tx, ty, top = cop ? 27 + S.stars * 2 : 10.5;
  if (cop && dT < 26 && clearLine(c.x, c.y, t.x, t.y)) { tx = t.x + (t.vx || 0) * .25; ty = t.y + (t.vy || 0) * .25; c.free = true; if (!me.car && dT < 5) top = 0; else if (dT < 7) top = Math.max(2.5, hyp(t.vx || 0, t.vy || 0) * .95); }
  else {
    if (c.free) nearNode(c);[tx, ty] = turnPoint(c); let d = hyp(tx - c.x, ty - c.y); if (d < (cop ? 4 : 2)) { c.d = c.nd; c.i += DIR[c.d][0]; c.j += DIR[c.d][1]; c.nd = chooseDir(c);[tx, ty] = turnPoint(c); d = 60; } else if (d < 15 && c.d % 2 !== c.nd % 2) top *= cop ? .45 : .55;
    if (!cop) { const n = node(c.i, c.j), q = (n[0] - c.x) * DIR[c.d][0] + (n[1] - c.y) * DIR[c.d][1]; if (red(c) && q > 12.6 && q < 24) top = Math.min(top, Math.max(0, (q - 13.6) * .9)); }
  }
  const d = angDiff(c.a, Math.atan2(ty - c.y, tx - c.x)), C = Math.cos(c.a), Z = Math.sin(c.a); if (Math.abs(d) > .5) top *= .55;
  if (!cop) { let gap = 99; const see = o => { const x = o.x - c.x, y = o.y - c.y, f = x * C + y * Z; if (f > .8 && f < 20 && Math.abs(-x * Z + y * C) < 1.75) gap = Math.min(gap, f - (SPEC[c.k].L - 4.6) / 2 - (o.k ? (SPEC[o.k].L - 4.6) / 2 : 0)); }; if (c.ghost <= 0) { see(t); for (const o of cars) if (o !== c) see(o); } c.ghost -= dt; if (gap < 16) top = Math.min(top, Math.max(0, (gap - 6.2) * 1.2)); if (top < .3 && gap < 7) { c.wait += dt; if (c.wait > 11) { c.wait = 0; c.ghost = 1.6; } } else c.wait = 0; }
  const s0 = c.sp; c.sp += clamp(top - c.sp, -(cop ? 22 : 13) * dt, (cop ? 14 : 4.5) * dt); const r = (cop ? 2.8 : 2.4) * clamp(c.sp / 5, 0, 1), da = clamp(d, -r * dt, r * dt); c.a += da; c.st += (clamp(d * 1.6, -1, 1) - c.st) * ease(8, dt); c.kx *= Math.exp(-dt * 3); c.ky *= Math.exp(-dt * 3);
  c.vx = Math.cos(c.a) * c.sp + c.kx; c.vy = Math.sin(c.a) * c.sp + c.ky; const ox = c.x, oy = c.y; c.x += c.vx * dt; c.y += c.vy * dt; if (wallHit(c) > 2.5) c.sp *= .7; sway(c, dt, (c.sp - s0) / dt, -da / dt * c.sp);
  if (!cop && top > 3 && dT > 30) { c.stuck = hyp(c.x - ox, c.y - oy) < 1 * dt ? c.stuck + dt : 0; if (c.stuck > 4) c.dead = true; } if (cop && dT > 9) { c.stuck = hyp(c.x - ox, c.y - oy) < 1.2 * dt ? c.stuck + dt : 0; if (c.stuck > 1.6) c.dead = true; }
}
function carHits() {
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j]; if (a.boat || b.boat || Math.abs(a.x - b.x) > 9 || Math.abs(a.y - b.y) > 9 || a.mode === b.mode && a.mode !== 'cop') continue;
    const RR = SPEC[a.k].r + SPEC[b.k].r + .06; for (const p of SPEC[a.k].cs) for (const q of SPEC[b.k].cs) {
      const dx = b.x + Math.cos(b.a) * q - a.x - Math.cos(a.a) * p, dy = b.y + Math.sin(b.a) * q - a.y - Math.sin(a.a) * p, d = hyp(dx, dy) || 1; if (d > RR) continue; const nx = dx / d, ny = dy / d, o = (RR - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v <= 0) continue;
      for (const [c, s] of [[a, -1], [b, 1]]) { c.vx += nx * v * .55 * s; c.vy += ny * v * .55 * s; if (c.mode !== 'player') { c.kx += nx * v * .55 * s; c.ky += ny * v * .55 * s; c.sp *= .8; c.a += rnd(-.02, .02) * v * .3; } }
      const pl = a.mode === 'player' ? b : b.mode === 'player' ? a : null; if (pl) { hurt(v * (pl.mode === 'cop' ? .6 : 1), a.x + dx / 2, a.y + dy / 2); if (v > 9 && (pl.mode === 'cop' || pl.kind === 'police' || pl.mode === 'ai' && Math.random() < .5)) crime(); }
    }
  }
}
const mob = () => me.room ? me.room.folk || [] : peds, same = p => (p.lvl || 0) === (me.lvl || 0) && !me.esc;
const stepPeds = dt => stepCrowd(peds, dt, null);
function stepCrowd(list, dt, R) { // R = קניון, או null לרחוב
  const c = R ? null : me.car, pushOut = (o, r) => { if (R) [o.x, o.y] = R.from(...R.push(o)); else streetPush(o, r); }; for (const p of list) {
    p.h += ((R ? CURB + R.fy(p) : groundH(p.x, p.y)) - p.h) * ease(14, dt); stepFight(p, dt); if (p.down > 0) { p.down -= dt; p.sp = 0; continue; }
    if (c && c.sp > 3.5) { const dx = p.x - c.x, dy = p.y - c.y, d = hyp(dx, dy); if (d < 1.9) { p.down = p.dmax = 4; p.x += c.vx * .12; p.y += c.vy * .12; pushOut(p, .35); thud(6); crime(); continue; } if (d < 11 && p.flee <= 0 && dx * c.vx + dy * c.vy > 0) { const s = Math.sign(-c.vy * dx + c.vx * dy) || 1; p.flee = 1; p.fa = Math.atan2(c.vx * s, -c.vy * s); } }
    if (p.stag > 0) { p.stag -= dt; p.x += p.px * dt; p.y += p.py * dt; const q = Math.exp(-dt * 5); p.px *= q; p.py *= q; p.sp = hyp(p.px, p.py) * .5; p.walk -= p.sp * dt * 3; pushOut(p, .3); continue; }
    if (p.foe > 0) { // מחזיר מלחמה
      p.foe -= dt; const dx = me.x - p.x, dy = me.y - p.y, d = hyp(dx, dy); if (me.car || me.room !== R || R && !same(p) || me.down > 0 || d > 14) p.foe = 0; else { const a = Math.atan2(dy, dx), v = d > 1.15 ? d > 3 ? 4.6 : 2 : 0; p.gt = 1; p.a += angDiff(p.a, a) * ease(10, dt); p.sp += (v - p.sp) * ease(9, dt); p.x += Math.cos(p.a) * p.sp * dt; p.y += Math.sin(p.a) * p.sp * dt; p.walk += p.sp * dt * 3.2; pushOut(p, .3); if (d < 1.35 && !p.atk && (p.wait -= dt) < 0) { p.wait = rnd(.7, 1.5); swing(p, Math.random() * 3 | 0); } continue; }
    }
    let v = p.v, a; if (p.flee > 0) { p.flee -= dt; v = R ? 3.8 : 5.2; a = p.fa; } else if (R) { const q = R.from(...p.path[p.e]); if (p.idle > 0) { p.idle -= dt; v = 0; a = p.a; } else a = Math.atan2(q[1] - p.y, q[0] - p.x); if (hyp(q[0] - p.x, q[1] - p.y) < .7) { p.e = (p.e + p.cw + p.path.length) % p.path.length; if (Math.random() < .35) p.idle = rnd(2, 6); } } else { const k = [[p.x0 + p.s, p.y0], [p.x0 + p.s, p.y0 + p.s], [p.x0, p.y0 + p.s], [p.x0, p.y0]], q = k[p.cw > 0 ? p.e : (p.e + 3) % 4]; if (hyp(q[0] - p.x, q[1] - p.y) < .5) { p.e = (p.e + p.cw + 4) % 4; continue; } a = Math.atan2(q[1] - p.y, q[0] - p.x); }
    p.sp += (v - p.sp) * ease(8, dt); p.a += angDiff(p.a, a) * ease(8, dt); p.x += Math.cos(a) * p.sp * dt; p.y += Math.sin(a) * p.sp * dt; pushOut(p, .3); p.walk += p.sp * dt * (3.9 - Math.min(1.9, p.sp * .3));
  }
}
// ---------- קרב ידיים ----------
function swing(p, k) { p.atk = { k, t: 0, done: false }; p.gt = 1.6; whoosh(); }
function stepFight(p, dt) {
  p.hit = Math.max(0, (p.hit || 0) - dt); p.gt = Math.max(0, (p.gt || 0) - dt); p.grd = (p.grd || 0) + ((p.gt > 0 && !(p.down > 0) ? 1 : 0) - (p.grd || 0)) * ease(p.gt > 0 ? 20 : 7, dt); if (!p.atk) return; if (p.down > 0 || p !== me && p.stag > 0) { p.atk = null; return; }
  const a = p.atk, k = PUNCH[a.k]; a.t += dt; if (!a.done && a.t >= k.hit) { a.done = true; if (p === me) { const q = foeNear(1.5, 1.0); if (q) strike(me, q, k); } else if (!me.car && me.down <= 0 && me.z < .7 && hyp(me.x - p.x, me.y - p.y) < 1.5) strike(p, me, k); } if (a.t >= k.T) p.atk = null;
}
function foeNear(r, w) { let b = null, m = 1e9; for (const p of mob()) { if (p.down > 0 || !same(p)) continue; const d = hyp(p.x - me.x, p.y - me.y), o = Math.abs(angDiff(me.a, Math.atan2(p.y - me.y, p.x - me.x))); if (d < r && (o < w || d < .5) && d + o < m) { m = d + o; b = p; } } return b; }
function strike(p, q, k) {
  const a = Math.atan2(q.y - p.y, q.x - p.x), C = Math.cos(a), Z = Math.sin(a), big = !!k.hook; q.hit = .55; q.hd = k.s; q.a += angDiff(q.a, a + Math.PI) * .85; puff(q.x - C * .16, q.y - Z * .16, q.h + 1.58, .13, 0xfff0d8, .16, .2); slap(big); shake = Math.max(shake, big ? .07 : .035);
  if (q === me) { me.gt = 1.5; me.hp -= big ? 14 : 8; me.px = C * 1.6; me.py = Z * 1.6; if (me.hp <= 0) { me.hp = 45; me.down = me.dmax = 3.4; me.atk = null; thud(8); say('הופלת', 'קומו, או תברחו'); for (const o of mob()) o.foe = 0; } return; }
  if (q.hp === undefined) { q.hp = 3; q.brave = q.look.k === 'cop' || q.look.k === 'copf' || Math.random() < .4; } q.hp -= big ? 1.5 : 1; q.px = C * (big ? 3.4 : 2.1); q.py = Z * (big ? 3.4 : 2.1); q.stag = .5; q.atk = null; const cop = q.look.k === 'cop' || q.look.k === 'copf';
  if (q.hp <= 0) { q.down = q.dmax = 6.5; q.x += C * .15; q.y += Z * .15; q.hp = 3; q.foe = 0; q.brave = false; q.flee = 7; q.fa = a; setTimeout(() => thud(9), 480); crime(); } else if (q.brave) { q.foe = 14; q.wait = .55; } else { q.flee = 6; q.fa = a + rnd(-.4, .4); } if (cop) crime();
  for (const o of mob()) if (o !== q && !(o.down > 0) && !(o.foe > 0) && o.flee <= 0 && hyp(o.x - q.x, o.y - q.y) < 9) { o.flee = rnd(2, 4); o.fa = Math.atan2(o.y - q.y, o.x - q.x); }
}
function punch() { if (!S.run || me.car || me.down > 0 || busy) return; if (me.atk) { me.next = true; return; } if (S.t > me.comboT) me.combo = 0; const q = foeNear(2.6, 2); if (q) { me.a = Math.atan2(q.y - me.y, q.x - me.x); } me.lunge = q ? clamp((hyp(q.x - me.x, q.y - me.y) - .7) / .16, 0, 7) : 1.2; swing(me, me.combo % 3); me.combo++; me.comboT = S.t + 1.1; }
function jump() { if (!S.run || me.car || me.down > 0 || me.air || busy) return; me.vz = 4.5; me.air = .01; me.atk = null; whoosh(); }
function stepMe(dt) {
  me.g = me.g === undefined ? me.h : me.g + ((me.room ? CURB + (me.room.fy ? me.room.fy(me) : me.room.y) : groundH(me.x, me.y)) - me.g) * ease(14, dt); me.land = Math.max(0, me.land - dt); if (me.air) { me.vz -= 12.5 * dt; me.z += me.vz * dt; me.air = Math.min(1, me.air + dt * 6); if (me.vz < -2.6) me.air = Math.max(.35, me.air - dt * 9); if (me.z <= 0) { me.z = me.vz = me.air = 0; me.land = .22; thud(3); } } me.h = me.g + me.z;
  stepFight(me, dt); if (S.t - (me.hurtT || 0) > 0 && me.hp < 100 && !(me.hit > 0) && !mob().some(p => p.foe > 0)) me.hp = Math.min(100, me.hp + dt * 7); if (!me.atk && me.next) { me.next = false; punch(); }
  if (me.px || me.py) { me.x += me.px * dt; me.y += me.py * dt; const q = Math.exp(-dt * 7); me.px = Math.abs(me.px) < .05 ? 0 : me.px * q; me.py = Math.abs(me.py) < .05 ? 0 : me.py * q; } if (me.atk && me.atk.t < PUNCH[me.atk.k].hit) { const v = me.lunge * dt; me.x += Math.cos(me.a) * v; me.y += Math.sin(me.a) * v; }
  for (const p of mob()) { if (p.down > 0 || !same(p)) continue; const dx = me.x - p.x, dy = me.y - p.y, d = hyp(dx, dy); if (d < .62 && d > .01 && me.z < 1) { me.x += dx / d * (.62 - d); me.y += dy / d * (.62 - d); } }
  if (me.down > 0) { me.down -= dt; me.sp = 0; return; }
  const s = stick(), m = Math.min(1, hyp(s.x, s.y)), rn = input.run || input.keys.ShiftLeft || input.keys.ShiftRight; let v = 0; if ((m > .15 || input.held) && !me.atk) { const a = m > .15 ? cam.yaw + Math.atan2(s.x, -s.y) : cam.yaw; v = rn ? 6.3 : m < .5 ? 1.4 : 2.5; if (me.gt > 0 && !rn) v = Math.min(v, 2); me.a += angDiff(me.a, a) * ease(11, dt); if (cam.hold <= 0) cam.yaw += Math.sin(a - cam.yaw) * dt * 1.1; }
  me.sp += (v - me.sp) * ease(9, dt); me.x += Math.cos(me.a) * me.sp * dt; me.y += Math.sin(me.a) * me.sp * dt; me.walk += me.sp * dt * (3.9 - Math.min(1.9, me.sp * .3)); if (me.room) return inRoom(dt); if (tryDoor()) return; pushOut(me, .34);
  for (const c of cars) { if (hyp(c.x - me.x, c.y - me.y) > 6.5) continue; const C = Math.cos(c.a), Z = Math.sin(c.a), dx = me.x - c.x, dy = me.y - c.y, f = dx * C + dy * Z, l = -dx * Z + dy * C, hl = SPEC[c.k].L / 2 + .3, hw = SPEC[c.k].W / 2 + .3; if (Math.abs(f) > hl || Math.abs(l) > hw) continue; if (c.sp > 7) { me.down = me.dmax = 2.2; me.x += c.vx * .2; me.y += c.vy * .2; thud(9); shake = .3; break; } let F = f, L = l; if (hw - Math.abs(l) < hl - Math.abs(f)) L = Math.sign(l) * hw; else F = Math.sign(f) * hl; me.x = c.x + F * C - L * Z; me.y = c.y + F * Z + L * C; }
}
// ---------- חנויות פתוחות: החדר נבנה כשמתקרבים, רואים אותו דרך החלון ונכנסים ברגל ----------
const NAME = { Villa: 'וילה', Hotel: 'מלון', Offices: 'בניין משרדים', Apartments: 'בניין דירות', Warehouse: 'מחסן', 'Neon Bay Mall': 'קניון ניאון ביי', 'Surf Mansion': 'בית הגולשת' }, title = d => NAME[d.s.n] || d.s.n, live = []; let busy = false, roomT = 0;
const around = (x, y, m) => { const S2 = new Set(), o = []; for (const a of [-m, 0, m]) for (const b of [-m, 0, m]) { const l = doorsNear(x + a, y + b); if (S2.has(l)) continue; S2.add(l); for (const d of l) { const q = hyp(d.x - x, d.y - y); if (q < m) o.push([q, d]); } } return o.sort((a, b) => a[0] - b[0]); };
const nearDoor = () => { if (me.room || me.car) return null; const r = live.find(r => hyp(r.d.x - me.x, r.d.y - me.y) < 3.4); return r ? r.d : null; };
function close(r) { live.splice(live.indexOf(r), 1); panes(r.d, true); scene.remove(r.g); r.free(); }
function open(d) { const r = d.s.mall ? openMall(d) : buildRoom(d, photo); scene.add(r.g); panes(d, false); live.push(r); return r; }
let villaD = null;
function openMall(d) {
  if (d.s.mall === 2) { const r = buildHouse(d, photo), path = [[13, -9.8], [13, -14], [9.6, -16.6], [5, -16.4], [9.6, -16.6], [13, -14], [18, -13], [18, -10]], [x, y] = r.from(...path[1]); r.folk.push({ x, y, h: CURB, lvl: 0, path, e: 2, cw: 1, v: 1.1, sp: 0, a: 0, look: look('dress'), walk: 0, down: 0, dmax: 1, flee: 0, fa: 0, idle: 2 }); return r; } // קניון עם אנשים שמסתובבים בשתי הקומות
  const r = buildMall(d, photo), P0 = [[10.6, -5.6], [15, -4.6], [20, -6.6], [25, -4.6], [29.6, -5.6], [30, -14], [29.8, -24], [28.6, -30.2], [20, -30.4], [11.6, -30.2], [10.3, -24], [10.2, -14]], P1 = [[10.2, -5], [20, -4.6], [30, -5], [30, -14], [30, -24], [29.8, -30.8], [20, -30.7], [10.2, -30.8], [10.2, -20]]; r.ding = () => beep([1320, 1050], .13);
  for (let k = 0; k < 11; k++) { const l = k % 5 > 2 ? 1 : 0, path = l ? P1 : P0, e = k * 3 % path.length, [x, y] = r.from(...path[e]); r.folk.push({ x, y, h: CURB + l * r.F2, lvl: l, path, e: (e + 1) % path.length, cw: k % 2 ? 1 : -1, v: rnd(1, 1.5), sp: 0, a: k, look: look(), walk: k, down: 0, dmax: 1, flee: 0, fa: 0, idle: k % 3 ? 0 : 3 }); } return r;
}
let zoneAt = null;
function stepRooms(dt) {
  for (const r of live) if (r.mall) { r.step(dt, me, !me.car); stepCrowd(r.folk, dt, r); if (me.room === r) { const z = r.zone(me); if (z !== zoneAt) { zoneAt = z; if (z) say('', z); } } }
  hemi.intensity += ((me.room ? me.room.mall ? 1.05 : 1.7 : .8) - hemi.intensity) * ease(3.5, dt); if (me.room && me.room.level) return; const t = target(), out = !me.car;
  if ((roomT -= dt) < 0) {
    roomT = .15; const N = around(t.x, t.y, 24).filter(([, d]) => (t.x - d.x) * d.nx + (t.y - d.y) * d.nz > -.5 || me.room && me.room.d === d || d.s.mall === 2); for (const [, d] of N.slice(0, 4)) if (d.s.in) load(d.s.in).catch(() => { }); else if (d.s.mall === 1) loadMall().catch(() => { });
    const can = d => d.s.mall === 1 ? mallReady() : !d.s.in || ready(d.s.in), slow = !me.car || me.car.sp < 12, cur = me.room ? me.room.d : live[0]?.d; let a = me.room ? me.room.d : hyp(t.x - EST.x - 9, t.y - EST.z - 13) < 36 ? villaD : N.find(([q, d]) => q < 17 && can(d))?.[1]; if (!me.room && a !== villaD && cur && a && a !== cur && live.length) { const q = hyp(cur.x - t.x, cur.y - t.y); if (q < 18 && hyp(a.x - t.x, a.y - t.y) > q - 1.5 && (t.x - cur.x) * cur.nx + (t.y - cur.y) * cur.nz > -.5) a = cur; }
    const want = a && (slow || live.some(r => r.d === a)) ? [a] : []; if (a) { const b = N.find(([q, d]) => d !== a && q < 16 && can(d) && d.nx === a.nx && d.nz === a.nz && Math.abs((d.x - a.x) * a.nx + (d.y - a.y) * a.nz) < .2 && Math.abs((d.x - a.x) * a.tx + (d.y - a.y) * a.tz) < 11 && !d.s.levels && !a.s.levels); if (b && slow) want.push(b[1]); }
    for (const r of live.slice()) if (!want.includes(r.d) && r !== me.room) close(r); if (want.length) { live.sort((p, q) => want.indexOf(p.d) - want.indexOf(q.d)); const n = want.find(d => !live.some(r => r.d === d)); if (n) open(n); }
  }
  for (const r of live) { const q = hyp(r.d.x - me.x, r.d.y - me.y), go = out && (q < 2.7 || me.room === r && r.to(me.x, me.y)[1] > -4.4 && q < 5.5) || S.t < r.d.force; if (go && !r.go) beep([1320, 1050], .13); r.go = go; const o = clamp(r.open + (go ? 2.6 : -1.8) * dt, 0, 1); if (o !== r.open) { r.open = o; r.swing(o * o * (3 - 2 * o)); } }
}
function tryDoor() { for (const r of live) { const [u, v] = r.to(me.x, me.y); if (r.enter && r.enter(u, v)) { me.room = r; inRoom(); return true; } if (v < .62 && v > -.8 && Math.abs(u - r.dm) < r.dw / 2 - .12 && r.open > .3) { me.room = r; say(title(r.d), r.lv ? { villa: 'המדרגות למעלה פתוחות', hotel: 'המעלית עולה לחדרים', lobby: 'המעלית עולה למעלה' }[r.lv.furn] : ''); inRoom(); return true; } } return false; }
function inRoom(dt = 0) {
  const r = me.room; let [u, v] = r.to(me.x, me.y); const gap = !r.noDoor && Math.abs(u - r.dm) < r.dw / 2 - (v > -.55 ? -.3 : .12); if (gap && v > .66) { me.room = null; me.lvl = me.esc = 0; return; }
  if (r.mall) { [u, v] = r.push(me, dt, true); if (r.out && r.out(u, v, me)) { [me.x, me.y] = r.from(u, v); me.room = null; me.lvl = me.esc = 0; return; } if (me.esc || me.lvl) v = Math.min(v, -.7); else if (v > -.6) { v = Math.min(v, gap ? 1 : -.6); u = clamp(u, gap ? r.dm - r.dw / 2 + .3 : .4, gap ? r.dm + r.dw / 2 - .3 : r.w - .4); } u = clamp(u, .4, r.w - .4); [me.x, me.y] = r.from(u, v); return; }
  if (r.lv && r.lv.link && !busy) { const k = r.lv.link; if (u > k[0] && u < k[2] && v > k[1] && v < k[3]) return floor(1 - r.level); }
  u = clamp(u, .4, r.w - .4); for (const [a, b, c, e] of r.obst) { const m = .27; if (u > a - m && u < c + m && v > b - m && v < e + m) { const q = [u - a + m, c + m - u, v - b + m, e + m - v], i = q.indexOf(Math.min(...q)); if (i === 0) u = a - m; else if (i === 1) u = c + m; else if (i === 2) v = b - m; else v = e + m; } }
  u = clamp(u, .4, r.w - .4); v = clamp(v, -r.D + .4, gap ? 1 : -.55); if (v > -.55) u = clamp(u, r.dm - r.dw / 2 + .3, r.dm + r.dw / 2 - .3); [me.x, me.y] = r.from(u, v);
}
function floor(n) { // עולים או יורדים קומה
  busy = true; beep([520, 700], .1); fade(() => { busy = false; const o = me.room; if (!o) return; const d = o.d; let r; if (n) { close(o); r = buildRoom(d, photo, n); scene.add(r.g); } else { scene.remove(o.g); o.free(); r = open(d); } me.room = r; const [a, b] = r.from(...r.lv.at); me.x = a; me.y = b; me.h = me.g = CURB + r.y; me.a = Math.atan2(d.nz, d.nx); me.sp = 0; cam.yaw = me.a; cam.hold = 0; snap = true; say('', n ? 'קומה עליונה' : 'קומת הקרקע'); });
}
function outside() { const r = me.room; if (!r) return; me.room = null; me.lvl = me.esc = 0; if (r.level) { scene.remove(r.g); r.free(); } }
function leave() { const d = me.room.d; outside(); me.x = d.x + d.nx * 1.9; me.y = d.y + d.nz * 1.9; me.a = Math.atan2(d.nz, d.nx); cam.yaw = me.a; snap = true; beep([1050, 1320], .12); }
const camHit = (x, y, z) => { const r = me.room; if (!r) return inSolid(x, y, .35, z); if (r.mall) return r.hit(x, y, z + me.h - CURB); const [u, v] = r.to(x, y); if (!r.noDoor && Math.abs(u - r.dm) < r.dw / 2 - .15 && z < r.dh - .05 && v > -.5) return false; if (v > .45) return false; return r.walls.some(o => u > o[0] - .25 && u < o[2] + .25 && v > o[1] - .25 && v < o[3] + .25) || u < .3 || u > r.w - .3 || v > -.4 || v < -r.D + .3 || z > r.h - .25; };
const nearCar = () => { let b = null, m = 4.4; for (const c of cars) { const d = hyp(c.x - me.x, c.y - me.y) - (SPEC[c.k].L / 2 - 2.25); if (d < m && c.hp > 0) { m = d; b = c; } } return b; };
function action() {
  if (!S.run || me.down > 0 || busy) return; if (me.room) return leave(); { const d = nearDoor(); if (d) { d.force = S.t + 6; return; } } const c = me.car || nearCar(); if (!c) return;
  if (me.car && c.boat) { const J = EST, near = c.x < J.jx1 + 6 && c.x > J.jx0 && Math.abs(c.y - J.jz) < 8, k = SAND - 2.5; if (c.sp > 5) return say('', 'האטו כדי לרדת'); if (near) { me.x = clamp(c.x, J.jx0 + 3, J.jx1 - .6); me.y = J.jz; } else { const x = clamp(c.x, -k, W + k), y = clamp(c.y, -k, W + k); if (hyp(c.x - x, c.y - y) > 21) return say('', 'התקרבו למזח או לחוף כדי לרדת'); me.x = x; me.y = y; } me.a = c.a; me.sp = 0; me.h = me.g = groundH(me.x, me.y); me.z = me.vz = me.air = 0; me.atk = null; c.mode = 'parked'; me.car = null; snap = true; beep([200], .05); }
  else if (me.car) { if (c.sp > 7) return say('', 'האטו כדי לצאת'); for (const s of [-1, 1]) { const o = { x: c.x - Math.sin(c.a) * (SPEC[c.k].W / 2 + .8) * s, y: c.y + Math.cos(c.a) * (SPEC[c.k].W / 2 + .8) * s }, x = o.x, y = o.y; pushOut(o, .35); me.x = o.x; me.y = o.y; if (hyp(o.x - x, o.y - y) < .1) break; } me.a = c.a; me.sp = 0; me.h = me.g = groundH(me.x, me.y); me.z = me.vz = me.air = 0; me.atk = null; c.mode = 'parked'; me.car = null; beep([200], .05); }
  else {
    if (c.mode !== 'parked' && !c.boat) { const x = c.x + Math.sin(c.a) * 1.9, y = c.y - Math.cos(c.a) * 1.9, i = clamp(Math.floor(x / P), 0, N - 1), j = clamp(Math.floor(y / P), 0, N - 1); peds.push({ x, y, h: c.h, x0: i * P + R + 3, y0: j * P + R + 3, s: B - 6, e: 0, cw: 1, v: 1.4, sp: 0, a: c.a, look: look({ taxi: 'taxi', police: 'cop' }[c.kind]), walk: 0, down: 0, dmax: 1, flee: 2.4, fa: c.a - Math.PI / 2 }); crime(); if (c.kind === 'police') setStars(S.stars + 1); }
    if (c.slot) { c.slot.used = true; c.slot = null; } c.mode = 'player'; c.first = false; c.kx = c.ky = 0; me.car = c; if (c.boat) say(c.k === 'ski' ? 'אופנוע ים' : 'סירת מנוע', 'צאו לים. יורדים ליד המזח או החוף'); S.bust = 0; cam.hold = 0; beep([160, 240], .06);
  }
}

// ---------- קלט ----------
const input = { drift: false, keys: {}, id: null, ox: 0, oy: 0, x: 0, y: 0, lid: null, lx: 0, ly: 0 }, cv = $('c');
function stick() { const k = input.keys, x = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), y = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0); return x || y ? { x, y, kb: true } : { x: input.x, y: input.y }; }
cv.addEventListener('pointerdown', e => { const l = e.pointerType !== 'mouse' && e.clientX < innerWidth * .5; if (l && input.id === null) { input.id = e.pointerId; input.ox = e.clientX; input.oy = e.clientY; input.x = input.y = 0; } else if (input.lid === null) { input.lid = e.pointerId; input.lx = e.clientX; input.ly = e.clientY; } try { cv.setPointerCapture(e.pointerId); } catch (_) { } });
cv.addEventListener('pointermove', e => {
  if (e.pointerId === input.lid) { cam.yaw += (e.clientX - input.lx) * .0062; cam.pitch = clamp(cam.pitch + (e.clientY - input.ly) * .0045, -.12, 1.1); input.lx = e.clientX; input.ly = e.clientY; cam.hold = 1.6; return; }
  if (e.pointerId !== input.id) return; let x = e.clientX - input.ox, y = e.clientY - input.oy; const d = hyp(x, y), r = 56; if (d > r) { input.ox += x * (1 - r / d); input.oy += y * (1 - r / d); x *= r / d; y *= r / d; } input.x = x / r; input.y = y / r;
});
const up = e => { if (e.pointerId === input.id) { input.id = null; input.x = input.y = 0; } if (e.pointerId === input.lid) input.lid = null; }; for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, up);
$('act').addEventListener('pointerdown', e => { e.preventDefault(); action(); }); $('act').addEventListener('click', e => { if (!e.detail) action(); });
const dr = v => e => { e.preventDefault(); input.drift = v; $('drift').classList.toggle('on', v); }; $('drift').addEventListener('pointerdown', dr(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('drift').addEventListener(n, dr(false));
// ריצה: מחזיקים כדי לרוץ, או נגיעה קצרה שנועלת ריצה. אגרוף וקפיצה מגיבים מיד בלחיצה
let runT = 0, lock = false; const runSet = v => { input.run = v; $('run').classList.toggle('on', v); }, runOff = () => { if (!input.run && !lock) return; lock = input.held = false; runSet(false); };
$('run').addEventListener('pointerdown', e => { e.preventDefault(); runT = performance.now(); input.held = true; if (lock) { lock = false; runT = -1e4; } runSet(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('run').addEventListener(n, () => { if (!input.held) return; input.held = false; lock = performance.now() - runT < 260; runSet(lock); });
for (const [id, f] of [['hitb', punch], ['jump', jump]]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); f(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on')); b.addEventListener('click', e => { if (!e.detail) f(); }); }
addEventListener('keydown', e => { if (!S.run) return; input.keys[e.code] = true; if (e.code === 'KeyE' && !e.repeat) action(); if (e.code === 'Space') { input.drift = true; if (!e.repeat) jump(); } if (e.code === 'KeyF' && !e.repeat) punch(); if (e.code === 'Escape') pause(); if (/Arrow|Space/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => { input.keys[e.code] = false; if (e.code === 'Space') input.drift = false; }); addEventListener('blur', () => { input.keys = {}; input.drift = false; });
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

// ---------- צליל ----------
let ac, eng, engG, sir, sirG, master, hissG;
function audio() {
  if (ac) { ac.resume(); return; } const A = self.AudioContext || self.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); master.gain.value = S.mute ? 0 : .5; master.connect(ac.destination); const gain = () => { const g = ac.createGain(); g.gain.value = 0; g.connect(master); return g; };
  const lp = ac.createBiquadFilter(); lp.frequency.value = 460; engG = gain(); lp.connect(engG); eng = [1, .5, 1.51].map(() => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.connect(lp); o.start(); return o; }); sir = ac.createOscillator(); sir.type = 'triangle'; sirG = gain(); sir.connect(sirG); sir.start();
  const b = ac.createBuffer(1, 44100, 44100), a = b.getChannelData(0); for (let i = 0; i < 44100; i++) a[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), bp = ac.createBiquadFilter(); s.buffer = b; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 3; hissG = gain(); s.connect(bp).connect(hissG); s.start();
}
function beep(f, d) { if (!ac) return; f.forEach((q, i) => { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * d; o.type = 'square'; o.frequency.value = q; v.gain.setValueAtTime(.1, t); v.gain.exponentialRampToValueAtTime(.001, t + d * 1.6); o.connect(v).connect(master); o.start(t); o.stop(t + d * 1.7); }); }
function noise(d, f0, f1, g, type = 'bandpass') { if (!ac) return; const t = ac.currentTime, n = d * 22050 | 0, b = ac.createBuffer(1, n, 22050), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), q = ac.createGain(); s.buffer = b; f.type = type; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); q.gain.setValueAtTime(g, t); q.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(q).connect(master); s.start(); }
const whoosh = () => noise(.17, 500, 1700, .16), slap = big => { noise(.09, 2600, 500, big ? .9 : .65); noise(.16, 240, 70, big ? 1.4 : 1, 'lowpass'); };
function thud(v) { if (!ac) return; const b = ac.createBuffer(1, 5000, 22050), a = b.getChannelData(0); for (let i = 0; i < 5000; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / 5000) ** 3; const s = ac.createBufferSource(), q = ac.createGain(); s.buffer = b; q.gain.value = Math.min(.7, v / 25); s.connect(q).connect(master); s.start(); }
function sounds() {
  if (!ac) return; const t = ac.currentTime, c = me.car, on = S.run && c && c.hp > 0; engG.gain.setTargetAtTime(on ? .13 : 0, t, .08); if (c) { const g = c.sp % 11.5, f = 46 + g * 5.2 + c.sp * 1.1; eng.forEach((o, i) => o.frequency.setTargetAtTime(f * [1, .5, 1.51][i], t, .05)); }
  const sl = c ? Math.abs(-c.vx * Math.sin(c.a) + c.vy * Math.cos(c.a)) : 0; hissG.gain.setTargetAtTime(S.run && sl > 3.2 ? .22 : 0, t, .05); let n = 1e9; const p = target(); for (const o of cars) if (o.mode === 'cop') n = Math.min(n, hyp(o.x - p.x, o.y - p.y)); sirG.gain.setTargetAtTime(S.run && n < 80 ? .1 * (1 - n / 80) : 0, t, .1); sir.frequency.setTargetAtTime(S.t % .8 < .4 ? 780 : 580, t, .04);
}

// ---------- סצנה ----------
const rd = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); rd.toneMapping = T.ACESFilmicToneMapping; rd.toneMappingExposure = 1.22; rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, .25, 2600), SUN = new T.Vector3(.78, .5, -.42).normalize(); scene.fog = new T.Fog(0xf0b8a0, 90, 620);
const skyT = await new T.TextureLoader().loadAsync('ppl/sky.jpg'); skyT.generateMipmaps = false; skyT.minFilter = T.LinearFilter;
const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN }, lin: { value: 0 }, img: { value: null } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 s;uniform float lin;uniform sampler2D img;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.),c=max(dot(v,s),0.);vec3 k=mix(vec3(.94,.72,.63),vec3(.86,.60,.66),smoothstep(0.,.13,y));k=mix(k,vec3(.50,.56,.76),smoothstep(.1,.36,y));k=mix(k,vec3(.20,.36,.64),smoothstep(.3,.9,y));k+=vec3(.42,.22,.06)*pow(c,7.);
if(lin<.5){float az=atan(v.z,v.x)-atan(s.z,s.x);az=mod(az+3.14159265,6.2831853)-3.14159265;float U=.5+az/3.14159265;U=U>1.?2.-U:U<0.?-U:U;float e=asin(clamp(v.y,-1.,1.));vec3 ph=texture2D(img,vec2(clamp(U,.002,.998),clamp(.035+e/1.13,.01,.99))).rgb;vec3 hz=mix(vec3(.80,.60,.62),vec3(.98,.72,.56),pow(c,3.));k=mix(ph*1.06,vec3(.24,.29,.50),smoothstep(.72,1.08,e));k=mix(hz,k,smoothstep(-.01,.17,e)*.85+.15*smoothstep(.17,.3,e));}
if(lin>.5)k+=vec3(1.,.85,.6)*(pow(c,240.)*.55+smoothstep(.9992,.9996,c));if(v.y<0.)k=mix(k,vec3(.42,.33,.32),smoothstep(0.,-.2,v.y)*lin);if(lin>.5)k=pow(k,vec3(2.2))*1.25+vec3(9.,6.,3.4)*smoothstep(.995,.9985,c);gl_FragColor=vec4(k,1.);}` });
const sky = new T.Mesh(new T.SphereGeometry(2200, 32, 20), skyM); sky.renderOrder = -2; { const e = new T.Scene(), m = new T.Mesh(new T.SphereGeometry(50, 32, 20), skyM); e.add(m); skyM.uniforms.lin.value = 1; const pm = new T.PMREMGenerator(rd); scene.environment = pm.fromScene(e, .012).texture; skyM.uniforms.lin.value = 0; } skyM.uniforms.img.value = skyT; scene.environmentIntensity = .62; scene.add(sky);
const sun = new T.DirectionalLight(0xffd2a0, 3.5), hemi = new T.HemisphereLight(0xc3c8ff, 0xa87a62, .8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 420 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target, hemi);
const roofGem = await new T.TextureLoader().loadAsync('roof.jpg'); roofGem.wrapS = roofGem.wrapT = T.RepeatWrapping; roofGem.colorSpace = T.SRGBColorSpace; try { await Promise.race([Promise.all([document.fonts.load('800 40px Rubik', 'אב'), document.fonts.load('700 40px Karantina', 'אב')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
const photo = await Promise.all([photos(p => { $('go').textContent = 'טוען ' + Math.round(p * 100) + '%'; }), loadCars(), loadPeople(), loadSea()]).then(r => r[0]).catch(e => { $('go').textContent = 'התמונות לא נטענו. רעננו את הדף'; throw e; }), city = buildCity(scene, roofGem, photo), carsV = new Cars(scene), folk = new People(scene);
Object.assign(SPEC, RIDE); const sea = boats(scene); buildBeach(scene, photo); villaD = doorsNear(EST.x + 1, EST.z + 13).find(d => d.s.mall === 2);
for (const [k, x, y, a] of [['boat', EST.jx1 - 9, EST.jz + 3.6, 0], ['ski', EST.jx1 - 3.5, EST.jz - 2.7, 0], ['ski', EST.jx1 - 8, EST.jz - 2.7, 0]]) { const c = newCar(k, x, y, a, 'parked'); c.boat = true; c.h = SEA; c.mesh = sea[k].clone(); scene.add(c.mesh); cars.push(c); }
const bushes = trees.flatMap((t, i) => [1, 2].map(k => { const a = i * 2.4 + k * 2.6, r = 1.5 + (i * k % 3) * .35; return { x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r, y: CURB, s: .8 + (i * 7 % 5) * .1, r: i }; })).concat(yards);
const fields = [new Field(scene, palms, palmGeos(), 190, 170), new Field(scene, trees, treeGeos(), 150, 34), new Field(scene, bushes, bushGeos(), 90, 60), new Field(scene, lamps, lampGeos(), 190, 160), new Field(scene, bins, binGeos(), 90, 40), new Field(scene, umbrellas, umbrellaGeos(), 170, 40), new Field(scene, signals, [signalGeos()], 170, 70), new Field(scene, pots, potGeos(), 62, 90), new Field(scene, tables, tableGeos(), 60, 30), new Field(scene, poles, poleGeos(), 60, 24), new Field(scene, menus, menuGeos(), 55, 20)];
const glow = glowTex(), pts = (n, size, op = 1) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3)); const m = new T.Points(g, new T.PointsMaterial({ size, map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, opacity: op, fog: false })); m.frustumCulled = false; scene.add(m); m.k = 0; m.add1 = (x, y, z, r, gg, b) => { if (m.k < n) { g.attributes.position.setXYZ(m.k, x, y, z); g.attributes.color.setXYZ(m.k++, r, gg, b); } }; m.end = () => { g.setDrawRange(0, m.k); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; m.k = 0; }; return m; };
const gS = pts(260, 1.1, .9), gL = pts(200, 3.4, .55), gX = pts(12, 13, .55);
const puffs = Array.from({ length: 40 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return s; });
const SK = 360, skids = new T.InstancedMesh(new T.PlaneGeometry(1, .2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x141014, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), SK); skids.frustumCulled = false; skids.count = 0; scene.add(skids); let sk = 0; const ob = new T.Object3D(); function skid(x, y, h, a) { ob.position.set(x, h + .02, y); ob.rotation.set(0, -a, 0); ob.scale.setScalar(1); ob.updateMatrix(); skids.setMatrixAt(sk % SK, ob.matrix); sk++; skids.count = Math.min(sk, SK); skids.instanceMatrix.needsUpdate = true; }
const beam = (col, r) => { const g = new T.CylinderGeometry(r, r, 3.4, 36, 1, true), c = new Float32Array(g.attributes.position.count * 4); for (let i = 0; i < c.length / 4; i++) c.set([1, 1, 1, g.attributes.position.getY(i) > 0 ? 0 : .75], i * 4); g.setAttribute('color', new T.BufferAttribute(c, 4)); g.translate(0, 1.7, 0); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col, vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, fog: false })); scene.add(m); return m; };
const bGoal = beam(0xffe14d, 4.5), bGar = beam(0x9dff4a, 3.6); bGar.position.set(garage.x, 0, garage.y); const arrow = new T.Mesh(new T.ConeGeometry(.17, .62, 4).rotateZ(-Math.PI / 2).scale(1, .4, 1), new T.MeshBasicMaterial({ color: 0xffe14d, fog: false })), over = new T.Mesh(new T.ConeGeometry(.45, .8, 4).rotateX(Math.PI), arrow.material); scene.add(arrow, over);
let pr = Math.min(1.75, devicePixelRatio || 1); function size() { rd.setPixelRatio(pr); rd.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } addEventListener('resize', size); size();
let slowN = 0, ftA = 16; function adapt(ms) { ftA += (ms - ftA) * .04; if (ftA > 25 && ++slowN > 50 && pr > .8) { pr = Math.max(.8, pr * .84); slowN = 0; ftA = 18; size(); } }

// ---------- מצלמה ----------
const look3 = new T.Vector3(); let snap = true; const snapCam = () => { snap = true; if (!me.car) cam.yaw = me.a; };
function stepCam(dt) {
  const c = me.car, t = target(); cam.hold -= input.lid === null ? dt : 0; const port = innerHeight > innerWidth;
  if (c) { if (cam.hold <= 0) { const back = c.sp > 3 ? Math.atan2(c.vy, c.vx) : c.a, rev = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a) < -1; cam.yaw += angDiff(cam.yaw, rev ? c.a : c.a + angDiff(c.a, back) * .6) * ease(3.6, dt); cam.pitch += (.2 - cam.pitch) * ease(2, dt); } } else if (cam.hold <= 0 && me.sp > 1) cam.pitch += (.2 - cam.pitch) * ease(1, dt);
  const want = c ? (port ? 8.2 : 6.6) + c.sp * .045 + Math.max(0, SPEC[c.k].L - 4.7) * 1.1 : port ? 4.6 : 3.7, hh = c ? Math.max(1.35, SPEC[c.k].H * .82) : 1.5 - me.z * .6, C = Math.cos(cam.yaw), Z = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch); let d = want; for (let q = .8; q <= want; q += .35) if (camHit(t.x - C * q * cp, t.y - Z * q * cp, hh + q * sp)) { d = Math.max(.9, q - .4); break; }
  cam.d += (d - cam.d) * (snap ? 1 : d < cam.d ? ease(18, dt) : ease(3, dt)); snap = false; const k = shake; cam.x = t.x - C * cam.d * cp; cam.z = t.y - Z * cam.d * cp; cam.y = Math.max((me.room ? t.h : groundH(cam.x, cam.z)) + .35, t.h + hh + cam.d * sp + .25); if (me.room) cam.y = Math.min(cam.y, t.h + me.room.h - .3);
  camera.position.set(cam.x + rnd(-k, k), cam.y + rnd(-k, k), cam.z + rnd(-k, k)); look3.set(t.x + C * 3, t.h + hh + (port ? .1 : .2), t.y + Z * 3); camera.lookAt(look3); const f = (port ? 68 : 58) + (c ? Math.min(14, c.sp * .3) : 0); cam.fov += (f - cam.fov) * ease(4, dt); if (Math.abs(camera.fov - cam.fov) > .05) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
}

// ---------- ציור ----------
const alive = []; function draw() {
  const t = target(); sky.position.copy(camera.position); const sx = Math.round(t.x + Math.cos(cam.yaw) * 26), sz = Math.round(t.y + Math.sin(cam.yaw) * 26); sun.target.position.set(sx, 0, sz); sun.position.set(sx + SUN.x * 210, SUN.y * 210, sz + SUN.z * 210);
  for (const f of fields) f.update(t.x, t.y); city.update(S.t); if (me.room) for (const f of me.room.fans) f.rotation.y = S.t * 3; carsV.draw(cars.filter(c => !c.boat)); for (const c of cars) if (c.boat) { const q = c.mesh; q.position.set(c.x, c.h, c.y); q.rotation.set(c.roll, -c.a, c.pitch, 'YXZ'); } { const c = me.car, w = sea.wake; w.visible = !!(c && c.boat && c.sp > 2); if (w.visible) { const g = Math.min(1, c.sp / 16), L = RIDE[c.k].L, s = c.k === 'ski' ? .6 : 1; w.position.set(c.x - Math.cos(c.a) * L * .3, SEA + .1, c.y - Math.sin(c.a) * L * .3); w.rotation.y = -Math.atan2(c.vy, c.vx); w.scale.set((6 + g * 15) * s, 1, (4 + g * 4.5) * s); w.material.opacity = .35 + g * .6; } } folk.begin(); for (const p of peds) if (hyp(p.x - t.x, p.y - t.y) < 95) folk.draw(p, S.t); for (const r of live) if (r.folk) for (const p of r.folk) folk.draw(p, S.t); if (!me.car) folk.draw(me, S.t); else if (me.car.boat) { const c = me.car, s = RIDE[c.k].seat, C = Math.cos(c.a), Z = Math.sin(c.a); folk.draw({ look: me.look, x: c.x + C * s[0] - Z * s[2], y: c.y + Z * s[0] + C * s[2], h: c.h + s[1] - .9 + s[0] * c.pitch, a: c.a, sp: 0, walk: 0, down: 0, sit: c.k === 'ski' ? .32 : .06 }, 0); } folk.end();
  for (const l of lamps) { const d = hyp(l.x - t.x, l.z - t.y); if (d < 150) gL.add1(l.x + Math.cos(l.r) * 2.2, 6.9, l.z - Math.sin(l.r) * 2.2, .9, .62, .32); } gL.end();
  const g0 = Math.floor(S.t / 8) % 2; for (const s of signals) if (hyp(s.x - t.x, s.z - t.y) < 130) { const go = s.ax === 0 ? g0 === 0 : g0 === 1, amber = go && S.t % 8 > 6.6, c = amber ? [1, .6, .05] : go ? [.1, 1, .35] : [1, .08, .08], y = go ? amber ? 5.2 : 4.9 : 5.5, C = Math.cos(s.r), Z = Math.sin(s.r); for (const q of [-.22, .22]) gS.add1(s.x + C * 4.5 + Z * q, y, s.z - Z * 4.5 + C * q, ...c); }
  for (const c of cars) if (!c.boat && c.mode !== 'parked' && c.hp > 0 && hyp(c.x - t.x, c.y - t.y) < 110) { const C = Math.cos(c.a), Z = Math.sin(c.a), L = SPEC[c.k].L / 2; for (const e of [-.62, .62]) { gS.add1(c.x + C * (L + .05) - Z * e, c.h + SPEC[c.k].y[0], c.y + Z * (L + .05) + C * e, 1, .88, .66); gS.add1(c.x - C * (L + .1) - Z * e, c.h + SPEC[c.k].y[1], c.y - Z * (L + .1) + C * e, .75, .04, .06); } if (c.mode === 'cop') gX.add1(c.x, c.h + 1.85, c.y, ...(S.t * 6 % 1 < .5 ? [1, .06, .12] : [.1, .3, 1])); } gS.end(); gX.end();
  puffs.forEach((s, i) => { const p = smoke[i]; s.visible = !!p; if (p) { const k = p.t / p.m; s.position.set(p.x, p.h, p.y); s.scale.setScalar(p.s * (2 - k) * 1.6); s.material.color.set(p.c); s.material.opacity = k * .5; } });
  const q = goal(); bGoal.visible = !!(q && M.pts); over.visible = !!(q && !M.pts); arrow.visible = !!q && S.run && !me.room; if (q) { const pu = 1 + Math.sin(S.t * 4) * .04; bGoal.position.set(q.x, .02, q.y); bGoal.scale.set(pu, 1, pu); over.position.set(q.x, 2.5 + Math.sin(S.t * 4) * .2, q.y); over.rotation.y = S.t * 2; const w = M.pts ? nextWay(t, q) : q; arrow.position.set(t.x, t.h + (me.car ? 2.5 : 2.35), t.y); arrow.rotation.y = -Math.atan2(w.y - t.y, w.x - t.x); }
  rd.render(scene, camera);
}
function nextWay(t, q) { const r = route(t, q); return r.length > 1 && hyp(r[0].x - t.x, r[0].y - t.y) < 9 ? r[1] : r[0]; }
const mp = $('map').getContext('2d');
function drawMap(q) {
  const t = target(), s = .82; mp.setTransform(1, 0, 0, 1, 0, 0); mp.fillStyle = '#2b8798'; mp.fillRect(0, 0, 256, 208); mp.translate(128, 128); mp.rotate(-cam.yaw - Math.PI / 2); mp.scale(s, s); mp.translate(-t.x, -t.y); mp.fillStyle = '#e3c08e'; mp.fillRect(-SAND, -SAND, W + 2 * SAND, W + 2 * SAND); mp.fillStyle = '#d9d6dc'; mp.fillRect(0, 0, W, W); mp.fillStyle = '#5a5566'; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) mp.fillRect(i * P + R, j * P + R, B, B); mp.fillStyle = '#5f9a55'; for (const p of parks) mp.fillRect(p.x, p.y, p.s, p.s);
  if (q && M.pts) { mp.strokeStyle = '#a02ee0'; mp.lineWidth = 8; mp.lineJoin = 'round'; mp.beginPath(); mp.moveTo(t.x, t.y); for (const r of route(t, q)) mp.lineTo(r.x, r.y); mp.stroke(); }
  const dot = (o, c, r) => { const C = Math.cos(cam.yaw), Z = Math.sin(cam.yaw), dx = o.x - t.x, dy = o.y - t.y; let f = dx * C + dy * Z, l = -dx * Z + dy * C; f = clamp(f, -80 / s, 114 / s); l = clamp(l, -114 / s, 114 / s); mp.fillStyle = c; mp.strokeStyle = '#1d1233'; mp.lineWidth = 3; mp.beginPath(); mp.arc(t.x + f * C - l * Z, t.y + f * Z + l * C, r, 0, TAU); mp.stroke(); mp.fill(); };
  dot(garage, '#8dff3a', 8); dot(mallAt, '#ff5fae', 8); dot({ x: EST.x + 9, y: EST.z + 13 }, '#4fe0ff', 8); for (const c of cars) if (c.mode === 'cop') dot(c, S.t % .5 < .25 ? '#ff3b5c' : '#4a8cff', 8); if (q) dot(q, '#ffe14d', 9); const a = t.a; mp.translate(t.x, t.y); mp.rotate(a); mp.fillStyle = '#fff'; mp.strokeStyle = '#1d1233'; mp.lineWidth = 3; mp.beginPath(); mp.moveTo(14, 0); mp.lineTo(-9, 9); mp.lineTo(-4, 0); mp.lineTo(-9, -9); mp.closePath(); mp.stroke(); mp.fill();
}
let msgT = 0, hudT = 0; function say(a, b) { const m = $('msg'); m.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; m.append(s); } m.style.opacity = 1; msgT = 2.8; }
const put = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud(dt) {
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0; if ((hudT -= dt) > 0) return; hudT = .06; put('money', '$' + S.money.toLocaleString('en-US')); if ($('stars').dataset.n != S.stars) { $('stars').dataset.n = S.stars; $('stars').innerHTML = '<b>' + '★'.repeat(S.stars) + '</b>' + '★'.repeat(5 - S.stars); }
  const c = me.car; const hp = c ? c.hp : me.hp; $('hp').style.visibility = c || hp < 100 ? 'visible' : 'hidden'; { const i = $('hp').firstChild; i.style.width = hp + '%'; i.style.background = hp < 35 ? '#ff2e88' : c ? '' : '#7dff6a'; } put('spd', c ? Math.round(c.sp * 3.6) + ' km/h' : ''); put('tt', M ? M.text + (M.type === 'race' ? ' (' + M.at + '/' + M.pts.length + ')' : '') : ''); put('time', M && M.left !== undefined ? Math.ceil(M.left) + '' : '');
  $('bust').hidden = S.bust < .05; $('bust').lastChild.style.width = S.bust * 100 + '%'; const dr = c ? null : nearDoor(); put('act', c || me.room ? 'יציאה' : dr ? 'פתיחת דלת' : 'כניסה'); $('act').classList.toggle('off', !c && !me.room && !dr && !nearCar()); $('hint').hidden = !dr; if (dr) put('hint', title(dr)); $('drift').style.visibility = c ? 'visible' : 'hidden'; $('foot').hidden = !!c; if (c) runOff(); if (!c) input.drift = false; drawMap(goal());
}

// ---------- לולאה ----------
const slots = parkedAt.map(([x, y, a]) => ({ x, y, a })); for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) for (const f of [12, 20, 28, 36]) { if (Math.random() < .3) slots.push({ x: i * P + H2 + 5.75, y: j * P + R + f, a: -Math.PI / 2 }); if (Math.random() < .3) slots.push({ x: j * P + R + f, y: i * P + H2 - 5.75, a: Math.PI }); }
let slotT = 0; function stepSlots(dt) { if ((slotT -= dt) > 0) return; slotT = .5; const t = target(); let n = 0; for (const c of cars) if (c.slot) n++; for (const s of slots) { if (s.used || s.on || n >= 22) continue; const d = hyp(s.x - t.x, s.y - t.y); if (d < 100 && (d > 60 || !S.began) && !cars.some(o => hyp(o.x - s.x, o.y - s.y) < 6) && hyp(s.x - me.x, s.y - me.y) > 9) { const c = newCar(pick(['conv', 'jeep', 'sport', 'pickup']), s.x, s.y, s.a, 'parked'); c.slot = s; s.on = true; cars.push(c); n++; } } }
function step(dt) {
  S.t += dt; const c = me.car;
  if (S.run) {
    if (c) { c.boat ? sail(c, dt) : drive(c, dt); me.x = c.x; me.y = c.y; if (c.hp < 40 && Math.random() < dt * 12) puff(c.x + Math.cos(c.a) * 1.6, c.y + Math.sin(c.a) * 1.6, 1, .8, 0x2c2830, 1.4, 1.6); } else stepMe(dt); stepMission(dt); stepPolice(dt); stepRooms(dt);
    if (me.car && !me.car.boat && hyp(me.x - garage.x, me.y - garage.y) < 3.6 && (S.stars || me.car.hp < 95) && !(M && M.type === 'escape')) { if (S.money >= 100) { S.money -= 100; me.car.hp = 100; setStars(0); me.car.col = pick(COL); say('כמו חדש', 'הרכב תוקן, נצבע, והמשטרה איבדה אתכם'); beep([600, 800, 1000], .08); save(); } else if (msgT <= 0) say('', 'צריך $100 למוסך'); }
  }
  for (const o of cars) if (o.boat) { if (o !== me.car) sail(o, dt); } else if (o.mode === 'ai' || o.mode === 'cop') stepAI(o, dt); else if (o.mode === 'parked' && (o.vx || o.vy || o.kx)) { o.vx *= Math.exp(-dt * 3); o.vy *= Math.exp(-dt * 3); o.sp = hyp(o.vx, o.vy); if (o.sp < .05) o.vx = o.vy = o.sp = o.kx = o.ky = 0; o.x += o.vx * dt; o.y += o.vy * dt; wallHit(o); sway(o, dt, 0, 0); }
  carHits(); stepPeds(dt); stepSlots(dt); const t = target(); cars = cars.filter(o => { const k = o === me.car || o.boat || o.first || !o.dead && hyp(o.x - t.x, o.y - t.y) < (o.keep ? 260 : o.mode === 'cop' ? 210 : 165); if (!k && o.slot) o.slot.on = false; return k; }); peds = peds.filter(p => hyp(p.x - t.x, p.y - t.y) < 105);
  let ai = 0; for (const o of cars) if (o.mode === 'ai') ai++; if (ai < 20) spawnOnRoad(pick(KINDS), 'ai', 65, 150); if (peds.length < 30) spawnPed(32);
  for (const f of smoke) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.h += f.up * dt; } smoke = smoke.filter(f => f.t > 0); shake = shake < .01 ? 0 : shake * Math.exp(-dt * 8);
}
let last = 0, manual = false, st = 0;
function frame(ts) { requestAnimationFrame(frame); const ms = ts - last, dt = Math.min(.045, ms / 1000 || 0); last = ts; if (manual) return; if (S.run || !S.began) step(dt); if (S.began) { if (S.run) { stepCam(dt); hud(dt); adapt(ms); } } else intro(dt); sounds(); draw(); }
function intro(dt) { st += dt * .05; const x = me.x - 1.6, z = me.y - .4, a = -.72 + Math.sin(st * 2) * .16; camera.position.set(x + Math.sin(a) * 7.6, 1.7, z + Math.cos(a) * 7.6); camera.lookAt(x, innerHeight > innerWidth ? 1.9 : 1.2, z); cam.x = camera.position.x; cam.z = camera.position.z; cam.yaw = -Math.PI / 2; }
function pause() { if (!S.run) return; S.run = false; input.x = input.y = 0; input.id = input.lid = null; input.keys = {}; input.drift = false; runOff(); $('ui').hidden = true; $('start').hidden = false; $('sub').textContent = 'המשחק מושהה'; $('go').textContent = 'להמשיך'; save(); }
$('go').addEventListener('click', () => { audio(); setTimeout(() => loadMall().catch(() => { }), 2500); if (!S.began) snapCam(); S.run = S.began = true; $('start').hidden = true; $('ui').hidden = false; $('reset').hidden = false; }); $('reset').addEventListener('click', () => { S.money = S.mission = S.stars = 0; save(); location.reload(); });
$('pause').addEventListener('click', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); const showMute = () => { $('wave').style.display = S.mute ? 'none' : ''; }; showMute(); $('mute').addEventListener('click', () => { S.mute = !S.mute; if (master) master.gain.value = S.mute ? 0 : .5; showMute(); save(); });
{ const c = giveCar(); if (!S.mission) c.first = true; me.a = -Math.PI * .75; for (let k = 0; k < 16; k++) spawnOnRoad(pick(KINDS), 'ai', 14, 140, true); for (let k = 0; k < 26; k++) spawnPed(7, true); intro(0); step(.01); draw(); $('go').disabled = false; $('go').textContent = S.mission ? 'להמשיך לשחק' : 'להתחיל'; $('reset').hidden = !S.mission; requestAnimationFrame(frame); }
if (location.hostname === 'localhost') self.dbg = { S, me, cam, camera, input, step, stepCam, draw, hud, action, setStars, goal, route, nextWay, rd, snapCam, intro, get cars() { return cars; }, set cars(v) { cars = v; }, get peds() { return peds; }, live, title, photo, open, scene, city, punch, jump, strike, foeNear, get M() { return M; }, set manual(v) { manual = v; }, say };
