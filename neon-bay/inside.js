// פנים החנויות: קירות מצולמים ורהיטים שנחתכו מהתמונות של ג׳מיני והפכו לגופים עם עומק
import * as T from 'three';
const H = Math.PI / 2, cache = new Map(), TL = new T.TextureLoader();
// [פריט, x, z, סיבוב]. x שלילי נמדד מימין, ['c', n] נמדד מהמרכז. d = עומק החדר
const set = (t, c, x, z, q = .72) => [[t, x, z, 0], [c, x < 0 ? x - q : x - q, z, H], [c, x < 0 ? x + q : x + q, z, -H]];
const PLAN = {
  cafe: d => [[0, ['c', -1.05], -d + 2, 0], [3, ['c', .75], -d + 2, 0], ...set(1, 2, 1.5, -2), ...set(1, 2, 1.5, -4.3), ...set(1, 2, -1.5, -2), ...set(1, 2, -1.5, -4.3)],
  pizza: d => [[0, ['c', -.4], -d + 2.1, 0], [3, .5, -d + 2.2, H], [3, .5, -d + 3, H], ...set(1, 2, 1.6, -1.9), ...set(1, 2, 1.6, -3.9), ...set(1, 2, -1.3, -4.4), ...set(1, 2, ['c', .6], -4.4)],
  bistro: d => [[0, ['c', 0], -d + 1.9, 0], ...[[1.8, -2.1], [1.8, -4.5], [-1.8, -2.1], [-1.8, -4.5]].flatMap(([x, z]) => [...set(1, 2, x, z, 1.05), [3, x, z, 0, 'up']])],
  grocery: d => [...[2.5, -2.5].flatMap(x => [-3.4, -5, -6.6].flatMap(z => [[1, x + .25, z, H], [1, x - .25, z, -H]])), [0, -1.5, -1.5, Math.PI], [2, .42, -2, H], [2, .42, -2.75, H], [2, .42, -3.5, H], [3, ['c', 0], -4.6, 0], [3, ['c', 0], -5.7, Math.PI], [3, 1.6, -1.2, Math.PI]],
  barber: d => [[0, ['c', -2.3], -d + 2.3, 0], [0, ['c', 0], -d + 2.3, 0], [0, ['c', 2.3], -d + 2.3, 0], [3, ['c', -1.15], -d + 1.9, 0], [3, ['c', 1.15], -d + 1.9, 0], [1, .35, -2, H], [1, .35, -3.6, H], [2, -.42, -1.9, -H], [2, -.42, -3.9, -H]],
  boutique: d => [[0, 1.6, -5.4, 0], [0, -1.6, -5.4, 0], [0, 1.2, -3.2, H], [2, ['c', 0], -4.9, 0], [2, ['c', 0], -6.6, 0], [1, 1, -1.1, 2.6], [1, 1.9, -.95, 3.1], [1, -1, -1.1, -2.6], [3, -1, -3.1, -H]],
  records: d => [[0, 1.7, -3.2, 0], [0, 1.7, -4.7, 0], [0, 1.7, -6.2, 0], [0, -1.7, -4.7, 0], [0, -1.7, -6.2, 0], [0, ['c', 0], -5.4, 0], [3, -1.1, -2.4, -H], [1, .5, -1.6, H], [2, .5, -d + .5, .5], [2, -.5, -d + .5, -.5]],
  gym: d => [[0, 1.3, -2, H], [0, 1.3, -3.4, H], [0, 1.3, -4.8, H], [2, ['c', -1.15], -d + .55, 0], [2, ['c', 1.15], -d + .55, 0], [1, ['c', -.8], -5, 0], [1, ['c', .8], -5, 0], [3, -.95, -2, -H], [3, -.95, -3.2, -H], [3, -.95, -4.4, -H], [2, -.45, -6.4, -H]],
  bank: d => [[0, ['c', 0], -d + 2.4, 0], [1, .45, -1.9, H], [1, .45, -2.9, H], [2, -.6, -2.7, -H], [2, .6, -5, H], [3, ['c', -1.3], -4.3, 0], [3, ['c', -.35], -4.3, 0], [3, ['c', .6], -4.3, 0]],
  surf: d => [[0, 2, -5.6, 0], [0, -2, -5.6, 0], [1, 2.2, -3.4, 0], [1, -2.2, -3.4, 0], [2, ['c', 0], -d + 2.2, 0], [3, 1.2, -1.4, 2.4], [3, -1.2, -1.4, -2.4], [0, ['c', 0], -5.2, 0]],
  club: d => [[0, ['c', 0], -d + 1.5, 0], [3, ['c', -2.4], -d + .8, .25], [3, ['c', 2.4], -d + .8, -.25], [1, -.85, -4.8, -H], [2, .7, -2.2, H], [2, .7, -4.9, H], [2, .7, -7.6, H]],
  police: d => [...[[2.2, -4], [2.2, -6.6], [-2.2, -5.2]].flatMap(([x, z]) => [[0, x, z, 0], [1, x, z - .85, 0]]), [2, -.4, -7.6, -H], [2, -.4, -8.15, -H], [2, -.4, -8.7, -H], [3, -.42, -2, -H], [3, .42, -2, H]],
  hospital: d => [[0, ['c', 0], -d + 2.3, 0], [2, .5, -2, H], [2, .5, -4.2, H], [2, -.5, -2, -H], [1, -1.7, -4.6, 0], [3, -.7, -5.9, -.4], [1, 1.7, -6.9, 0]],
  repair: d => [[0, ['c', 0], -5.4, 0], [1, 1.2, -d + .6, 0], [1, 2.5, -d + .6, 0], [3, -1.6, -d + .6, 0], [2, -.7, -1.4, -.3], [2, -1.55, -1.1, .2], [2, .7, -1.3, .3], [3, .5, -4.2, H], [1, -.45, -4.2, -H]],
  gas: d => [...[['c', -1.9], ['c', 1.9]].flatMap(([, q]) => [-4.4, -6.3].flatMap(z => [[1, ['c', q + .3], z, H], [1, ['c', q - .3], z, -H]])), [0, -1.3, -2, -H], [2, .4, -1.9, H], [2, .4, -2.75, H], [3, .45, -4.2, H], [3, .45, -5.4, H]]
};
function solid(it) { // חיתוך הצללית מהתמונה ומתיחה לעומק, כל גובה בעומק שלו
  const [X, Y, w, h] = it.r, s = it.w / w, pos = [], nor = [], uv = [], ix = []; let D0 = 0, D1 = 0;
  const vert = (x, y, z, nx, ny, nz, r) => { const u = (X + x) / 1024, v = 1 - (Y + y) / 1024; let a = (x - w / 2) * s, b = (h - y) * s, c = z; if (r) { [a, c] = [c, -a];[nx, nz] = [nz, -nx]; } pos.push(a, b, c); nor.push(nx, ny, nz); uv.push(u, v); return pos.length / 3 - 1; };
  for (const [polys, zs, r] of it.b) for (const g of polys) {
    const rings = g.map((f, k) => { let p = []; for (let i = 0; i < f.length; i += 2) p.push(new T.Vector2(f[i], -f[i + 1])); if (T.ShapeUtils.isClockWise(p) === (k === 0)) p.reverse(); return p; }), all = rings.flat(), tri = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
    for (const [z0, z1] of zs) { D0 = Math.min(D0, z0); D1 = Math.max(D1, z1); for (const rr of r ? [0, 1] : [0]) {
      const f = all.map(p => vert(p.x, -p.y, z1, 0, 0, 1, rr)), b = all.map(p => vert(p.x, -p.y, z0, 0, 0, -1, rr)); for (const [p, q, t] of tri) { ix.push(f[p], f[q], f[t], b[q], b[p], b[t]); }
      for (const ring of rings) for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, n = [dy / l, -dx / l], a = vert(p.x, -p.y, z1, n[0], n[1], 0, rr), c = vert(q.x, -q.y, z1, n[0], n[1], 0, rr), d = vert(q.x, -q.y, z0, n[0], n[1], 0, rr), e = vert(p.x, -p.y, z0, n[0], n[1], 0, rr); ix.push(a, d, c, a, e, d); }
    } }
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.setIndex(ix); return { g: G, w: it.w, h: h * s, z0: D0, z1: D1 };
}
export function load(k) {
  if (cache.has(k)) return cache.get(k).p; const e = {}, tex = async n => { const t = await TL.loadAsync('in/' + n + '.jpg'); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  e.p = Promise.all([tex(k + '_b'), tex(k + '_s'), tex(k + '_f'), fetch('in/' + k + '.json').then(r => { if (!r.ok) throw r.status; return r.json(); })]).then(([b, s, f, j]) => { Object.assign(e, { b, s, f, j, it: j.items.map(solid), m: new T.MeshStandardMaterial({ map: f, emissive: 0xffffff, emissiveMap: f, emissiveIntensity: k === 'club' ? .55 : .3, roughness: .6, metalness: .05 }) }); e.ok = true; for (const [q, o] of cache) { if (cache.size <= 4) break; if (o !== e && o.ok && q !== cache.now) { [o.b, o.s, o.f, o.m].forEach(t => t.dispose()); o.it.forEach(i => i.g.dispose()); cache.delete(q); } } });
  e.p.catch(() => cache.delete(k)); cache.set(k, e); return e.p;
}
export const ready = k => !!cache.get(k)?.ok;
export function furnish(k, g, { w, D, h, dark, own, obst, walls }) {
  cache.now = k; const e = cache.get(k), club = k === 'club', pic = (t, A, W, x, z, ry, side) => { const q = new T.PlaneGeometry(W, h), u = q.attributes.uv, R = W / h; let u0 = 0, u1 = 1, v1 = 1; if (R > A) v1 = A / R; else { const c = R / A; [u0, u1] = side === 0 ? [.5 - c / 2, .5 + c / 2] : side < 0 ? [0, c] : [1 - c, 1]; } for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) ? u1 : u0, u.getY(i) * v1); const m = new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: club ? 1.1 : .42, roughness: .85 }); own.push(m); const o = new T.Mesh(q, m); o.receiveShadow = true; o.position.set(x, h / 2, z); o.rotation.y = ry; g.add(o); };
  pic(e.b, e.j.b, w, w / 2, -D + .012, 0, 0); pic(e.s, e.j.s, D, .012, -D / 2, H, -1); pic(e.s, e.j.s, D, w - .012, -D / 2, -H, 1);
  const deck = k === 'gym' && new T.BoxGeometry(.78, .15, 1.62), belt = deck && new T.BoxGeometry(.52, .02, 1.5);
  for (const [i, px, z, ry, up] of PLAN[k](D)) {
    const t = e.it[i], x = Array.isArray(px) ? w / 2 + px[1] : px < 0 ? w + px : px, o = new T.Mesh(t.g, e.m); o.userData.keep = true; o.receiveShadow = o.castShadow = true; o.position.set(x, up ? h - t.h : .045, z); o.rotation.y = ry; g.add(o); if (up) continue;
    let z0 = t.z0, z1 = t.z1; if (deck && i === 0) { z1 = .85; for (const [q, y, c] of [[deck, .1, dark], [belt, .185, dark]]) { const b = new T.Mesh(q, c); b.position.set(0, y, .1); o.add(b); } } const c = Math.cos(ry), s = Math.sin(ry), P = [[-t.w / 2, z0], [t.w / 2, z0], [t.w / 2, z1], [-t.w / 2, z1]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]), X = P.map(p => p[0]), Z = P.map(p => p[1]);
    if (k === 'repair' && i === 0) for (const q of [-1, 1]) obst.push([x + q * 1.4 - .3, z - .3, x + q * 1.4 + .3, z + .3]); else obst.push([Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]);
  }
}
