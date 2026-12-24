// The exercise figures, checked without a browser: node test/figures.js
// Correct form as far as numbers can tell it (hands and feet reach what they hold, nothing sinks into the floor, no joint bends further than a
// person's or the wrong way), and calm motion: every outline keeps its points and glides, no joint jerks, no shape comes or goes on the way.
const fs = require('fs'), path = require('path'), SRC = path.join(__dirname, '..', 'src');
const frames = require('../tools/figure_frames.js');                         // loads the figures too
const I = global.ILLO, U = I._, plan = JSON.parse(fs.readFileSync(path.join(SRC, 'plan.json'), 'utf8')), LIB = require(path.join(SRC, 'library.js')), PREP = require(path.join(SRC, 'prep.js'));
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
const keys = I.keys(), list = LIB.build(plan), moves = PREP.WARM.concat(PREP.STRETCH), some = (a) => a.slice(0, 6).join('; ');
const opt = (e) => { const m = Object.keys(e.muscles), hot = m.filter(x => e.muscles[x] >= 1); return hot.length ? { hot, warm: m.filter(x => e.muscles[x] < 1) } : {}; };
const moving = keys.filter(k => { const e = I.get(k); return e.fn || e.at || e.b; }), deg = (a, b) => Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) * 180 / Math.PI, sub = (a, b) => [a[0] - b[0], a[1] - b[1]];

// ---- every exercise has one, and it marks the muscles the library names
const none = list.concat(moves).filter(e => !I.has(e.illo)).map(e => e.id), dark = [], unlit = [];
list.forEach(e => { const s = I.render(e.illo, null, Object.assign({ id: 't' }, opt(e))); if (!/class="il-h"/.test(s)) unlit.push(e.id); if (/NaN|undefined|Infinity/.test(s)) dark.push(e.id); });
ok(!none.length && list.length >= 139 && moves.length === 41, 'all ' + list.length + ' exercises and ' + moves.length + ' warm-up moves and stretches have a figure ' + none);
ok(!dark.length && !unlit.length, 'each marks at least one working muscle: ' + some(unlit) + some(dark));
const used = {}; list.forEach(e => { if (!e.sport && e.log !== 'cardio') (used[e.illo] = used[e.illo] || []).push(e.id); });
const shared = Object.keys(used).filter(k => used[k].length > 3); ok(!shared.length, 'exercises that look different have figures of their own (no figure stands for more than three): ' + shared);
const small = keys.map(k => I.render(k, null, { small: 1 }).length); ok(Math.max(...small) < 17000 && !/clipPath/.test(I.render('bench-press', null, { small: 1 })), 'a picture for a list stays light: at most ' + Math.max(...small) + ' characters');

// ---- form
const far = [], low = [], joint = [], LIM = { knee: [-2, 152], ankle: [-37, 92], hip: [-34, 152], elbow: [-4, 168], neck: [-42, 42] };
const LOOSE = { 'mob-lunge-rotation': 'hip', 'mob-childs-pose': 'hip ankle', 'mob-figure-four': 'knee ankle' };                 // the leg is out to the side of the trunk, or lies across
keys.forEach(k => {
  const ex = I.get(k), f = ex.face || 1; let F, el;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40; F = I.build(k, t); const J = F.J, p = I.poseAt(ex, t); if (J.far > 0.25) { far.push(k + ' by ' + J.far.toFixed(1)); break; }
    if (J.front) continue;
    if (ex.ground !== false && !ex.rot) { const y = Math.max(J.head[1] + 6.7, J.hip[1] + 5.9, ...J.hand.map((h, q) => h[1] + (J.wr[q].flat ? 2.7 : 2.6)), ...J.knee.map(q => q[1] + 3.7), ...J.ankle.map((q, n) => q[1] + Math.max(0, 3.3 * Math.cos((f > 0 ? J.fd[n] : 180 - J.fd[n]) * Math.PI / 180)))); if (y > 110.4) { low.push(k + ' ' + (y - 109.2).toFixed(1) + ' at ' + t); break; } }
    const see = (n, v) => { const l = LIM[n]; if ((v < l[0] || v > l[1]) && !(LOOSE[k] || '').includes(n)) joint.push(k + ' ' + n + ' ' + v.toFixed(0) + ' at ' + t); };
    if (!el) el = F.arms.map(a => a.u.n[1] * a.u.d[0] - a.u.n[0] * a.u.d[1] > 0 ? 1 : -1);
    J.knee.forEach((q, j) => { const th = sub(q, J.ho[j]), sh = sub(J.ankle[j], q); see('knee', deg(th, sh) * f); see('hip', -deg([-J.d1[0], -J.d1[1]], th) * f); let d = (J.fd[j] - (Math.atan2(sh[1], sh[0]) * 180 / Math.PI - 90 * f)) * f; see('ankle', ((d + 180) % 360 + 360) % 360 - 180); });
    J.el.forEach((q, j) => { let a = deg(sub(q, J.so[j]), sub(J.hand[j], q)) * el[j]; see('elbow', a < -120 ? a + 360 : a); }); see('neck', p.head || 0);
  }
});
// from the front or from behind: an arm or a leg may only point across the body where the exercise is made of that, or left and right were mixed up
const ACROSS = { 'cable-lateral-raise': 1, 'cable-rear-fly': 1, 'russian-twist': 1, 'woodchop': 1, 'mob-cross-body': 1, 'mob-leg-swing-side': 1, 'mob-hip-9090': 1, 'mob-lying-twist': 1 }, over = [];
keys.forEach(k => {
  const ex = I.get(k); if (ex.v === 'side' || ACROSS[k]) return; const n = moving.includes(k) ? 20 : 0;
  for (let i = 0; i <= n; i++) {
    const J = I.solve(ex, I.poseAt(ex, n ? i / n : 0)), out = (a, b, d, j) => { const v = U.unit(sub(b, a)); return (v[1] * d[0] - v[0] * d[1]) * (j ? 1 : -1); };
    if (J.el.some((e, j) => out(J.so[j], e, J.d2, j) < -0.35) || J.knee.some((e, j) => out(J.ho[j], e, J.d1, j) < -0.2)) { over.push(k + ' at ' + (n ? i / n : 0)); return; }
  }
});
ok(!over.length, 'arms and legs stay on their own side of the body: ' + some(over));
ok(!far.length, 'hands and feet reach what they hold or stand on: ' + some(far)); ok(!low.length, 'nothing sinks into the floor: ' + some(low)); ok(!joint.length, 'no joint bends the wrong way or too far: ' + some(joint));

// ---- calm motion. In real time, 60 pictures a second: how much any joint changes its speed from one picture to the next (runners' feet do it most)
const jerk = [], loop = [];
moving.forEach(k => {
  const ex = I.get(k), per = ex.fn ? ex.period || 2400 : ex.ms ? ex.ms.reduce((a, b) => a + b) : 3550, n = Math.round(per * 0.06), P = []; let top = 0, at = 0;
  for (let i = -1; i <= n; i++) { const J = I.solve(ex, I.poseAt(ex, I.phase(k, ((i + n) % n) * per / n))); P.push([J.hip, J.sh, J.head].concat(J.el, J.hand, J.knee, J.ankle)); }
  for (let i = 1; i < P.length - 1; i++) P[i].forEach((b, q) => { const a = P[i - 1][q], c = P[i + 1][q], d = Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1]); if (d > top) { top = d; at = (i - 1) / n; } });
  if (top > (/run|cardio/.test(k) ? 1.5 : 0.7)) jerk.push(k + ' ' + top.toFixed(2) + ' at ' + at.toFixed(2));
});
ok(!jerk.length, moving.length + ' movements, no joint jerks: ' + some(jerk));
// The outlines of the body: in steps four times finer the largest step of any point must become smaller too, or something jumps
const jump = [], change = [];
function lines(k, t) { const F = I.build(k, t); return [F.torso, F.neck, F.head].concat(F.legs.map(l => l.line), ...F.arms.map(a => a.L || [a.line, a.hand]), F.mus.filter(m => !/biceps|triceps/.test(m.n) || !F.J.front).map(m => m.P)); }
function step(k, n) { let P, top = 0, at = 0; for (let i = 0; i <= n; i++) { const L = lines(k, i / n); if (P) { if (L.length !== P.length || L.some((x, j) => x.length !== P[j].length)) return { top: 99, at: i / n }; L.forEach((x, j) => x.forEach((p, q) => { const d = Math.hypot(p[0] - P[j][q][0], p[1] - P[j][q][1]); if (d > top) { top = d; at = i / n; } })); } P = L; } return { top, at }; }
const shapes = (k, t) => I.render(k, t, { id: 't' }).match(/<[a-zA-Z]+/g).join('');
moving.forEach(k => { const m = I.get(k).fn ? 2 : 1, a = step(k, 50 * m), b = step(k, 200 * m); if (b.top > 0.5 * a.top && b.top > 0.25) jump.push(k + ' ' + b.top.toFixed(2) + ' at ' + b.at.toFixed(3)); const s0 = shapes(k, 0); for (let i = 1; i <= 12; i++) if (shapes(k, i / 12.5) !== s0) { change.push(k + ' at ' + (i / 12.5)); break; } });
ok(!jump.length, 'every outline glides, nothing jumps: ' + some(jump)); ok(!change.length, 'no shape comes or goes on the way: ' + some(change));
moving.forEach(k => { if (!I.get(k).fn) return; const a = lines(k, 0), b = lines(k, 0.99999); const d = Math.max(...a.map((x, j) => Math.max(...x.map((p, q) => Math.hypot(p[0] - b[j][q][0], p[1] - b[j][q][1]))))); if (d > 0.1) loop.push(k + ' ' + d.toFixed(2)); });
ok(!loop.length, 'a round ends where it began: ' + some(loop));

// ---- the stored frames
ok(fs.readFileSync(path.join(SRC, 'illo-frames.js'), 'utf8') === frames(), 'the stored frames fit the figures (otherwise: node tools/figure_frames.js)');
console.log(bad ? 'figures: ' + bad + ' FAILED' : 'figures: all passed'); process.exit(bad ? 1 : 0);
