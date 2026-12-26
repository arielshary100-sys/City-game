// בניית העיר: בלוקים, בניינים, חוף, גופים להתנגשות
import * as T from 'three';
import { FAC } from './photo.js';
import { MALL } from './mall.js';
import { EST, HOUSE, HOLES, holed as cut } from './beach.js';
import { SHOP, PLACE, VILLA, HOTEL, LOBBY, DEPOT, addDoor } from './shops.js';
import { sr, grounds, signAtlas, adAtlas, waterNormal, farTex } from './tex.js';
export const P = 64, R = 14, N = 12, LANE = 2.9, W = N * P + R, SAND = 48, CURB = .16;
const B = P - R, pk = a => a[sr() * a.length | 0];
export const solids = new Map(), palms = [], trees = [], yards = [], lamps = [], signals = [], bins = [], umbrellas = [], pots = [], tables = [], poles = [], menus = [], parkedAt = [], parks = [], kinds = [];
export const garage = { x: 6 * P + R / 2, y: 6 * P + R + 35.5 }, mallAt = { x: 7 * P + R + 45.9, y: 6 * P + R + 25 }, station = { x: 5 * P + R + 2, y: 5 * P + R + 14 };
const solid = (x, y, w, h, z, post) => { const k = Math.floor(x / P) + ',' + Math.floor(y / P); if (!solids.has(k)) solids.set(k, []); solids.get(k).push({ x, y, w, h, z, post }); };
const inside = (x, y) => (solids.get(Math.floor(x / P) + ',' + Math.floor(y / P)) || []).some(s => x > s.x - .6 && x < s.x + s.w + .6 && y > s.y - .6 && y < s.y + s.h + .6);
export const cellSolids = (x, y) => solids.get(Math.floor(x / P) + ',' + Math.floor(y / P)) || [];

class Bucket {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, uv, col = [1, 1, 1]) {
    const k = this.p.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1;
    for (const v of [a, b, c, d]) { this.p.push(...v); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...col); } this.u.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
let cur; const bk = m => cur[m] ||= new Bucket();
const hex = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, tint = () => { const k = .95 + sr() * .2; return [k, k * (.97 + sr() * .04), k * (.94 + sr() * .06)]; };
// קיר מכל צד: נקודות מסודרות כך שהנורמל פונה החוצה
const sides = (x0, z0, x1, z1) => [[x0, z1, x1, z1], [x1, z1, x1, z0], [x1, z0, x0, z0], [x0, z0, x0, z1]];
function box(m, x0, y0, z0, x1, y1, z1, { tw = 14, th = 13, col = [1, 1, 1], top = m, topCol = col } = {}) {
  for (const [a, b, c, d] of sides(x0, z0, x1, z1)) { const l = Math.hypot(c - a, d - b); bk(m).quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], [0, y0 / th, l / tw, y0 / th, l / tw, y1 / th, 0, y1 / th], col); }
  if (top) flat(top, x0, z0, x1, z1, y1, 6, topCol);
}
// קיר מצולם: הקומות מתחילות מתחתית הקיר והמפרצים מתחלקים שווה
function fbox(m, x0, y0, z0, x1, y1, z1, col = [1, 1, 1], top = 'roof') { const [tw, th, n] = FAC[m]; for (const [a, b, c, d] of sides(x0, z0, x1, z1)) { const l = Math.hypot(c - a, d - b), u = Math.max(1, Math.round(l / tw * n)) / n, v = (y1 - y0) / th; bk(m).quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], [0, 0, u, 0, u, v, 0, v], col); } if (top) flat(top, x0, z0, x1, z1, y1, 6); }
// חלק מהתמונה שבולט מהקיר: אותה תמונה מקבלת עומק, צדדים וצל אמיתי
let lot0 = null; const alley = (a, b, c, d) => { if (!lot0) return false; const l = Math.hypot(c - a, d - b), x = (a + c) / 2 - (d - b) / l * 3.2, z = (b + d) / 2 + (c - a) / l * 3.2; return x > lot0.x && x < lot0.x + lot0.s && z > lot0.z && z < lot0.z + lot0.s; };
function frame(a, b, c, d, H) { const L = Math.hypot(c - a, d - b), tx = (c - a) / L, tz = (d - b) / L; return { L, H, tx, tz, at: (u, v, o = 0) => [a + tx * L * u - tz * o, CURB + (1 - v) * (H - CURB), b + tz * L * u + tx * o] }; }
// מלבן של חזית עם חורים לחלונות ולדלת. בכל חור יש שמשה מצולמת שנעלמת כשמתקרבים
function holed(m, F, uv, [x0, y0, x1, y1], o, d, col) {
  const [U, V, dU, dV] = uv, t = (u, v) => [U + u * dU, V + (1 - v) * dV], p = F.at, q = (B, a, b, c, e) => B.quad(p(a, e, o), p(c, e, o), p(c, b, o), p(a, b, o), [...t(a, e), ...t(c, e), ...t(c, b), ...t(a, b)], col), H = d.ops.filter(h => h[0] < x1 && h[2] > x0 && h[1] < y1 && h[3] > y0).map(h => [Math.max(h[0], x0), Math.max(h[1], y0), Math.min(h[2], x1), Math.min(h[3], y1), h[4]]), xs = [...new Set([x0, x1, ...H.flatMap(h => [h[0], h[2]])])].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) { const c = (xs[i] + xs[i + 1]) / 2; let y = y0; for (const h of H.filter(h => h[0] < c && h[2] > c).sort((a, b) => a[1] - b[1])) { if (h[1] > y + 1e-4) q(bk(m), xs[i], y, xs[i + 1], h[1]); y = Math.max(y, h[3]); } if (y1 > y + 1e-4) q(bk(m), xs[i], y, xs[i + 1], y1); }
  for (const h of H) if (h[4] === o) { const B = bk(m + 'P'); d.pan.push({ B, i: B.p.length / 3 }); q(B, h[0], h[1], h[2], h[3]); }
}
const openings = (s, rel) => [[s.door[0], s.dv, s.door[1], 1], ...s.win.filter(w => w.length > 2)].map(w => { const x = (w[0] + w[2]) / 2, y = (w[1] + Math.min(w[3], .95)) / 2; return [...w, Math.max(0, ...rel.filter(r => r[0] <= x && r[2] >= x && r[1] <= y && r[3] >= y).map(r => r[4]))]; });
function relief(m, F, uv, [x0, y0, x1, y1, o], col = [1.08, 1.08, 1.08], d) {
  const [U, V, dU, dV] = uv, t = (u, v) => [U + u * dU, V + (1 - v) * dV], B = bk(m), p = F.at, e = .012, dk = col.map(k => k * .8), q = (a, b, c, d, u0, v0, u1, v1, k) => B.quad(a, b, c, d, [...t(u0, v1), ...t(u1, v1), ...t(u1, v0), ...t(u0, v0)], k);
  if (d) holed(m, F, uv, [x0, y0, x1, y1], o, d, col); else q(p(x0, y1, o), p(x1, y1, o), p(x1, y0, o), p(x0, y0, o), x0, y0, x1, y1, col); q(p(x0, y1), p(x0, y1, o), p(x0, y0, o), p(x0, y0), x0, y0, x0 + e, y1, dk); q(p(x1, y1, o), p(x1, y1), p(x1, y0), p(x1, y0, o), x1 - e, y0, x1, y1, dk); q(p(x0, y0, o), p(x1, y0, o), p(x1, y0), p(x0, y0), x0, y0, x1, y0 + e, col); q(p(x0, y1), p(x1, y1), p(x1, y1, o), p(x0, y1, o), x0, y1 - e, x1, y1, dk.map(k => k * .7));
}
function awning(m, F, uv, [x0, y0, x1, y1, o]) { // סוכך בד משופע
  const [U, V, dU, dV] = uv, t = (u, v) => [U + u * dU, V + (1 - v) * dV], B = bk(m), p = F.at, ye = y0 + (y1 - y0) * .8, c = [1.12, 1.12, 1.12], k = [.55, .5, .47]; B.quad(p(x0, ye, o), p(x1, ye, o), p(x1, y0, .04), p(x0, y0, .04), [...t(x0, ye), ...t(x1, ye), ...t(x1, y0), ...t(x0, y0)], c); B.quad(p(x0, y1, o), p(x1, y1, o), p(x1, ye, o), p(x0, ye, o), [...t(x0, y1), ...t(x1, y1), ...t(x1, ye), ...t(x0, ye)], c);
  B.quad(p(x1, ye, o - .02), p(x0, ye, o - .02), p(x0, y0, .02), p(x1, y0, .02), [...t(x1, ye), ...t(x0, ye), ...t(x0, y0), ...t(x1, y0)], k); B.quad(p(x1, y1, o - .02), p(x0, y1, o - .02), p(x0, ye, o - .02), p(x1, ye, o - .02), [...t(x1, y1), ...t(x0, y1), ...t(x0, ye), ...t(x1, ye)], k); for (const [x, s] of [[x0, 1], [x1, 0]]) { const a = p(x, ye, 0), b = p(x, ye, o), d = p(x, y0, .04); s ? B.quad(a, b, d, d, [...t(x, ye), ...t(x + .01, ye), ...t(x, y0), ...t(x, y0)], c) : B.quad(b, a, d, d, [...t(x - .01, ye), ...t(x, ye), ...t(x, y0), ...t(x, y0)], c); }
}
function stand(m, F, uv, [x0, y0, x1, y1]) { // דוכן פירות: מדף משופע עם התמונה של הפירות
  const [U, V, dU, dV] = uv, t = (u, v) => [U + u * dU, V + (1 - v) * dV], B = bk(m), p = F.at, y = y0 + (y1 - y0) * .48, c = [1.15, 1.15, 1.15]; relief(m, F, uv, [x0, y, x1, 1, 1], c); B.quad(p(x0, y, 1.02), p(x1, y, 1.02), p(x1, y0 - .02, .1), p(x0, y0 - .02, .1), [...t(x0, y), ...t(x1, y), ...t(x1, y0), ...t(x0, y0)], c);
}
function dress(m, s, F, uv, a, b) { // כל מה שעומד מחוץ לחנות
  const D = addDoor(s, a, b, F.tx, F.tz, F.L, [...uv, m], F.H - CURB); D.ops = openings(s, s.r); holed(m, F, uv, [0, 0, 1, 1], 0, D, [1.08, 1.08, 1.08]); for (const r of s.r) relief(m, F, uv, r, undefined, D); if (s.aw) awning(m, F, uv, s.aw); for (const r of s.stands || []) stand(m, F, uv, r); const r = Math.atan2(-F.tz, F.tx), put = (l, u, o, e = {}) => { const [x, , z] = F.at(u, 1, o); l.push({ x, z, y: CURB, s: 1, r, ...e }); solid(x - .2, z - .2, .4, .4, 1, true); };
  if (m === 'shops') for (const u of [.025, .975]) if (sr() < .85) put(pots, u, .62, { s: .85 + sr() * .4, r: sr() * 6, c: pk([0xb5603a, 0xc4714a, 0xe5ddd0, 0x9a5232, 0x4f7f86]) }); if (m === 'marks' && s.n !== PLACE.gas.n && s.n !== PLACE.repair.n) for (const u of [.06, .94]) put(pots, u, 1.1, { s: 1.35, r: sr() * 6, c: 0xd9d0c2 });
  if (s.cafe) for (const u of [.2, .8]) put(tables, u, 1.25); if (s.poles) for (const u of [.045, .96]) { const [x, , z] = F.at(u, .5, .16); poles.push({ x, z, y: 2.3, s: 1, r }); } if (s.menu) put(menus, .2, 1.3);
}
const MARK = { hospital: [0, 18, 13], police: [1, 16.5, 12.4], surf: [2, 15, 13], club: [3, 16, 12.4], repair: [4, 16, 9], gas: [5, 15, 6.2] };
function mark(kind, x, z, col = [1.08, 1.08, 1.08]) { // מבנה מיוחד עם חזית מצולמת, ממורכז בנקודה
  const [n, w, h] = MARK[kind], u = n % 3 / 3 + .002, v = n < 3 ? .5 : 0, a = x - w / 2, b = z - w / 2, e = x + w / 2, f = z + w / 2; for (const [p, q, r, s] of sides(a, b, e, f)) if (alley(p, q, r, s)) bk('marks').quad([p, CURB, q], [r, CURB, s], [r, h, s], [p, h, q], [u, v + .003, u + .329, v + .003, u + .329, v + .497, u, v + .497], col); for (const [p, q, r, s] of sides(a, b, e, f)) if (!alley(p, q, r, s)) dress('marks', PLACE[kind], frame(p, q, r, s, h), [u, v + .003, .329, .494], p, q);
  let y = h; if (kind === 'hospital') { fbox('glassB', a + 1, h, b + 1, e - 1, h + 13, f - 1, [1.05, 1.05, 1.05]); y += 13; } flat('roof', a, b, e, f, h, 6); roofStuff(a + (y > h ? 1 : 0), b + (y > h ? 1 : 0), e - (y > h ? 1 : 0), f - (y > h ? 1 : 0), y);
  if (kind === 'club') { const c = hex('#ff3f9a').map(k => k * 2), g = hex('#38e8ff').map(k => k * 1.8); for (const [i, k] of [[c, h + .75], [g, h + 1.1]]) for (const [p, q, r, s] of sides(a - .12, b - .12, e + .12, f + .12)) bk('neon').quad([p, k, q], [r, k, s], [r, k + .16, s], [p, k + .16, q], [0, 0, 1, 0, 1, 1, 0, 1], i); }
  if (kind === 'police') { box('plain', x - .08, y, z - .08, x + .08, y + 9, z + .08, { col: [.85, .85, .85] }); box('plain', x + .1, y + 7, z - .03, x + 3, y + 8.8, z + .03, { col: hex('#2458b8') }); } solid(a, b, w, w, y);
}
function gas(x, z, s) { // תחנת דלק: חנות, גגון ומשאבות
  flat('oil', x, z, x + s, z + s, CURB + .02, 6); mark('gas', x + s / 2, z + s - 9.5); const a = x + s / 2 - 10, b = z + 5, e = a + 20, f = b + 10; box('plain', a, 5, b, e, 5.9, f, { col: [1, .98, .94] });
  for (const [i, k] of [['#ff7a1a', 5.55], ['#1f5fae', 5.2]]) for (const [p, q, r, t] of sides(a - .04, b - .04, e + .04, f + .04)) bk('neon').quad([p, k, q], [r, k, t], [r, k + .22, t], [p, k + .22, q], [0, 0, 1, 0, 1, 1, 0, 1], hex(i).map(v => v * 1.4)); bk('neon').quad([a + 1, 4.98, b + 1], [e - 1, 4.98, b + 1], [e - 1, 4.98, f - 1], [a + 1, 4.98, f - 1], [0, 0, 1, 0, 1, 1, 0, 1], [.95, .9, .8]);
  for (const p of [a + 4, e - 4]) { box('plain', p - 2.6, CURB, b + 4.3, p + 2.6, .34, f - 4.3, { col: [.85, .82, .75] }); box('plain', p - .22, .3, b + 4.8, p + .22, 5, b + 5.2, { col: [.92, .92, .92] }); for (const q of [-1.5, 1.5]) { box('plain', p + q - .4, .34, b + 4.65, p + q + .4, 2.1, b + 5.35, { col: hex('#e8521f') }); box('plain', p + q - .3, 1.25, b + 4.6, p + q + .3, 1.8, b + 5.4, { col: [.08, .1, .12] }); } solid(p - 2.6, b + 4.3, 5.2, 1.4, 1.5); }
}
const flat = (m, x0, z0, x1, z1, y, s, col = [1, 1, 1]) => bk(m).quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [x0 / s, -z1 / s, x1 / s, -z1 / s, x1 / s, -z0 / s, x0 / s, -z0 / s], col);
function roofStuff(x0, z0, x1, z1, y) {
  const g = [.72, .72, .74], w = x1 - x0, d = z1 - z0; for (const [a, b, c, e] of [[x0, z0, x1, z0 + .4], [x0, z1 - .4, x1, z1], [x0, z0, x0 + .4, z1], [x1 - .4, z0, x1, z1]]) box('plain', a, y, b, c, y + .9, e, { col: [.8, .77, .73] });
  if (w < 7 || d < 7) return; { const m = pk(['tar', 'solar', 'solar', 'gravel']), e = m === 'solar' ? .35 : .05; if (m === 'solar') box('plain', x0 + w * .22, y, z0 + d * .22, x1 - w * .22, y + .3, z1 - d * .22, { col: [.3, .3, .32], top: null }); flat(m, x0 + w * .2, z0 + d * .2, x1 - w * .2, z1 - d * .2, y + e, m === 'tar' ? 5 : 4); }
  for (let k = 0; k < 4; k++) { const a = x0 + 1.5 + sr() * (w - 5), b = z0 + 1.5 + sr() * (d - 5); box('plain', a, y, b, a + 1.4 + sr(), y + 1 + sr() * .8, b + 1.5, { col: g }); }
  const a = x0 + w * .35, b = z0 + d * .35; box('plain', a, y, b, a + 3.2, y + 2.8, b + 3.2, { col: [.75, .7, .66] });
}
let lobbyF = null; function lobbyFront(a, b, c, d, h) { // כניסה לבניין משרדים או דירות
  const F = frame(a, b, c, d, h), l = F.L, s = LOBBY(lobbyF === 'flat', l), D = addDoor(s, a, b, F.tx, F.tz, l, null, h - CURB), e = 1.75 / l, top = 1 - 3.5 / (h - CURB), m = lobbyF === 'flat' ? 'stucco' : 'stone', k = m === 'stucco' ? 5 : 3.6; D.ops = openings(s, [[.5 - e, top, .5 + e, 1, .2]]); holed(m, F, [0, 0, l / k, (h - CURB) / k], [0, 0, 1, 1], 0, D, m === 'stucco' ? [.95, .86, .74] : [1.1, 1.08, 1.05]);
  const dU = .248 / (2 * e), dV = .496 / (1 - top); relief('props', F, [.251 - (.5 - e) * dU, .502, dU, dV], [.5 - e, top, .5 + e, 1, .2], [1.15, 1.15, 1.15], D); const p = F.at, B = (m, x0, y0, x1, y1, o, col) => { const uv = [0, 0, 1, 0, 1, 1, 0, 1], q = (...k) => bk(m).quad(...k, uv, col); q(p(x0, y1, o), p(x1, y1, o), p(x1, y0, o), p(x0, y0, o)); q(p(x0, y1), p(x0, y1, o), p(x0, y0, o), p(x0, y0)); q(p(x1, y1, o), p(x1, y1), p(x1, y0), p(x1, y0, o)); q(p(x0, y0, o), p(x1, y0, o), p(x1, y0), p(x0, y0)); q(p(x0, y1), p(x1, y1), p(x1, y1, o), p(x0, y1, o)); };
  B('plain', .5 - e * 1.3, top - .07, .5 + e * 1.3, top - .015, 1.7, lobbyF === 'flat' ? [.45, .3, .2] : [.2, .22, .25]); B('neon', .5 - e * 1.3, top - .05, .5 + e * 1.3, top - .035, 1.72, lobbyF === 'flat' ? [1.5, 1, .5] : [.5, 1.2, 1.5]); for (const u of [-2.6, 2.6]) { const [x, , z] = p(.5 + u / l, 1, .7); pots.push({ x, z, y: CURB, s: 1.25, r: sr() * 6, c: 0xd9d0c2 }); solid(x - .2, z - .2, .4, .4, 1, true); }
}
let hotelM = null; function hotelFront(a, b, c, d, h) { // כניסת מלון: קיר ארט דקו, דלתות זכוכית וגגון מואר
  const F = frame(a, b, c, d, h), l = F.L, [tw, th, n] = FAC[hotelM], u = Math.max(1, Math.round(l / tw * n)) / n, D = addDoor(HOTEL, a, b, F.tx, F.tz, l, null, h - CURB); { const e = 2.1 / l; D.ops = openings(HOTEL, [[.5 - e, 1 - 3.6 / (h - CURB), .5 + e, 1, .25]]); } holed(hotelM, F, [0, 0, u, 6.5 / th], [0, 0, 1, 1], 0, D, [1.05, 1.05, 1.05]); const it = (X, w, H, o) => { const u0 = X / l, dU = .248 / (w / l), v = 1 - H / (h - CURB); relief('props', F, [.251 - u0 * dU, .502, dU, .496 / (1 - v)], [u0, v, u0 + w / l, 1, o], [1.15, 1.15, 1.15], D); }; it(l / 2 - 2.1, 4.2, 3.6, .25);
  const e = 3 / l, bar = (y0, y1, o, x0, x1, m, col) => { const p = F.at, B = bk(m), uv = [0, 0, 1, 0, 1, 1, 0, 1], q = (...k) => B.quad(...k, uv, col); q(p(x0, y1, o), p(x1, y1, o), p(x1, y0, o), p(x0, y0, o)); q(p(x0, y1), p(x0, y1, o), p(x0, y0, o), p(x0, y0)); q(p(x1, y1, o), p(x1, y1), p(x1, y0), p(x1, y0, o)); q(p(x0, y0, o), p(x1, y0, o), p(x1, y0), p(x0, y0)); q(p(x0, y1), p(x1, y1), p(x1, y1, o), p(x0, y1, o)); };
  bar(.26, .34, 2.2, .5 - e, .5 + e, 'plain', [.98, .92, .85]); bar(.285, .3, 2.23, .5 - e, .5 + e, 'neon', hex('#ff4f9a').map(v => v * 1.8)); bar(.31, .32, 2.23, .5 - e, .5 + e, 'neon', hex('#38e8ff').map(v => v * 1.6)); bar(.341, .345, 2, .5 - e * .9, .5 + e * .9, 'neon', [1.2, 1, .7]);
  for (const k of [-2.7, 2.7]) { const [x, , z] = F.at(.5 + k / l, 1, 1); pots.push({ x, z, y: CURB, s: 1.15, r: sr() * 6, c: 0xe9dcc6 }); solid(x - .25, z - .25, .5, .5, 1, true); }
}
function podium(x0, z0, x1, z1, h = 5.8) { // חנויות מצולמות מסביב
  for (const [a, b, c, d] of sides(x0, z0, x1, z1)) {
    const l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 9)); let last = -1;
    if (alley(a, b, c, d)) { // סמטה: קיר פשוט עם דלתות מתכת ומזגנים
      const m = pk(['stucco', 'stone', 'stucco']), w = FAC[m], g = .62 + sr() * .3; bk(m).quad([a, CURB, b], [c, CURB, d], [c, h, d], [a, h, b], [0, 0, l / w[0], 0, l / w[0], h / w[1], 0, h / w[1]], m === 'stone' ? [1, 1, 1] : [g, g * .95, g * .88]); const F = frame(a, b, c, d, h);
      const item = (i, x, w, y0, H, o) => { const u0 = x / l, u1 = (x + w) / l, v1 = 1 - (y0 - CURB) / (h - CURB), v0 = 1 - (y0 + H - CURB) / (h - CURB), dU = .248 / (u1 - u0), dV = .496 / (v1 - v0), U = i % 4 / 4 + .001 - u0 * dU, V = (i < 4 ? .502 : .002) - (1 - v1) * dV; relief('props', F, [U, V, dU, dV], [u0, v0, u1, v1, o], [1, 1, 1]); };
      item(sr() < .5 ? 2 : 3, l * .2, 2.3, CURB, 2.5, .1); if (l > 12) item(3, l * .62, 3, CURB, 3, .1); for (let k = 0; k < 3; k++) item(5, l * (.12 + k * .3) + sr(), 1, 3.7 + sr() * .5, .82, .42); continue;
    }
    if (hotelM && l > 12) { hotelFront(a, b, c, d, h); hotelM = null; continue; }
    for (let k = 0; k < n; k++) { let i = sr() * 9 | 0; if (i === last) i = (i + 4) % 9; last = i; if (lobbyF && k === (n > 1 ? 1 : 0)) { const X = t => a + (c - a) * t, Z = t => b + (d - b) * t; lobbyFront(X(k / n), Z(k / n), X((k + 1) / n), Z((k + 1) / n), h); lobbyF = null; continue; } const u = i % 3 / 3 + .002, v = 1 - ((i / 3 | 0) + 1) / 3 + .002, X = t => a + (c - a) * t, Z = t => b + (d - b) * t, p = X(k / n), q = Z(k / n), r = X((k + 1) / n), s = Z((k + 1) / n); dress('shops', SHOP[i], frame(p, q, r, s, h), [u, v, .329, .329], p, q); }
  }
  box('plain', x0 - .3, h, z0 - .3, x1 + .3, h + .4, z1 + .3, { col: [.86, .8, .74] });
}
function vsign(x, z, y0, y1, ax) { // שלט אנכי מואר
  const s = sr() * 8 | 0, u = s / 8, h = y1 - y0, w = h / 7.5; const uv = [u, 0, u + .125, 0, u + .125, 1, u, 1];
  if (ax) { bk('signs').quad([x, y0, z + .2], [x + w * ax, y0, z + .2], [x + w * ax, y1, z + .2], [x, y1, z + .2], ax > 0 ? uv : [u + .125, 0, u, 0, u, 1, u + .125, 1]); bk('signs').quad([x + w * ax, y0, z - .2], [x, y0, z - .2], [x, y1, z - .2], [x + w * ax, y1, z - .2], ax > 0 ? uv : [u + .125, 0, u, 0, u, 1, u + .125, 1]); }
}
function tower(x, z, w, d) {
  const m = pk(['glassB', 'glassB', 'glassG', 'night', 'office', 'glassG', 'apart']), c = tint(), fl = 14 + (sr() * 26 | 0); lobbyF = m === 'apart' || m === 'night' ? 'flat' : 'office'; let y = 6.2, a = x, b = z, e = x + w, f = z + d, left = fl; podium(x, z, x + w, z + d);
  const n = 1 + (sr() * 3 | 0); for (let k = 0; k < n; k++) { const h = Math.max(3, k === n - 1 ? left : left * .55 | 0) * 3.25; left -= h / 3.25; fbox(m, a, y, b, e, y + h, f, c); y += h; if (k < n - 1) { const s = 1.8; a += s; b += s; e -= s; f -= s; } }
  roofStuff(a, b, e, f, y); if (sr() < .6) { const cx = (a + e) / 2, cz = (b + f) / 2; box('plain', cx - .18, y, cz - .18, cx + .18, y + 14, cz + .18, { col: [.8, .8, .8] }); box('neon', cx - .3, y + 14, cz - .3, cx + .3, y + 14.6, cz + .3, { col: [2, .1, .15] }); }
  const nc = hex(pk(['#ff4f9a', '#38e8ff', '#ffb03a'])).map(v => v * 1.6); for (const [p, q, r, s] of sides(a - .1, b - .1, e + .1, f + .1)) bk('neon').quad([p, y - .5, q], [r, y - .5, s], [r, y - .15, s], [p, y - .15, q], [0, 0, 1, 0, 1, 1, 0, 1], nc);
  solid(x, z, w, d, y);
}
function mid(x, z, w, d, old) {
  const h = (3 + (sr() * 6 | 0)) * 3.25, m = pk(['brick', 'apart', 'office', 'apart', 'brick', 'night', 'park', old && 'old', old && 'old'].filter(Boolean)), y = 6.2; lobbyF = m === 'office' || m === 'park' ? 'office' : 'flat'; podium(x, z, x + w, z + d); fbox(m, x, y, z, x + w, y + h, z + d, tint()); roofStuff(x, z, x + w, z + d, y + h);
  if (sr() < .5) vsign(x + w, z + d * .5, y + 1, y + Math.min(h, 13), 1); else if (sr() < .4) { const s = sr() * 4 | 0, q = y + h + 1.6, v = 1 - s / 4; bk('ads').quad([x + 1, q, z + d - 1], [x + w - 1, q, z + d - 1], [x + w - 1, q + (w - 2) / 4, z + d - 1], [x + 1, q + (w - 2) / 4, z + d - 1], [0, v - .25, 1, v - .25, 1, v, 0, v]); box('plain', x + 1, y + h, z + d - 1.4, x + w - 1, q + (w - 2) / 4, z + d - 1.05, { col: [.25, .24, .27] }); }
  solid(x, z, w, d, y + h);
}
function deco(x, z, w, d) {
  const fl = 3 + (sr() * 4 | 0), y = 6.2, h = fl * 3.25, m = pk(['pink', 'aqua', 'lemon']), wall = { pink: '#e8909c', aqua: '#6fc4bc', lemon: '#ecd58c' }[m]; hotelM = m; podium(x, z, x + w, z + d); fbox(m, x, y, z, x + w, y + h, z + d, tint());
  box('plain', x - .5, y + h - .3, z - .5, x + w + .5, y + h, z + d + .5, { col: [.98, .93, .87] });
  const cx = x + w, cz = z + d / 2; box('plain', cx - .05, y, cz - 1.4, cx + 1.1, y + h + 5, cz + 1.4, { col: hex(wall) }); vsign(cx + 1.1, cz, y + 1, y + h + 4.6, 1);
  const nc = hex(pk(['#ff4f9a', '#38e8ff', '#ffb03a', '#b58cff'])).map(v => v * 1.8); for (const [p, q, r, s] of sides(x - .6, z - .6, x + w + .6, z + d + .6)) bk('neon').quad([p, y + h - .1, q], [r, y + h - .1, s], [r, y + h + .1, s], [p, y + h + .1, q], [0, 0, 1, 0, 1, 1, 0, 1], nc);
  roofStuff(x + 1, z + 1, x + w - 2, z + d - 1, y + h); solid(x, z, w + 1.1, d, y + h);
}
function hip(x0, z0, x1, z1, y, h) {
  const o = .7, a = x0 - o, b = z0 - o, c = x1 + o, d = z1 + o, r = Math.min(c - a, d - b) / 2, X0 = a + r, X1 = c - r, zc = (b + d) / 2, L = (c - a) / 2, S = r / 2, m = bk('tile');
  m.quad([a, y, d], [c, y, d], [X1, y + h, zc], [X0, y + h, zc], [0, 0, L, 0, L - S, S, S, S]); m.quad([c, y, b], [a, y, b], [X0, y + h, zc], [X1, y + h, zc], [0, 0, L, 0, L - S, S, S, S]);
  const q = (d - b) / 2; m.quad([c, y, d], [c, y, b], [X1, y + h, zc], [X1, y + h, zc], [0, 0, q, 0, q / 2, S, q / 2, S]); m.quad([a, y, b], [a, y, d], [X0, y + h, zc], [X0, y + h, zc], [0, 0, q, 0, q / 2, S, q / 2, S]);
}
function villa(x, z, s) {
  flat('grass', x, z, x + s, z + s, CURB + .02, 5); const w = 11 + sr() * 2, d = 9, X = x + 1.5, Z = z + 1.5, c = pk([[1, .97, .92], [1, .86, .78], [.98, .92, .76], [.85, .95, .95]]);
  for (const [a, b, e, f] of sides(X, Z, X + w, Z + d).slice(1)) { const l = Math.hypot(e - a, f - b); bk('villa').quad([a, 0, b], [e, 0, f], [e, 6.4, f], [a, 6.4, b], [0, 0, l / 11, 0, l / 11, 1, 0, 1], c); } hip(X, Z, X + w, Z + d, 6.4, 2.6); box('villa', X + w - .1, 0, Z + 1, X + w + 4, 3.4, Z + d - 1, { tw: 11, th: 6.4, col: c, top: null }); hip(X + w + .72, Z + 1, X + w + 4, Z + d - 1, 3.4, 1.3); solid(X, Z, w + 4, d, 7); { const F = frame(X, Z + d, X + w, Z + d, 6.4), u = 1 - 1.75 / w, dU = .248 / (1.45 / w), v = 1 - 2.6 / 6.24, sv = VILLA(u, w), D = addDoor(sv, X, Z + d, F.tx, F.tz, F.L, null, 6.24); D.ops = openings(sv, [[u, v, u + 1.45 / w, 1, .12]]); holed('villa', F, [0, .025, w / 11, .975], [0, 0, 1, 1], 0, D, c); relief('props', F, [.001 - u * dU, .502, dU, .496 / (1 - v)], [u, v, u + 1.45 / w, 1, .12], [1.2, 1.2, 1.2], D); box('stone', X + w - 2.1, CURB, Z + d, X + w + .1, CURB + .08, Z + d + 1.3, { tw: 3.6, th: 3.6 }); for (const q of [-2.25, .12]) pots.push({ x: X + w + q, z: Z + d + .5, y: CURB, s: 1, r: sr() * 6, c: 0xb5603a }); } if (sr() < .6) { box('stone', X + 2, 0, Z - .5, X + 3.6, 9.6, Z + .7, { tw: 3.6, th: 3.6 }); } box('stone', x + s - .5, CURB, z + 9, x + s, 1.3, z + s, { tw: 3.6, th: 3.6, top: 'plain' }); solid(x + s - .5, z + 9, .5, s - 9, 1.3);
  box('plain', x + 3, CURB, z + 13, x + 11, CURB + .12, z + 18.6, { col: [.95, .9, .82], top: 'deck' }); flat('pool', x + 3.7, z + 13.7, x + 10.3, z + 17.8, CURB + .15, 3.5); solid(x + 3.7, z + 13.7, 6.6, 4.1, .3);
  for (const [a, b, e, f] of [[x, z, x + .8, z + s], [x, z, x + s, z + .8]]) { box('hedge', a, CURB, b, e, 1.5, f, { tw: 2, th: 2 }); solid(a, b, e - a, f - b, 1.5); } palms.push({ x: x + 15.5, z: z + 16, s: .8 + sr() * .3, r: sr() * 6 }); for (let k = 0; k < 3; k++) yards.push({ x: x + 15.5 + Math.cos(k * 2.1) * 1.1, z: z + 16 + Math.sin(k * 2.1) * 1.1, y: CURB, s: .75 + k * .12, r: k });
}
function depot(x, z, s) {
  const h = 8 + sr() * 3, mc = pk([[1.3, 1.3, 1.3], [1.05, 1.35, 1.4], [1.5, 1.2, .95]]); flat('rust', x, z, x + s, z + s * .55, h, 6); sides(x, z, x + s, z + s * .55).forEach(([a, b, c, d], i) => { if (i % 2) return; const l = Math.hypot(c - a, d - b); bk('metal').quad([a, 0, b], [c, 0, d], [c, h, d], [a, h, b], [0, 0, l / 5, 0, l / 5, h / 3.3, 0, h / 3.3], mc); }); solid(x, z, s, s * .55, h); for (const [a, b, c, d] of [sides(x, z, x + s, z + s * .55)[1], sides(x, z, x + s, z + s * .55)[3]]) { const F = frame(a, b, c, d, h), l = F.L, sd = DEPOT(7 / l, 9.2 / l), D = addDoor(sd, a, b, F.tx, F.tz, l, null, h - CURB); sd.dv = 1 - 2.6 / (h - CURB); D.ops = openings(sd, [[7 / l, sd.dv, 9.2 / l, 1, .12]]); holed('metal', F, [0, 0, l / 5, h / 3.3], [0, 0, 1, 1], 0, D, mc); const it = (i, X, w, H) => { const u0 = X / l, dU = .248 / (w / l), v = 1 - H / (h - CURB); relief('props', F, [i / 4 + .001 - u0 * dU, .502, dU, .496 / (1 - v)], [u0, v, u0 + w / l, 1, .12], [1.1, 1.1, 1.1], D); }; it(3, 1, 4.6, 4.4); it(2, 7, 2.2, 2.6); } if (sr() < .75) bk('graf').quad([x + s - 2.5, .7, z - .04], [x + 2.5, .7, z - .04], [x + 2.5, 7.4, z - .04], [x + s - 2.5, 7.4, z - .04], [0, 0, 1, 0, 1, 1, 0, 1], [1.1, 1.1, 1.1]);
  for (let k = 0; k < 4; k++) { const a = x + k * (s / 4) + .3, n = 1 + (sr() * 2.4 | 0); for (let q = 0; q < n; q++) box('metal', a, CURB + q * 2.6, z + s * .62, a + 2.5, CURB + q * 2.6 + 2.55, z + s * .62 + 6.4, { tw: 5, th: 3.3, col: hex(pk(['#d9534f', '#2f7fb8', '#e0a13a', '#3f9a78', '#c65c9a'])).map(v => v * 2.6) }); solid(a, z + s * .62, 2.5, 6.4, n * 2.6); }
}
function park(x, z, s) {
  flat('grass', x, z, x + s, z + s, CURB + .02, 5); const c = s / 2; flat('plaza', x + c - 2, z, x + c + 2, z + s, CURB + .04, 4); flat('plaza', x, z + c - 2, x + s, z + c + 2, CURB + .045, 4); flat('plaza', x + c - 8, z + c - 8, x + c + 8, z + c + 8, CURB + .05, 4);
  box('plain', x + c - 3.6, CURB, z + c - 3.6, x + c + 3.6, .8, z + c + 3.6, { col: [.93, .86, .78] }); flat('pool', x + c - 3.1, z + c - 3.1, x + c + 3.1, z + c + 3.1, .83, 3); box('plain', x + c - .5, .8, z + c - .5, x + c + .5, 2.6, z + c + .5, { col: [.95, .9, .84] }); solid(x + c - 3.6, z + c - 3.6, 7.2, 7.2, 1); parks.push({ x, y: z, s });
  for (let k = 0; k < 14; k++) { const a = x + 2 + sr() * (s - 4), b = z + 2 + sr() * (s - 4); if (Math.abs(a - x - c) < 9 && Math.abs(b - z - c) < 9 || Math.abs(a - x - c) < 3 || Math.abs(b - z - c) < 3) continue; flat('dirt', a - .8, b - .8, a + .8, b + .8, CURB + .035, 2); (sr() < .55 ? trees : palms).push({ x: a, z: b, s: .8 + sr() * .5, r: sr() * 6 }); solid(a - .25, b - .25, .5, .5, 1, true); }
}
function lot(x, z, s) { flat('oil', x, z, x + s, z + s, CURB + .02, 9); for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) { const a = x + 3 + k * 4, b = z + 4 + r * (s - 14); box('plain', a - .06, CURB + .02, b, a + .06, CURB + .035, b + 6, { col: [.85, .83, .78] }); if (k < 8 && sr() < .5) parkedAt.push([a + 2, b + 3, sr() < .5 ? Math.PI / 2 : -Math.PI / 2]); } }

function estate() { // בית ענק על החוף
  const E = EST, x0 = E.x, z0 = E.z, x1 = x0 + E.D, z1 = z0 + E.L, y0 = CURB, F = 3.7, T0 = y0 + 7.1, wh = [.98, .95, .9], sd = [.86, .78, .68]; for (const l of [palms, umbrellas]) for (let k = l.length; k--;) if (l[k].x > W + 6 && l[k].z > 438 && l[k].z < 524) l.splice(k, 1);
  const d = addDoor(HOUSE, x0, z0, 0, 1, E.L, null, 7.1), S = [['front', E.L, s => [x0, z0 + s], [[11.7, 0, 14.3, 2.75, 1], ...HOLES.front]], ['back', E.L, s => [x1, z1 - s], [[E.L - 14.8, 0, E.L - 11.2, 3.1], ...HOLES.back.map(h => [E.L - h[2], h[1], E.L - h[0], h[3]])]], ['n', E.D, s => [x1 - s, z0], HOLES.side.map(h => [E.D - h[2], h[1], E.D - h[0], h[3]])], ['s', E.D, s => [x0 + s, z1], HOLES.side]];
  for (const [n, len, P, hs] of S) { const q = (m, a, b, c, e, k, uv, col) => { const p = P(a), r = P(c); bk(m).quad([p[0], y0 + b, p[1]], [r[0], y0 + b, r[1]], [r[0], y0 + e, r[1]], [p[0], y0 + e, p[1]], uv, col); }; cut(len, 0, 7.1, hs, (a, b, c, e) => q('stucco', a, b, c, e, 0, [a / 5, b / 5, c / 5, e / 5], wh)); for (const h of hs) { const B = bk('glassBP'); d.pan.push({ B, i: B.p.length / 3 }); q('glassBP', h[0], h[1], h[2], h[3], 0, [h[0] / 14, h[1] / 14, h[2] / 14, h[3] / 14], [1, 1, 1]); const p = P(h[0]), r = P(h[2]), t = .12; for (const [a, b, c, e] of [[Math.min(p[0], r[0]) - t, Math.min(p[1], r[1]) - t, Math.max(p[0], r[0]) + t, Math.max(p[1], r[1]) + t]]) { if (h[1]) box('plain', a, y0 + h[1] - .12, b, c, y0 + h[1], e, { col: sd }); box('plain', a, y0 + h[3], b, c, y0 + h[3] + .12, e, { col: sd }); } } }
  box('plain', x0 - 1.6, T0, z0 - 1, x1 + 2.6, T0 + .32, z1 + 1, { col: wh, top: 'roof' }); box('plain', x0 - .5, y0 + 3.42, z0 - .4, x1 + 2.2, y0 + 3.66, z1 + .4, { col: wh }); for (const z of [z0 + .2, z0 + 8.6, z0 + 17.4, z1 - .2]) { box('plain', x1 + 1.8, y0, z - .14, x1 + 2.08, T0, z + .14, { col: sd }); solid(x1 + 1.8, z - .14, .28, .28, 5, true); } box('solar', x0 + 3, T0 + .34, z0 + 3, x0 + 12, T0 + .46, z0 + 11, { tw: 3, th: 3 }); box('stone', x0 - .35, y0, z0 + 8.6, x0 + .02, T0 + 1.1, z0 + 11, { tw: 3.6, th: 3.6 }); box('stone', x0 - .35, y0, z0 + 15, x0 + .02, T0 + 1.1, z0 + 17.4, { tw: 3.6, th: 3.6 }); box('plain', x0 - 1.7, y0 + 3, z0 + 11, x0, y0 + 3.16, z0 + 15, { col: sd });
  flat('plaza', W + 6, z0 - 1, x0, z1 + 1, CURB, 5); flat('deck', x1, z0 - 1, x1 + 11.6, z1 + 1, CURB, 1.8); box('plain', x1 + 11.6, -.4, z0 - 1, x1 + 11.8, CURB, z1 + 1, { col: sd }); const px = x1 + 4.2, pz = z0 + 7.2; box('plain', px - .35, CURB, pz - .35, px + 3.85, CURB + .16, pz + 11.95, { col: [.95, .9, .84] }); flat('pool', px, pz, px + 3.5, pz + 11.6, CURB + .17, 3); solid(px - .35, pz - .35, 4.2, 12.3, .3); solid(x0, z0, E.D, E.L, 7.3);
  for (const [a, b] of [[x0 - 2, z0 + 1], [x0 - 2, z1 - 1], [x1 + 10.6, z0 + .6], [x1 + 10.6, z1 - .6], [E.hx - 4, E.hz + 5], [E.hx - 6, E.hz - 3]]) { palms.push({ x: a, z: b, s: 1.05 + sr() * .3, r: sr() * 6 }); solid(a - .2, b - .2, .4, .4, 1, true); } for (let k = 0; k < 9; k++) if (k < 3 || k > 5) yards.push({ x: x0 - .9, z: z0 + 1.6 + k * 2.9, y: CURB, s: .85, r: k }); parkedAt.push([W + 3.5, z0 + 5, Math.PI / 2], [W + 3.5, z0 + 21, Math.PI / 2]);
  const X = E.hx, Z = E.hz; solid(X - .1, Z, .25, 6.5, 3); solid(X + 10.9, Z, .25, 6.5, 3); solid(X, Z + 5.7, 11, .9, 3); solid(X + 4.4, Z + 2.2, 2.4, .8, 1); solid(X + 10.2, Z + 1, .8, 3, 1.5); solid(X + 12.5, Z + 1.8, 1.3, 3.2, 1.6); solid(X + .9, Z + 1, 1.3, .7, .8);
}
function mall(x, z, s) { // קניון: שלוש קומות אבן וזכוכית, כניסה מצולמת מול הרחוב, וגג זכוכית מעל החלל הפנימי
  const e = x + s, f = z + s, h = 16.2, c = [.86, .83, .8], o = .35, z1 = z + s / 2 + 13.5, z0 = z1 - 27, H = CURB + 18.2; lot0 = null;
  for (const [a, b, p, q] of sides(x, z, e, f)) { const l = Math.hypot(p - a, q - b), u = Math.round(l / 4.1) / 2, w = (n, m) => { const X = t => a + (p - a) * t, Z = t => b + (q - b) * t; bk('mallW').quad([X(n), CURB, Z(n)], [X(m), CURB, Z(m)], [X(m), h, Z(m)], [X(n), h, Z(n)], [n * u, 0, m * u, 0, m * u, 1, n * u, 1], c); }; if (a === e && p === e) { w(0, .172); w(.828, 1); } else w(0, 1); }
  dress('mallF', MALL, frame(e + o, z1, e + o, z0, H), [0, 0, 1, 1], e + o, z1); const st = [.93, .87, .78]; for (const [a, b, p, q] of [[e + o, z0, e - 7, z0], [e - 7, z0, e - 7, z1], [e - 7, z1, e + o, z1]]) bk('plain').quad([a, a === p ? h : CURB, b], [p, p === a ? h : CURB, q], [p, H, q], [a, H, b], [0, 0, 1, 0, 1, 1, 0, 1], st); flat('roof', e - 7, z0, e + o, z1, H, 6);
  box('plain', x - .25, h, z - .25, e + .2, h + .5, f + .25, { col: st, top: 'roof' }); box('glassB', x + 11, h + .5, z + 12, e - 7.5, h + 3, f - 12, { tw: 19.5, th: 19.5, col: [1.1, 1.05, 1] }); solid(x, z, s + o, s, 18); roofStuff(x + 1, z + 1, x + 10, f - 1, h + .5);
  for (const k of [-5.35, 5.35]) solid(e + o, z + s / 2 + k - .5, .95, 1, 4, true); for (const k of [-9.5, 9.5]) pots.push({ x: e + 1.3, z: z + s / 2 + k, y: CURB, s: 1.7, r: k, c: 0xe9dcc6 }); for (const k of [-16.5, 16.5]) { palms.push({ x: e + 1.7, z: z + s / 2 + k, s: 1.25, r: k }); for (let i = 0; i < 3; i++) yards.push({ x: e + 1.6 + Math.cos(i * 2.1) * .8, z: z + s / 2 + k + Math.sin(i * 2.1) * .9, y: CURB, s: .8, r: i }); }
}

export function buildCity(scene, roofGem, photo) {
  const G = grounds(), M = { ...G, ...photo, signs: new T.MeshBasicMaterial({ map: signAtlas(), vertexColors: true }), ads: new T.MeshStandardMaterial({ map: adAtlas(), emissiveMap: null, roughness: .6, vertexColors: true }), roofG: new T.MeshStandardMaterial({ map: roofGem, roughness: .85, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }) };
  M.ads.emissive = new T.Color(0xffffff); M.ads.emissiveMap = M.ads.map; M.ads.emissiveIntensity = .45; const chunks = new Map(), at = (i, j) => { const k = (i / 3 | 0) + ',' + (j / 3 | 0); if (!chunks.has(k)) chunks.set(k, {}); cur = chunks.get(k); };
  const parkSet = new Set(['3,3', '8,5', '1,5', '5,9', '9,8', '10,2', '2,8']), lotSet = new Set(['3,6', '7,8']), gasSet = new Set(['9,4', '4,3', '2,6']), SP = { '6,6': { '0,1': 'repair' }, '5,5': { '0,0': 'police' }, '7,4': { '0,0': 'hospital' }, '10,6': { '1,0': 'club' }, '10,4': { '1,1': 'surf' }, '11,5': { '1,1': 'club' }, '11,8': { '1,0': 'surf' }, '10,9': { '0,0': 'club' }, '8,3': { '1,0': 'police' }, '3,9': { '0,1': 'repair' } };
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    at(Math.min(i, N - 1), Math.min(j, N - 1)); const x = i * P, z = j * P; flat('asphalt', x, z, x + R, z + R, 0, 9);
    if (j < N) { const a = z + R, b = z + P; bk('road').quad([x, 0, b], [x + R, 0, b], [x + R, 0, a], [x, 0, a], [0, 0, 1, 0, 1, B / R, 0, B / R]); for (const [p, q] of [[a + .4, a + 3.9], [b - 3.9, b - .4]]) bk('cross').quad([x, .012, q], [x + R, .012, q], [x + R, .012, p], [x, .012, p], [0, 0, 1, 0, 1, 1, 0, 1]); }
    if (i < N) { const a = x + R, b = x + P; bk('road').quad([a, 0, z + R], [b, 0, z + R], [b, 0, z], [a, 0, z], [0, 0, 0, B / R, 1, B / R, 1, 0]); for (const [p, q] of [[a + .4, a + 3.9], [b - 3.9, b - .4]]) bk('cross').quad([p, .012, z + R], [q, .012, z + R], [q, .012, z], [p, .012, z], [0, 0, 0, 1, 1, 1, 1, 0]); }
    signals.push({ x: x - .9, z: z + R + .9, r: 0, ax: 0 }, { x: x + R + .9, z: z + R + .9, r: Math.PI / 2, ax: 1 });
    if (i === N || j === N) continue;
    const X = x + R, Z = z + R; box('plain', X, 0, Z, X + B, CURB, Z + B, { col: [.78, .75, .71], top: 'walk', topCol: [1, 1, 1] }); kinds[i * N + j] = 'city';
    const s = B - 9, a = X + 4.5, b = Z + 4.5, key = i + ',' + j; lot0 = { x: a, z: b, s }; let t; const sp = (p, q, f) => { const k = SP[key]?.[p + ',' + q]; k ? mark(k, a + p * 21.5 + 9.7, b + q * 21.5 + 9.7) : f(); }; // סוג השכונה
    if (key === '7,6') { t = 'mall'; mall(a, b, s); } else if (parkSet.has(key)) { t = 'park'; park(a, b, s); } else if (lotSet.has(key)) { t = 'lot'; lot(a, b, s); }
    else if (gasSet.has(key)) { t = 'lot'; gas(a, b, s); }
    else if (i >= 10) { t = 'deco'; for (const q of [0, 1]) for (const p of [0, 1]) sp(p, q, () => (p || sr() < .7) && deco(a + p * 21.5, b + q * 21.5, 17.5, 17.5)); }
    else if (j < 3) { t = 'villa'; for (const p of [0, 1]) for (const q of [0, 1]) villa(a + p * 21, b + q * 21, 20); }
    else if (i < 3 && j >= 8) { t = 'depot'; for (const p of [0, 1]) for (const q of [0, 1]) depot(a + p * 21.5, b + q * 21.5, 19); }
    else if (i >= 4 && i <= 8 && j >= 4 && j <= 8) { t = 'tower'; if (!SP[key] && sr() < .3) tower(a + 3, b + 3, 35, 35); else for (const p of [0, 1]) for (const q of [0, 1]) sp(p, q, () => sr() < .72 ? tower(a + p * 21, b + q * 21, 19.5, 19.5) : mid(a + p * 21, b + q * 21, 19.5, 19.5)); }
    else { t = 'mid'; const o = i < 4 || j > 8; if (!SP[key] && sr() < .3) { mid(a, b, s, 17.5, o); mid(a, b + 22, 17.5, 17.5, o); mid(a + 22, b + 22, 17.5, 17.5, o); } else for (const p of [0, 1]) for (const q of [0, 1]) sp(p, q, () => mid(a + p * 21.5, b + q * 21.5, 19, 19, o)); }
    if (t === 'depot' || t === 'mid') for (const [px, pz] of [[20.25, .8], [20.25, 39.7], [.8, 20.25], [39.7, 20.25]]) { if (inside(a + px, b + pz)) continue; box('plain', a + px - .5, CURB, b + pz - .5, a + px + .5, .75, b + pz + .5, { col: [.8, .72, .64] }); box('hedge', a + px - .42, .7, b + pz - .42, a + px + .42, 1.35, b + pz + .42, { tw: 2, th: 2 }); solid(a + px - .5, b + pz - .5, 1, 1, 1.3, true); }
    kinds[i * N + j] = t; const palmy = t !== 'depot' && t !== 'mall' && t !== 'tower' || (i + j) % 2 === 0;
    for (let k = 0; k < 3; k++) { const f = 8 + k * 17; for (const [px, pz, r] of [[X + f, Z + .9, Math.PI / 2], [X + f, Z + B - .9, -Math.PI / 2], [X + .9, Z + f, Math.PI], [X + B - .9, Z + f, 0]]) { if (t === 'mall' && k === 1 && !r) continue; if (k === 1) lamps.push({ x: px, z: pz, r, s: 1 }); else if (palmy) palms.push({ x: px, z: pz, s: .85 + sr() * .45, r: sr() * 6 }); else if (sr() < .5) bins.push({ x: px, z: pz, r, s: 1 }); solid(px - .2, pz - .2, .4, .4, 1, true); } }
  }
  at(5, 11); // חוף מסביב
  const e = -SAND, f = W + SAND; for (const [a, b, c, d] of [[e, e, f, 0], [e, W, f, f], [e, 0, 0, W], [W, 0, f, W]]) flat('sand', a, b, c, d, -.02, 6); for (const [a, b, c, d] of sides(e, e, f, f)) { const q = v => v === e ? e - 22 : f + 22; bk('wet').quad([q(a), -2, q(b)], [q(c), -2, q(d)], [c, -.02, d], [a, -.02, b], [0, 0, 100, 0, 97, 3, 3, 3], [.8, .74, .68]); }
  box('plain', W, -.02, 0, W + 6, .1, W, { col: [.9, .78, .7], top: 'plaza' });
  for (let k = 0; k < 90; k++) { const s = k % 4, f2 = sr() * W, d = 9 + sr() * 30, [x, z] = [[f2, -d], [W + d, f2], [f2, W + d], [-d, f2]][s]; palms.push({ x, z, s: .8 + sr() * .6, r: sr() * 6 }); } for (let k = 0; k < 56; k++) umbrellas.push({ x: W + 14 + k % 3 * 8 + sr() * 3, z: 8 + k / 56 * (W - 16), s: 1, r: sr() * 6, c: pk([0xff5f9e, 0x38c8d8, 0xffc24a, 0xf4efe6]) });
  for (const z of [3, 6, 9]) { const y = z * P + 30; box('plain', W + 30, 1.8, y, W + 33, 4.2, y + 3, { col: hex(pk(['#ff7fa8', '#4cc7cf', '#ffc24a'])) }); box('plain', W + 29.4, 4.2, y - .6, W + 33.6, 4.4, y + 3.6, { col: [.95, .95, .92] }); for (const [a, b] of [[30, 0], [32.7, 0], [30, 2.7], [32.7, 2.7]]) box('plain', W + a, -.1, y + b, W + a + .3, 1.8, y + b + .3, { col: [.9, .85, .8] }); }
  at(11, 7); estate(); at(5, 11);
  // מזח וגלגל ענק
  const pz = 5 * P + R / 2; box('plain', W + 30, 1.2, pz - 9, W + 150, 1.6, pz + 9, { col: [.55, .4, .3], top: 'deck' }); for (let k = 0; k < 12; k++) for (const s of [-8, 8]) box('plain', W + 34 + k * 10, -4, pz + s - .3, W + 34.6 + k * 10, 1.2, pz + s + .3, { col: [.4, .3, .24] });
  for (const [k, m] of [[0, 'pink'], [1, 'aqua'], [2, 'lemon']]) { fbox(m, W + 52 + k * 16, 1.6, pz - 8, W + 62 + k * 16, 8.1, pz - 2, [1, 1, 1], 'plain'); }
  const cast = new Set(['plain', 'tile', 'hedge', 'shops', 'marks', 'props', 'villa', 'mallF', 'mallW', ...Object.keys(FAC)]);
  for (const c of chunks.values()) for (const m in c) { const base = m.endsWith('P') && M[m.slice(0, -1)] ? m.slice(0, -1) : m, me = new T.Mesh(c[m].geo(), M[base]); c[m].mesh = me; me.receiveShadow = m !== 'neon' && m !== 'signs'; me.castShadow = cast.has(base); me.matrixAutoUpdate = false; scene.add(me); }
  const wheel = new T.Group(), sp = new T.MeshStandardMaterial({ color: 0xf4eee6, roughness: .5 }), ne = new T.MeshBasicMaterial({ color: 0xff4f9a }); for (const z of [-1.4, 1.4]) { const r = new T.Mesh(new T.TorusGeometry(19, .35, 8, 48), sp), r2 = new T.Mesh(new T.TorusGeometry(18, .16, 6, 48), ne); r.position.z = r2.position.z = z; wheel.add(r, r2); }
  const cab = new T.InstancedMesh(new T.CylinderGeometry(1.5, 1.2, 2.2, 10), new T.MeshStandardMaterial({ roughness: .4 }), 14), arm = new T.InstancedMesh(new T.BoxGeometry(38, .22, .22), sp, 14), o = new T.Object3D(), col = new T.Color(); for (let k = 0; k < 14; k++) { o.position.set(0, 0, k % 2 ? 1.4 : -1.4); o.rotation.z = k / 14 * Math.PI; o.updateMatrix(); arm.setMatrixAt(k, o.matrix); cab.setColorAt(k, col.setHSL(k / 14, .7, .6)); } cab.frustumCulled = false; wheel.add(arm); wheel.position.set(W + 126, 24, pz); scene.add(wheel, cab);
  for (const s of [-1, 1]) for (const z of [-2.6, 2.6]) { const l = new T.Mesh(new T.CylinderGeometry(.4, .6, 25, 8), sp); l.position.set(W + 126 + s * 5, 12.5, pz + z); l.rotation.z = s * .4; scene.add(l); }
  const seaT = M.sea.map; seaT.repeat.set(125, 125); const wn = waterNormal(); wn.repeat.set(170, 170); const sea = new T.Mesh(new T.PlaneGeometry(4400, 4400), new T.MeshStandardMaterial({ color: 0x8fb9bd, map: seaT, roughness: .16, metalness: .2, normalMap: wn, normalScale: new T.Vector2(.55, .55) })); sea.rotation.x = -Math.PI / 2; sea.position.set(W / 2, -1.05, W / 2); scene.add(sea);
  const far = new T.Mesh(new T.CylinderGeometry(1700, 1700, 260, 48, 1, true), new T.MeshBasicMaterial({ map: farTex(), transparent: true, side: T.BackSide, fog: false, depthWrite: false })); far.position.set(W / 2, 118, W / 2); far.renderOrder = -1; scene.add(far);
  return { M, update(t) { wn.offset.set(t * .012, t * .02); wheel.rotation.z = t * .12; for (let k = 0; k < 14; k++) { const a = t * .12 + k / 14 * 6.2832; o.rotation.set(0, 0, 0); o.position.set(wheel.position.x + Math.cos(a) * 19, wheel.position.y + Math.sin(a) * 19 - 1, pz); o.updateMatrix(); cab.setMatrixAt(k, o.matrix); } cab.instanceMatrix.needsUpdate = true; } };
}
