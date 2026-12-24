/* Exercise figures, 1 of 3: the skeleton. A pose says where the joints are: two keyframes (a, b and, for a curved path, a middle m),
   or a function of the moment (at for a movement there and back, fn for one that goes round). This file turns a pose into joints.
   illo-body.js puts the body on them, illo-gear.js draws the gym, and the pose files say how each exercise is done.
   Everything lives in a box of 120, with the floor at y = 109. */
var ILLO = (function () {
  'use strict';
  var RAD = Math.PI / 180, G = 109;
  /* upper arm, forearm to the middle of the fist, thigh, shin; hip to waist, waist to shoulder; neck, foot; half the shoulders, half the hips */
  var UA = 17.5, FA = 16, TH = 24, SN = 23.5, T1 = 13.5, T2 = 17, NECK = 9.5, FOOT = 8.5, SW = 10.5, HW = 4.2, PALM = 2.3;
  /* what points at us is seen a little from above: that share of its depth shows as height. From behind the camera stands lower. */
  var DEPTH = 0.36, BEHIND = -0.17;

  function dir(deg) { return [Math.cos(deg * RAD), Math.sin(deg * RAD)]; }
  function add(p, d, k) { return [p[0] + d[0] * k, p[1] + d[1] * k]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function unit(v) { var l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }
  function mixp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function smooth(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  /* ---- two bones to a point. Close to full length the bones give a hair, so a knee or an elbow glides straight instead of snapping. ---- */
  var SOFT = 0.45, GIVE = 1.03;
  function give(d, l1, l2) {
    var L = l1 + l2, lo = Math.abs(l1 - l2) + 0.3; if (d < lo) return { d: lo, k: 1 };
    if (d <= L - SOFT) return { d: d, k: 1 };
    var q = L - SOFT * Math.exp(-(d - (L - SOFT)) / SOFT), k = d / q; return k > GIVE ? { d: q * GIVE, k: GIVE, far: d - q * GIVE } : { d: d, k: k };
  }
  function reach(a, t, l1, l2, bend) {
    var dx = t[0] - a[0], dy = t[1] - a[1], d = Math.hypot(dx, dy) || 0.001, g = give(d, l1, l2), ux = dx / d, uy = dy / d, m1 = l1 * g.k, m2 = l2 * g.k;
    var k = (m1 * m1 - m2 * m2 + g.d * g.d) / (2 * g.d), h = Math.sqrt(Math.max(0, m1 * m1 - k * k));
    return { j: [a[0] + ux * k - uy * h * bend, a[1] + uy * k + ux * h * bend], e: [a[0] + ux * g.d, a[1] + uy * g.d], far: g.far || 0 };
  }
  /* the same in space, from the joint outwards: x to the side, y down, z to the front of the body; p is where the elbow or knee points */
  function reach3(t, l1, l2, p) {
    var d = Math.hypot(t[0], t[1], t[2]) || 0.001, g = give(d, l1, l2), u = [t[0] / d, t[1] / d, t[2] / d], m1 = l1 * g.k, m2 = l2 * g.k;
    var k = (m1 * m1 - m2 * m2 + g.d * g.d) / (2 * g.d), h = Math.sqrt(Math.max(0, m1 * m1 - k * k)), q = p[0] * u[0] + p[1] * u[1] + p[2] * u[2];
    var w = [p[0] - u[0] * q, p[1] - u[1] * q, p[2] - u[2] * q], l = Math.hypot(w[0], w[1], w[2]) || 1;
    return { j: [0, 1, 2].map(function (i) { return u[i] * k + w[i] / l * h; }), e: u.map(function (v) { return v * g.d; }), far: g.far || 0 };
  }

  /* ---- between the keyframes ---- */
  function mix(a, b, m, t) {
    if (m == null) return a + (b - a) * t;
    var c = 2 * m - (a + b) / 2, u = 1 - t; return u * u * a + 2 * u * t * c + t * t * b;
  }
  function limb(a, b, m, t) {
    if (!b) return a;
    var out = [], named = typeof a[0] === 'string', i, av, bv;
    for (i = 0; i < Math.max(a.length, b.length); i++) {
      av = a[i]; bv = b[i] == null ? av : b[i];
      if (typeof av === 'string' || (!named && i === 2)) { out.push(av); continue; }
      out.push(av == null ? bv : mix(av, bv, m && typeof m[i] === 'number' ? m[i] : null, t));
    }
    return out;
  }
  function poseAt(ex, t) {
    if (ex.fn) return ex.fn(t); if (ex.at) return ex.at(t);
    var a = ex.a, b = ex.b || a, m = ex.m || {}, p = {};
    function val(k, d) { var av = a[k] == null ? d : a[k], bv = b[k] == null ? av : b[k]; return mix(av, bv, m[k] != null ? m[k] : null, t); }
    p.hip = [0, 1].map(function (i) { return mix(a.hip[i], (b.hip || a.hip)[i], m.hip ? m.hip[i] : null, t); });
    p.t = val('t', -90); p.fs = val('fs', 1); p.bend = a.bend; ['curl', 'head', 'sy', 'sx', 'nk', 'tw', 'tp', 'pel'].forEach(function (k) { p[k] = val(k, 0); });
    ['hands', 'feet'].forEach(function (k) { p[k] = a[k].map(function (l, i) { return limb(l, b[k] && b[k][i], m[k] && m[k][i], t); }); });
    if (a.wr) p.wr = a.wr.map(function (w, i) { return mix(w, b.wr ? b.wr[i] : w, null, t); });
    return p;
  }

  /* ---- the back: straight, or bent evenly over a part of its length (bend: from, to) instead of folded at the waist.
     fs under 1 is a trunk that leans towards us or away. ---- */
  function spineOf(p) {
    var t = p.t == null ? -90 : p.t, c = p.curl || 0, hip = p.hip, L = T1 + T2, N = 18, X = [], i, s, q = hip, b0 = p.bend ? p.bend[0] : 1.5, b1 = p.bend ? p.bend[1] : 27, f = p.fs || 1;
    function ang(s) { return t + c * smooth(b0, b1, s); }
    if (!c) return { ang: function () { return t; }, at: function (s) { return add(hip, dir(t), s * f); } };
    X.push(hip); for (i = 1; i <= N; i++) { s = (i - 0.5) * L / N; q = add(q, dir(ang(s)), L / N * f); X.push(q); }
    return { ang: ang, at: function (s) { if (s <= 0) return add(hip, dir(t), s * f); if (s >= L) return add(X[N], dir(t + c), (s - L) * f); var k = s / L * N, j = Math.min(N - 1, Math.floor(k)); return mixp(X[j], X[j + 1], k - j); } };
  }
  /* the same back held at the shoulders instead of the hips: where the hip joint is when the shoulder is at sh */
  function hipFrom(sh, p) { var q = {}, k, s; for (k in p) q[k] = p[k]; q.hip = [0, 0]; s = spineOf(q).at(T1 + T2); return [sh[0] - s[0], sh[1] - s[1]]; }

  /* ---- a pose becomes joints ---- */
  function mirror(l, cx) {
    var o = l.slice();
    if (l[0] === 'z') return o;
    if (l[0] === 'p') { o[1] = 2 * cx - l[1]; o[3] = 2 * cx - l[3]; } else if (typeof l[0] === 'string') { o[1] = 180 - l[1]; o[2] = 180 - l[2]; }
    else { o[0] = 2 * cx - l[0]; o[2] = -(l[2] == null ? 1 : l[2]); }
    return o;
  }
  function solve(ex, p) {
    var front = ex.v === 'front' || ex.v === 'back', face = ex.face || 1, deep = ex.v === 'back' ? BEHIND : DEPTH, t = p.t == null ? -90 : p.t, curl = p.curl || 0, sp = spineOf(p);
    var d1 = dir(t), d2 = dir(t + curl), hip = p.hip, sh = sp.at(T1 + T2), hd = dir(t + curl + (p.head || 0));
    var J = { v: ex.v, front: front, face: face, deep: deep, fs: p.fs || 1, hip: hip, waist: sp.at(T1), sh: sh, spine: sp, d1: d1, d2: d2, hd: hd, head: add(sh, hd, (NECK + (p.nk || 0)) * (p.fs || 1)), tw: p.tw || 0, tp: p.tp || 0,
      so: [], el: [], hand: [], hc: [], hz: [], wr: [], ho: [], knee: [], ankle: [], toe: [], fd: [], far: 0, ka: [], kl: [] };
    J.f1 = [-d1[1] * face, d1[0] * face]; J.f2 = [-d2[1] * face, d2[0] * face];
    var hands = p.hands.slice(), feet = p.feet.slice(), px = [-d2[1], d2[0]];
    if (ex.mirror) { if (hands.length === 1) hands.push(mirror(hands[0], hip[0])); if (feet.length === 1) feet.push(mirror(feet[0], hip[0])); }
    function joint(o, l, i, l1, l2, dfl, base) {
      var side = i === 0 ? -1 : 1, r, h, e;
      if (l[0] === 'z') {
        h = reach3([l[1], l[2], l[3]], l1, l2, [l[4] == null ? 1 : l[4], l[5] == null ? 0.6 : l[5], l[6] == null ? -0.3 : l[6]]);
        r = { j: [o[0] + side * h.j[0], o[1] + h.j[1] + deep * h.j[2]], e: [o[0] + side * h.e[0], o[1] + h.e[1] + deep * h.e[2]], z: h.e[2], far: h.far };
      } else if (l[0] === 'p') r = { j: [l[1], l[2]], e: [l[3], l[4]] };
      else if (typeof l[0] === 'string') { base = l[0] === 'fkr' ? base : 0; e = add(o, dir(base + l[1]), l1); r = { j: e, e: add(e, dir(base + l[2]), l2) }; }
      else r = reach(o, l, l1, l2, l[2] == null ? dfl : l[2]);
      J.far = Math.max(J.far, r.far || 0); return r;
    }
    hands.forEach(function (h, i) {
      var tw = J.tw * RAD, sgn = i === 0 ? -1 : 1, o = front ? add(add(add(sh, px, sgn * SW * Math.cos(tw)), [0, 1], 1 + (p.sy || 0)), [0, 1], -sgn * SW * Math.sin(tw) * deep) : add(add(sh, J.f2, p.sx || 0), d2, p.sy || 0);
      var flat = ex.flat && ex.flat[i % ex.flat.length] != null, named = h[0] === 'fk' || h[0] === 'fkr', l1 = UA * (named || typeof h[0] === 'number' ? (h[3] == null ? 1 : h[3]) : 1), l2 = (FA - (flat ? PALM : 0)) * (named || typeof h[0] === 'number' ? (h[4] == null ? 1 : h[4]) : 1);
      var r = joint(o, h, i, l1, l2, 1, t + curl);
      J.so.push(o); J.el.push(r.j); J.hand.push(r.e); J.hz.push(r.z || 0); J.ka.push([dist(o, r.j) / UA, dist(r.j, r.e) / (FA - (flat ? PALM : 0))]);
      var wr = p.wr && p.wr[i % p.wr.length] || 0, fd = unit(sub(r.e, r.j)), fa = Math.atan2(fd[1], fd[0]) / RAD;
      J.wr.push(flat ? { flat: 1, a: ex.flat[i % ex.flat.length] } : { a: wr }); J.hc.push(wr && !flat ? add(add(r.e, fd, -2.9), dir(fa + wr), 2.9) : r.e);
    });
    var pd = dir(p.pel || 0);
    feet.forEach(function (f, i) {
      var o = front ? add(hip, pd, (i === 0 ? -HW : HW) * (ex.over == null ? 1 : Math.cos((p.tp || 0) * RAD))) : hip, named = f[0] === 'fk' || f[0] === 'fkr', num = typeof f[0] === 'number';
      var r = joint(o, f, i, TH * (named || num ? (f[4] == null ? 1 : f[4]) : 1), SN * (named || num ? (f[5] == null ? 1 : f[5]) : 1), -1, t), fd;
      if (named) fd = f[3] == null ? (f[0] === 'fkr' ? t : 0) + f[2] - 90 * face : f[3]; else if (f[0] === 'p') fd = f[5]; else fd = f[3];
      if (fd == null) fd = face > 0 ? 0 : 180;
      J.ho.push(o); J.knee.push(r.j); J.ankle.push(r.e); J.fd.push(fd); J.toe.push(front ? null : add(r.e, dir(fd), FOOT)); J.kl.push([dist(o, r.j) / TH, dist(r.j, r.e) / SN]);
    });
    return J;
  }

  /* ---- the moment in the movement ---- */
  function ease(x) { return x * x * x * (x * (x * 6 - 15) + 10); }
  var EX = {}, UP = 1200, TOP = 320, DOWN = 1650, REST = 380;
  function get(key) {
    var e = EX[key], b, m, q; if (!e || !e.use) return e; if (e._m) return e._m;
    b = get(e.use); m = {}; for (q in b) if (q.charAt(0) !== '_') m[q] = b[q]; for (q in e) if (q !== 'use') m[q] = e[q]; e._m = m; return m;
  }
  /* 0 is the first keyframe, 1 the second. The lift takes a good second, the way back longer; ecc marks movements whose first half is the way down. */
  function phase(key, ms) {
    var ex = get(key), c, up; if (!ex) return 0;
    if (ex.fn) { var per = ex.period || 2400; return (ms % per) / per; }
    if (!ex.b && !ex.at) return 0;
    /* ms: a tempo of its own, [there, hold, back, rest] */
    up = ex.ms || (ex.ecc ? [DOWN, TOP, UP, REST] : [UP, TOP, DOWN, REST]); c = ms % (up[0] + up[1] + up[2] + up[3]);
    if (c < up[0]) return ease(c / up[0]); c -= up[0]; if (c < up[1]) return 1; c -= up[1]; if (c < up[2]) return 1 - ease(c / up[2]); return 0;
  }
  /* the moment that says most in a still picture */
  function restT(key) { var ex = get(key); if (!ex) return 0; return ex.still != null ? ex.still : (ex.fn ? 0.12 : (ex.b || ex.at ? 0.72 : 0)); }

  return {
    EX: EX, get: get, poseAt: poseAt, solve: solve, hipFrom: hipFrom, phase: phase, restT: restT, has: function (k) { return !!EX[k]; }, keys: function () { return Object.keys(EX); },
    _: { dir: dir, add: add, sub: sub, unit: unit, mixp: mixp, dist: dist, smooth: smooth, reach: reach, G: G, RAD: RAD, T1: T1, T2: T2, UA: UA, FA: FA, TH: TH, SN: SN, SW: SW, HW: HW, NECK: NECK, PALM: PALM, DEPTH: DEPTH }
  };
})();
if (typeof module !== 'undefined') module.exports = ILLO;
