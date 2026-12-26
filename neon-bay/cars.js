// רכבים מ-4 התמונות של ג׳מיני: הצורה נבנית מהצלליות, והתמונות מולבשות מכל כיוון. כל רכב פונה ל-X+
import * as T from 'three';
export const SPEC = {}; let TEX = {};
export async function loadCars() {
  const j = await fetch('car/cars.json').then(r => r.json()), L = new T.TextureLoader(); await Promise.all(Object.keys(j).map(async k => { const t = TEX[k] = await L.loadAsync('car/' + k + '.webp'); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; }));
  for (const k in j) { const s = SPEC[k] = j[k], r = s.r = s.W / 2 * .98, e = s.L / 2 - r - .05, n = s.L > 5.8 ? s.L > 8 ? 4 : 3 : 2; s.cs = Array.from({ length: n }, (_, i) => e - i * 2 * e / (n - 1)); s.y = k === 'bus' ? [.75, .95] : k === 'ambu' ? [1, .95] : s.H > 1.95 ? [1.05, 1] : [.66, .8]; }
}
const at = (v, a) => { const q = Math.min(a.length - 1.001, Math.max(0, v * (a.length - 1))), i = q | 0; return a[i] + (a[i + 1] - a[i]) * (q - i); };
const px = (c, u, v) => [(c[0] + Math.min(.997, Math.max(.003, u)) * c[2]) / 1024, 1 - (c[1] + (1 - Math.min(.995, Math.max(.005, v))) * c[3]) / 512];
function body(k, s) {
  const f = s.f.slice(), n = f.length, W2 = s.W / 2, bad = f.map((v, q) => q > n * .4 && v > W2 * 1.02); // המראות בולטות בצללית הקדמית, מחליקים אותן
  for (let q = 0; q < n; q++) if (bad[q]) { let a = q, b = q; while (a > 0 && bad[a]) a--; while (b < n - 1 && bad[b]) b++; f[q] = Math.min(f[a], W2) + (Math.min(f[b], W2) - Math.min(f[a], W2)) * (q - a) / Math.max(1, b - a); } for (let q = (n * .45) | 0; q < n; q++) f[q] = Math.min(f[q], f[q - 1]);
  const U = s.uv, N = s.x.length, K = 17, V = Array.from({ length: K }, (_, q) => q / (K - 1)), TZ = [.72, .4, 0, -.4, -.72], P = [], sm = a => a.map((v, q) => q && q < a.length - 1 ? (a[q - 1] + v * 2 + a[q + 1]) / 4 : v), w = sm(s.w), M = V.length * 2 + TZ.length;
  for (let q = 0; q < N; q++) { const b = s.b[q], t = Math.max(b + .05, s.t[q]), side = V.map(v => { const y = Math.min(t - .004, Math.max(b, s.H * v)); return [y, Math.max(.02, Math.min(at(y / s.H, f), w[q]) * (y > t - .02 ? .955 : y > t - .07 ? .985 : 1))]; }), top = side[K - 1][1]; for (const [y, z] of side) P.push([s.x[q], y, z]); for (const e of TZ) P.push([s.x[q], t + .012 * (1 - e * e), top * e]); for (const [y, z] of side.slice().reverse()) P.push([s.x[q], y, -z]); }
  const tri = [], row = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; tri.push([a, b, c], [b, d, c]); row.push(j, j); }
  for (const [i, f] of [[0, 1], [N - 1, 0]]) for (let j = 0; j < M / 2 - 1; j++) { const a = i * M + j, b = a + 1, c = i * M + M - 1 - j, d = c - 1; f ? tri.push([a, c, b], [b, c, d]) : tri.push([a, b, c], [b, d, c]); }
  const nr = P.map(() => [0, 0, 0]), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], fn = ([a, b, c]) => { const e = sub(P[b], P[a]), f = sub(P[c], P[a]); return [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; }; let flip = 0; const F = tri.map(fn); tri.forEach((t, i) => { flip += F[i][2] * P[t[0]][2]; }); if (flip < 0) { tri.forEach(t => t.reverse()); F.forEach(n => { n[0] *= -1; n[1] *= -1; n[2] *= -1; }); }
  tri.forEach((t, i) => t.forEach(v => { for (let q = 0; q < 3; q++) nr[v][q] += F[i][q]; })); for (const n of nr) { const l = Math.hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l; }
  const lo = Math.min(...s.b), pos = [], nor = [], uv = [], proj = { l: p => px(U.sl, .5 - p[0] / s.L, Math.max(p[1], lo + .035) / s.H - .008), r: p => px(U.sr, .5 + p[0] / s.L, Math.max(p[1], lo + .035) / s.H - .008), t: p => px(U.top, .5 - p[0] / s.L, .5 + p[2] / (2 * U.top[4])), f: p => px(U.fr, .5 - p[2] / (2 * U.fr[4]), p[1] / s.H), b: p => px(U.re, .5 + p[2] / (2 * U.re[4]), p[1] / s.H), d: () => [U.dk[0] / 1024, 1 - U.dk[1] / 512] };
  const put = (ps, ns, m) => ps.forEach((p, i) => { pos.push(...p); nor.push(...ns[i]); uv.push(...proj[m](p)); });
  tri.forEach((t, i) => { const n = F[i], l = Math.hypot(...n); if (l < 1e-9) return; const x = Math.abs(n[0]) / l * 1.12, y = n[1] / l, z = Math.abs(n[2]) / l * 1.05, j = row[i], cap = j === undefined, roof = j >= K - 1 && j < K + TZ.length, fb = n[0] > 0 ? 'f' : 'b', m = !cap && j === M - 1 ? 'd' : cap ? fb : roof ? x > .86 ? fb : 't' : Math.abs(n[0]) / l > .74 ? fb : P[t[0]][2] > 0 ? 'r' : 'l'; put(t.map(v => P[v]), t.map(v => nr[v]), m); });
  if (k === 'conv') { const a = [s.L * .145, .93], b = [s.L * .0, s.H * .985], q = [[a[0], a[1], .68], [a[0], a[1], -.68], [b[0], b[1], -.54], [b[0], b[1], .54]], n = [.55, .83, 0], g = p => [p[0], p[1], p[2]]; for (const t of [[0, 1, 2], [0, 2, 3]]) { put(t.map(i => g(q[i])), t.map(() => n), 'f'); put(t.slice().reverse().map(i => g(q[i])), t.map(() => [-.55, -.2, 0]), 'b'); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
}
function wheel(s) { // פנים הגלגל מהתמונה, דופן כהה
  const pos = [], nor = [], uv = [], c = s.uv.wh, N = 22, r = s.wr, h = .12, d = [s.uv.dk[0] / 1024, 1 - s.uv.dk[1] / 512]; for (let i = 0; i < N; i++) { const a = i / N * 6.28319, b = (i + 1) / N * 6.28319, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)], u = q => [(c[0] + (.5 + q[0] * .485) * c[2]) / 1024, 1 - (c[1] + (.5 - q[1] * .485) * c[3]) / 512];
    for (const z of [1, -1]) { const t = z > 0 ? [[0, 0], A, B] : [[0, 0], B, A]; for (const q of t) { pos.push(q[0] * r * .97, q[1] * r * .97, z * h); nor.push(q[0] * .25, q[1] * .25, z); uv.push(...u(q)); } }
    for (const [q, z] of [[A, -1], [B, -1], [B, 1], [A, -1], [B, 1], [A, 1]]) { pos.push(q[0] * r, q[1] * r, z * h * .92); nor.push(q[0], q[1], 0); uv.push(...d); } for (const [q, z, f] of [[A, .92, 1], [B, .92, 1], [B, 1, .97], [A, .92, 1], [B, 1, .97], [A, 1, .97]]) for (const e of [1]) { pos.push(q[0] * r * f, q[1] * r * f, z * h * e); nor.push(q[0] * .7, q[1] * .7, .7 * e); uv.push(...d); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
}
export class Cars {
  constructor(scene, max = 36) {
    this.max = max; this.t = {}; const inst = (g, m, n) => { const i = new T.InstancedMesh(g, m, n); i.frustumCulled = false; i.castShadow = i.receiveShadow = true; i.count = 0; scene.add(i); return i; };
    for (const k in SPEC) {
      const s = SPEC[k], m = new T.MeshPhysicalMaterial({ map: TEX[k], roughness: .42, metalness: .12, clearcoat: .85, clearcoatRoughness: .07, envMapIntensity: 1.15, emissive: 0xffffff, emissiveMap: TEX[k], emissiveIntensity: s.tint ? .02 : .1 });
      // אלפא בתמונה מסמן איפה יש צבע רכב, רק שם הגוון מתחלף
      m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', 'float pm=clamp((diffuseColor.a-.51)*2.1,0.,1.);\n#ifdef USE_COLOR\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.78*vColor,pm);\n#endif\ndiffuseColor.a=1.;'); };
      this.t[k] = [inst(body(k, s), m, max), inst(wheel(s), new T.MeshStandardMaterial({ map: TEX[k], roughness: .6, metalness: .15 }), max * 4)]; s.wz = s.wb.map(x => { let b = 0; s.x.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(s.x[b] - x)) b = i; }); return Math.min(s.w[b], s.W / 2) - .1; }); this.t[k][0].setColorAt(0, new T.Color(1, 1, 1));
    }
    this.o = new T.Object3D(); this.w = new T.Object3D(); this.m = new T.Matrix4(); this.c = new T.Color(); this.o.rotation.order = 'YZX'; this.w.rotation.order = 'YXZ';
  }
  draw(cars) {
    const n = {}, { o, w, m } = this; for (const k in this.t) n[k] = 0;
    for (const c of cars) {
      const s = SPEC[c.k], [b, wh] = this.t[c.k], i = n[c.k]; if (i >= this.max) continue; n[c.k]++; o.position.set(c.x, c.h, c.y); o.rotation.set(c.roll || 0, -c.a, c.pitch || 0); o.updateMatrix(); b.setMatrixAt(i, o.matrix); b.setColorAt(i, this.c.set(c.hp > 0 ? c.col : 0x1c1a1a));
      o.rotation.set(0, -c.a, 0); o.updateMatrix(); let q = i * 4; s.wb.forEach((x, j) => { for (const z of [-1, 1]) { w.position.set(x, s.wr, z * s.wz[j]); w.rotation.set(0, (j ? 0 : -(c.st || 0) * .5) + (z < 0 ? Math.PI : 0), (c.spin || 0) * -z); w.updateMatrix(); m.multiplyMatrices(o.matrix, w.matrix); wh.setMatrixAt(q++, m); } });
    }
    for (const k in this.t) { const [b, h] = this.t[k]; b.count = n[k]; h.count = n[k] * 4; b.instanceMatrix.needsUpdate = h.instanceMatrix.needsUpdate = true; if (b.instanceColor) b.instanceColor.needsUpdate = true; }
  }
}
