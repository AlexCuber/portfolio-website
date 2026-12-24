/* Exercise figures, 2 of 3: the body. Joints in, outlines out: one closed outline per limb, rounded outside a bend and folded inside it
   at any angle, and the muscles as parts of the outline they lie on, so nothing slides over the skin when the figure moves.
   Every rule here has to be smooth in time: a point may glide, never appear, vanish or change sides from one moment to the next. */
(function () {
  'use strict';
  var U = ILLO._, RAD = U.RAD, G = U.G, T1 = U.T1, smooth = U.smooth, mixp = U.mixp, dist = U.dist, FLOOR = 109.2, EDGE = 0.8, TINY = false;
  function add(p, d, k) { return k == null ? [p[0] + d[0], p[1] + d[1]] : [p[0] + d[0] * k, p[1] + d[1] * k]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1]; }
  function unit(v) { var l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }
  function rot(v, deg) { var c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }
  function n(v) { return Math.round(v * 100) / 100; }
  function clamp(a, b, x) { return Math.min(b, Math.max(a, x)); }

  /* Numbers as text. A moving figure writes thousands of them a second, the same ones again and again: each is written once and kept */
  var OFF = 6000, HUN = new Array(24001), TEN = new Array(2 * OFF + 1), ROOT = new Float64Array(96), BUF = [];
  for (var z = 0; z < HUN.length; z++) HUN[z] = '';
  for (z = 0; z < TEN.length; z++) TEN[z] = '';
  function num(v) { v = Math.round(v * 100); var i = v + OFF; return i >= 0 && i < 24001 ? HUN[i] || (HUN[i] = '' + v / 100) : '' + v / 100; }
  function tenth(v) { v = Math.round(v); var i = v + OFF; return i >= 0 && i < 2 * OFF ? TEN[i] || (TEN[i] = tenthText(v)) : tenthText(v); }
  function tenthText(v) { return v < 0 ? (v > -10 ? '-.' + -v : '' + v / 10) : v < 10 ? ' .' + v : ' ' + v / 10; }
  /* a closed curve through the points (centripetal Catmull-Rom, written as cubics) */
  function spline(P) {
    var m = P.length, i, c = 0, s = 'M' + num(P[0][0]) + ' ' + num(P[0][1]) + 'C', x0, y0, p0, p1, p2 = P[0], p3 = P[1 % m], dx, dy, d1, d2, d3, a, b, u, v, q;
    if (TINY) { x0 = Math.round(P[0][0] * 10); y0 = Math.round(P[0][1] * 10); s = 'M' + x0 / 10 + ' ' + y0 / 10 + 'c'; }
    if (m > ROOT.length) ROOT = new Float64Array(2 * m);
    for (i = 0; i < m; i++) { p0 = P[i]; p1 = P[i + 1 < m ? i + 1 : 0]; dx = p1[0] - p0[0]; dy = p1[1] - p0[1]; ROOT[i] = Math.sqrt(Math.sqrt(dx * dx + dy * dy)) + 0.02; }
    p1 = P[m - 1]; d2 = ROOT[m - 1]; d3 = ROOT[0];
    for (i = 0; i < m; i++) {
      p0 = p1; p1 = p2; p2 = p3; p3 = P[(i + 2) % m]; d1 = d2; d2 = d3; d3 = ROOT[i + 1 < m ? i + 1 : 0]; u = d1 * d1; q = d2 * d2; v = d3 * d3;
      a = 2 * u + 3 * d1 * d2 + q; b = 2 * v + 3 * d3 * d2 + q; dx = 3 * d1 * (d1 + d2); dy = 3 * d3 * (d3 + d2);
      var ax = (p2[0] * u - p0[0] * q + p1[0] * a) / dx, ay = (p2[1] * u - p0[1] * q + p1[1] * a) / dx, bx = (p1[0] * v - p3[0] * q + p2[0] * b) / dy, by = (p1[1] * v - p3[1] * q + p2[1] * b) / dy;
      if (!TINY) { BUF[c++] = num(ax); BUF[c++] = num(ay); BUF[c++] = num(bx); BUF[c++] = num(by); BUF[c++] = num(p2[0]); BUF[c++] = num(p2[1]); continue; }
      /* a small picture: steps of a tenth, counted from the last point, so a long list of them stays light */
      var x = Math.round(p2[0] * 10), y = Math.round(p2[1] * 10); BUF[c++] = tenth(ax * 10 - x0); BUF[c++] = tenth(ay * 10 - y0); BUF[c++] = tenth(bx * 10 - x0); BUF[c++] = tenth(by * 10 - y0); BUF[c++] = tenth(x - x0); BUF[c++] = tenth(y - y0); x0 = x; y0 = y;
    }
    BUF.length = c; return s + BUF.join(TINY ? '' : ' ') + 'Z';
  }
  /* outlines that share a path all run the same way round, or they would cut holes in each other */
  function way(P) { var A = 0, i, u = P[P.length - 1], v; for (i = 0; i < P.length; i++) { v = P[i]; A += u[0] * v[1] - v[0] * u[1]; u = v; } return A < 0 ? P.slice().reverse() : P; }
  /* An outline is written once, however often a picture uses it. In motion the pictures of one figure follow each other (MEMO): there the outlines come in the
     same order every time, and one that has not moved since the last picture, like the legs on a bench, keeps its text */
  var MEMO = null, at0 = 0;
  function curve(P) {
    if (P._d) return P._d; if (!MEMO) return (P._d = spline(way(P)));
    var q = MEMO[at0], i = P.length, e = TINY ? 0.02 : 0.004, same = q && q.length === i;
    while (same && i--) same = Math.abs(P[i][0] - q[i][0]) < e && Math.abs(P[i][1] - q[i][1]) < e;
    if (same) P._d = q._d; else { P._d = spline(way(P)); MEMO[at0] = P; } at0++; return P._d;
  }
  function path(cls, L, x) { return '<path class="il-' + cls + '" d="' + (L.length ? L.map(curve).join('') : 'M0 0') + '"' + (x || '') + '/>'; }

  /* a width table [[u, w], …] read at any u, without overshoot */
  function rd(T, u) {
    var i, m = T.length; if (u <= T[0][0]) return T[0][1]; if (u >= T[m - 1][0]) return T[m - 1][1];
    for (i = 1; i < m; i++) if (u <= T[i][0]) break;
    var a = T[i - 1], b = T[i], h = b[0] - a[0], x = (u - a[0]) / h, x2 = x * x, x3 = x2 * x;
    function sl(j) { if (j <= 0) return (T[1][1] - T[0][1]) / (T[1][0] - T[0][0]); if (j >= m - 1) return (T[m - 1][1] - T[m - 2][1]) / (T[m - 1][0] - T[m - 2][0]); var l = (T[j][1] - T[j - 1][1]) / (T[j][0] - T[j - 1][0]), r = (T[j + 1][1] - T[j][1]) / (T[j + 1][0] - T[j][0]); return l * r <= 0 ? 0 : 2 * l * r / (l + r); }
    return (2 * x3 - 3 * x2 + 1) * a[1] + (x3 - 2 * x2 + x) * sl(i - 1) * h + (-2 * x3 + 3 * x2) * b[1] + (x3 - x2) * sl(i) * h;
  }

  /* ---- the build: broad shoulders and chest, narrow hips, a straight back. u runs along a limb from joint to joint, w is the half width there.
     f = front (from the front: the outer side), b = back (the inner side). Names with F are the limbs seen from the front. ---- */
  var W = {
    thigh: { f: [[-0.02, 4.5], [0.12, 5.45], [0.28, 5.85], [0.46, 5.55], [0.64, 4.85], [0.8, 4.2], [0.92, 3.85]], b: [[-0.02, 4.9], [0.12, 5.1], [0.28, 5], [0.46, 4.65], [0.64, 4.05], [0.8, 3.5], [0.92, 3.2]] },
    shank: { f: [[0.08, 3.5], [0.2, 3.15], [0.36, 2.85], [0.55, 2.5], [0.74, 2.15], [0.88, 1.98]], b: [[0.07, 3.45], [0.17, 4.25], [0.28, 4.7], [0.4, 4.45], [0.54, 3.55], [0.7, 2.5], [0.84, 2]] },
    uarm: { f: [[-0.12, 2.7], [-0.03, 3.8], [0.1, 4.15], [0.24, 3.85], [0.38, 3.55], [0.56, 3.65], [0.72, 3.2], [0.88, 2.65]], b: [[-0.12, 2.9], [-0.03, 3.95], [0.1, 4.3], [0.24, 4.15], [0.4, 3.85], [0.58, 3.5], [0.74, 2.95], [0.88, 2.55]] },
    farm: { f: [[0.12, 2.95], [0.26, 3.05], [0.42, 2.7], [0.58, 2.2], [0.72, 1.85]], b: [[0.12, 2.8], [0.26, 2.8], [0.42, 2.45], [0.58, 2.05], [0.72, 1.8]] },
    thighF: { f: [[-0.1, 3.95], [0, 4.1], [0.1, 4.35], [0.24, 4.7], [0.44, 4.8], [0.64, 4.4], [0.8, 3.75], [0.92, 3.4]], b: [[-0.02, 4.1], [0.1, 4.35], [0.24, 4.45], [0.44, 4.2], [0.64, 3.85], [0.8, 3.6], [0.92, 3.3]] },
    shankF: { f: [[0.08, 3.35], [0.22, 3.9], [0.36, 3.8], [0.52, 3.05], [0.7, 2.3], [0.86, 1.95]], b: [[0.08, 3.4], [0.2, 3.9], [0.32, 3.9], [0.46, 3.2], [0.66, 2.25], [0.84, 1.9]] },
    uarmF: { f: [[-0.16, 3.1], [-0.06, 4.4], [0.08, 4.95], [0.22, 4.75], [0.38, 4], [0.56, 3.6], [0.74, 3.05], [0.9, 2.65]], b: [[-0.16, 2.5], [-0.06, 3.3], [0.08, 3.6], [0.22, 3.55], [0.38, 3.5], [0.56, 3.45], [0.74, 2.95], [0.9, 2.55]] },
    farmF: { f: [[0.12, 2.95], [0.26, 3.1], [0.42, 2.75], [0.58, 2.2], [0.72, 1.85]], b: [[0.12, 2.75], [0.26, 2.75], [0.42, 2.45], [0.58, 2.05], [0.72, 1.8]] }
  };
  /* the torso from the side (s along the back from the hip joint: width to the front and to the back) and its half width from the front */
  var TF = [[-6, 3], [-2, 4.7], [3, 5], [8, 5.1], [13, 5.25], [17.5, 6.15], [21.5, 7.65], [25, 8.2], [28, 7.2], [30.6, 4.8]], TB = [[0, 6.05], [3, 5.75], [6.5, 5.3], [10, 5.15], [14, 5.3], [18.5, 5.6], [23, 5.8], [26.8, 5.5], [30, 4.5]];
  var TW = [[-2, 8.1], [2, 7.95], [6, 7.75], [10, 7.6], [13.5, 7.75], [17, 8.5], [20.5, 9.9], [24, 11.2], [27, 11.55]];

  /* head and hair: x to the front, y up, chin to crown about 2 high; foot: x to the toes from the ankle, y to the sole */
  var HEAD_S = [[-0.04, 1], [0.38, 0.92], [0.68, 0.67], [0.81, 0.34], [0.84, 0.08], [0.93, -0.15], [0.84, -0.33], [0.82, -0.58], [0.74, -0.81], [0.53, -0.94], [0.2, -0.84], [-0.1, -0.62], [-0.5, -0.52], [-0.8, -0.14], [-0.88, 0.3], [-0.72, 0.72], [-0.42, 0.94]];
  var HAIR_S = [[-0.02, 1.08], [0.46, 0.99], [0.8, 0.66], [0.62, 0.52], [0.3, 0.5], [0.08, 0.34], [0.02, 0.02], [-0.1, -0.1], [-0.3, -0.12], [-0.5, -0.42], [-0.72, -0.34], [-0.9, -0.04], [-0.98, 0.34], [-0.8, 0.78], [-0.44, 1.02]];
  var JAW_S = [[-0.36, -0.3], [-0.12, -0.42], [0.14, -0.62], [0.42, -0.78], [0.72, -0.84], [0.53, -0.94], [0.2, -0.84], [-0.1, -0.62], [-0.42, -0.53]];
  var HEAD_F = [[0, 1], [0.4, 0.9], [0.66, 0.6], [0.74, 0.2], [0.7, -0.2], [0.58, -0.58], [0.34, -0.88], [0, -0.98], [-0.34, -0.88], [-0.58, -0.58], [-0.7, -0.2], [-0.74, 0.2], [-0.66, 0.6], [-0.4, 0.9]];
  var HAIR_F = [[0, 1.08], [0.44, 0.98], [0.74, 0.66], [0.8, 0.22], [0.72, 0.1], [0.62, 0.42], [0.36, 0.6], [0, 0.56], [-0.36, 0.6], [-0.62, 0.42], [-0.72, 0.1], [-0.8, 0.22], [-0.74, 0.66], [-0.44, 0.98]];
  var HAIR_B = [[0, 1.08], [0.44, 0.98], [0.74, 0.66], [0.82, 0.2], [0.76, -0.2], [0.56, -0.52], [0.28, -0.62], [0, -0.64], [-0.28, -0.62], [-0.56, -0.52], [-0.76, -0.2], [-0.82, 0.2], [-0.74, 0.66], [-0.44, 0.98]];
  var EAR_F = [[0.62, 0.2], [0.8, 0.22], [0.9, 0.08], [0.86, -0.12], [0.74, -0.26], [0.62, -0.22]], EAR_S = [[-0.26, 0.13], [-0.12, 0.16], [0.01, 0.07], [0.02, -0.08], [-0.06, -0.24], [-0.18, -0.28], [-0.27, -0.12]];
  var FOOT = [[2.5, -1.7], [4.2, -0.7], [6.6, 0.15], [9, 1], [10.3, 1.9], [10.2, 2.9], [9, 3.3], [6.4, 3.3], [2.5, 3.3], [-2.4, 3.3], [-3.4, 2.6], [-3.4, 1], [-2.5, -1]];
  /* an open hand resting on something: x to the fingertips from the wrist, y to the palm */
  var PALM = [[-1.7, -1.2], [-1.9, 0.6], [-1.5, 2.2], [0.6, 2.7], [4, 2.7], [7.4, 2.7], [8.6, 2.2], [8.3, 1.4], [6, 0.7], [3.4, -0.2], [1.7, -1.5]];
  function place(T, o, x, y, k) { k = k || 1; return T.map(function (p) { return [o[0] + (x[0] * p[0] + y[0] * p[1]) * k, o[1] + (x[1] * p[0] + y[1] * p[1]) * k]; }); }

  /* one bone as a frame: P(u, w) is the point at u along it, w to the side */
  function bone(A, B, side) {
    var v = sub(B, A), L = Math.hypot(v[0], v[1]) || 0.01, d = [v[0] / L, v[1] / L], nn = side > 0 ? [-d[1], d[0]] : [d[1], -d[0]];
    return { A: A, B: B, d: d, n: nn, L: L, P: function (u, w) { return [A[0] + d[0] * u * L + nn[0] * w, A[1] + d[1] * u * L + nn[1] * w]; } };
  }
  /* a limb that points at us loses its bulges and becomes an even, round shape; k is its share of the full length */
  function even(T, k) {
    var q = 1 - smooth(0.4, 0.88, k); if (q <= 0) return T; function f(t) { var m = 0; t.forEach(function (p) { m += p[1]; }); m = m / t.length * 1.06; return t.map(function (p) { return [p[0], p[1] + (m - p[1]) * q]; }); }
    return { f: f(T.f), b: f(T.b), q: q };
  }
  /* One part of a limb as a closed outline of its own, round at both ends, from the front: there an arm can point at us and its forearm can pass over
     the upper arm, and two shapes that overlap have no fold that could change sides. r0 and r1 are the round ends (r0 0: a cap), tail the hand. */
  function part(F, T, r0, r1, tail, more) {
    var L = F.L, q = T.q || 0, x = more ? EDGE : 0, A = [], B = [], O = [];
    function at(s, w) { return add(add(F.A, F.d, s), F.n, w); }
    function side(tab, sg, out) {
      tab.forEach(function (p, i) { var s = p[0] * L, w = p[1] + x * (r0 ? 1 : smooth(0.06, 0.5, p[0])), g = !r0 && i < 3; if (g && q) { s += ([-0.8, -0.44, 0.02][i] * p[1] - s) * q; w *= 1 - [0.36, 0.09, 0][i] * q; } out.push(at(s, sg * w)); });
    }
    side(T.f, 1, A); side(T.b, -1, B); B.reverse();
    O = r0 ? [at(-0.1 * r0, -r0 - x), at(-0.74 * (r0 + x), -0.68 * (r0 + x)), at(-r0 - x, 0), at(-0.74 * (r0 + x), 0.68 * (r0 + x)), at(-0.1 * r0, r0 + x)] : [at(T.f[0][0] * L * (1 - q) - q * T.f[0][1] - 0.9 * (1 - q), (T.f[0][1] - T.b[0][1]) * 0.5)];
    return O.concat(A, tail || [at(L + 0.1 * r1, r1 + x), at(L + 0.74 * (r1 + x), 0.68 * (r1 + x)), at(L + r1 + x, 0), at(L + 0.74 * (r1 + x), -0.68 * (r1 + x)), at(L + 0.1 * r1, -r1 - x)], B);
  }
  /* The outline of a limb with a joint in it. Both sides always have the same number of points; on the inside of the bend they slide back
     from the fold as it closes, on the outside three points swing round the joint. ua and uz say how far the skin of each part reaches.
     cut is a bend this joint never comes near, so the count of degrees has no seam where the limb is. */
  function limb(F1, F2, Ta, Tz, wf, wb, tail, cap, cut, ex) {
    ex = ex || function () { return 0; };
    var c = F1.B, d1 = F1.d, d2 = F2.d, th = Math.atan2(dot(d2, F1.n), dot(d2, d1)) / RAD, e1 = ex(1), out = { ua: [1, 1], uz: [0, 0] };
    if (th < cut) th += 360; else if (th > cut + 360) th -= 360;
    function side(sg, A, Z, w0) {
      var b = th * sg, h = b / 2 * RAD, n1 = [F1.n[0] * sg, F1.n[1] * sg], n2 = [F2.n[0] * sg, F2.n[1] * sg], m = [n1[0] * Math.cos(h) - d1[0] * Math.sin(h), n1[1] * Math.cos(h) - d1[1] * Math.sin(h)], w = w0 + e1;
      var inn = Math.max(0, b), k = smooth(8, 62, -b), lim = 0.6 * Math.min(F1.L, F2.L), x = w * Math.tan(Math.min(inn, 164) / 2 * RAD), q = lim > 0.1 ? lim * (1 - Math.exp(-x / lim)) : 0, gap = 2.4 * smooth(0, 45, inn);
      var ul = A[A.length - 1][0], u0 = A[0][0], ua = Math.max(u0 + 0.2, Math.min(ul, 1 - (q + gap) / F1.L)), zf = Z[0][0], zl = Z[Z.length - 1][0], uz = Math.min(zl - 0.2, Math.max(zf, (q + gap) / F2.L));
      var P = A.map(function (p) { var u = u0 + (p[0] - u0) * (ua - u0) / (ul - u0); return F1.P(u, sg * (rd(A, u) + ex(u))); }), R = Z.map(function (p) { var u = zl - (zl - p[0]) * (zl - uz) / (zl - zf); return F2.P(u, sg * (rd(Z, u) + e1)); });
      var r = inn > 0 ? w + 5.5 * (1 - Math.exp(-(w / Math.cos(Math.min(inn, 164) / 2 * RAD) - w) / 5.5)) : w * (1 + 0.03 * k), J = add(c, m, r);
      var o1 = add(c, unit(add(n1, m, 0.7)), w), o2 = add(c, unit(add(n2, m, 0.7)), w), i = sg > 0 ? 0 : 1; out.ua[i] = ua; out.uz[i] = uz;
      return P.concat([mixp(mixp(P[P.length - 1], J, 0.5), o1, k), J, mixp(mixp(R[0], J, 0.5), o2, k)], R);
    }
    var f = side(1, Ta.f, Tz.f, wf), b = side(-1, Ta.b, Tz.b, wb).reverse();
    out.line = f.concat(tail || [], b); if (cap) out.line.push(F1.P(Ta.f[0][0] - cap / F1.L, (Ta.f[0][1] - Ta.b[0][1]) * 0.5));
    return out;
  }
  /* the frame for the muscles: where the outline has become even, they become narrower or wider with it */
  function onSkin(F, T0, T1) { if (T0 === T1) return F.P; return function (u, w) { var a = w > 0 ? T0.f : T0.b, b = w > 0 ? T1.f : T1.b; return F.P(u, w * Math.min(1.1, rd(b, u) / rd(a, u))); }; }
  /* a muscle on one side of a bone: its outer edge is the outline, th is how thick its belly is */
  function belly(F, tab, sg, u0, u1, th, sk, pw) {
    var N = 6, A = [], B = [], i, x, u, w; if (u1 < u0 + 0.12) u1 = u0 + 0.12; th *= 0.25 + 0.75 * smooth(2, 8, (u1 - u0) * F.L);
    for (i = 0; i <= N; i++) { x = i / N; u = u0 + (u1 - u0) * x; A.push(F.P(u, sg * rd(tab, u))); }
    for (i = N - 1; i >= 1; i--) { x = i / N; u = u0 + (u1 - u0) * x; w = rd(tab, u); B.push(F.P(u, sg * (w - Math.min(th, w * 1.7) * Math.pow(Math.sin(Math.PI * Math.pow(x, sk || 1)), pw || 0.6)))); }
    return A.concat(B);
  }
  /* the plate of a whole limb part, a little inside its outline */
  function plate(F, T, u0, u1, ins) {
    var i, N = 5, A = [], B = [], u, r; for (i = 0; i <= N; i++) { u = u0 + (u1 - u0) * i / N; r = i === 0 ? 0.55 : i === N ? 0.5 : 1; A.push(F.P(u, (rd(T.f, u) - ins) * r)); B.push(F.P(u, -(rd(T.b, u) - ins) * r)); }
    return A.concat(B.reverse());
  }

  /* which way each arm bends, taken once for a movement, so nothing changes sides while the arm is straight */
  function bends(ex) {
    if (ex._el) return ex._el; if (ex.el) return (ex._el = ex.el); var A = [];
    for (var i = 0; i <= 16; i++) { var J = ILLO.solve(ex, ILLO.poseAt(ex, i / 16)); J.el.forEach(function (e, k) { var a = unit(sub(e, J.so[k])), b = unit(sub(J.hand[k], e)), c = a[0] * b[1] - a[1] * b[0]; if (A[k] == null || Math.abs(c) > Math.abs(A[k])) A[k] = c; }); }
    return (ex._el = A.map(function (c) { return Math.abs(c) < 0.09 ? -(ex.face || 1) : c > 0 ? 1 : -1; }));
  }
  function arm(J, i, side, T1a, T2a, peak) {
    var S = J.so[i], E = J.el[i], H = J.hand[i], u = bone(S, E, side), f = bone(E, H, side), k = J.ka[i], wr = J.wr[i], Ta = even(T1a, k[0]), Tz = even(T2a, k[1]);
    /* the biceps rises as the elbow bends */
    if (peak) { var up = peak * smooth(30, 115, Math.acos(clamp(-1, 1, dot(u.d, f.d))) / RAD); Ta = { f: Ta.f.map(function (q) { var x = (q[0] - 0.54) / 0.2; return [q[0], q[1] + up * Math.exp(-x * x)]; }), b: Ta.b }; }
    var a = { i: i, u: u, f: f, S: S, E: E, H: H, Ta: Ta, Tz: Tz, k: k, P: onSkin(u, T1a, Ta), Q: onSkin(f, T2a, Tz) };
    if (wr.flat) {                                                        /* an open hand on the floor or the wall: its own direction, whatever the forearm does */
      var x = U.dir(wr.a), end = [add(add(H, f.d, 1.6), f.n, 1.5), add(add(H, f.d, 1.6), f.n, -1.5)], y = [-x[1] * J.face, x[0] * J.face]; if (J.front) y = [0, 1]; else if (Math.abs(x[0]) > 0.7 && y[1] < 0) y = [-y[0], -y[1]];
      a.hand = place(PALM, H, x, y); a.fist = a.hand;
      if (J.front) { a.L = [part(u, Ta, 0, 2.7), part(f, Tz, 2.7, 0, end), a.hand]; a.G = [part(u, Ta, 0, 2.7, null, 1), part(f, Tz, 2.7, 0, end, 1)]; return a; }
      a.line = limb(u, f, Ta, Tz, 2.7, 2.55, end, 0.9, -100);
    } else {
      /* a closed hand, a little longer than wide; it can bend at the wrist */
      var w0 = add(H, f.d, -2.9), d = rot(f.d, wr.a || 0), nn = rot(f.n, wr.a || 0), C = add(w0, d, 2.9), Q = function (x, w) { return add(add(C, d, x), nn, w); };
      a.d = d; a.n = nn; a.C = C; a.hand = [Q(-2.6, 1.9), Q(-1.3, 2.45), Q(0.5, 2.6), Q(2.1, 2.2), Q(2.8, 1), Q(2.8, -0.7), Q(2.2, -1.95), Q(0.6, -2.35), Q(-1.2, -2.15), Q(-2.6, -1.8)];
      a.fist = a.hand.concat([Q(-3.9, -1.6), Q(-3.9, 1.6)]);
      var big = a.hand.map(function (q) { var v = sub(q, C), l = Math.hypot(v[0], v[1]); return add(C, v, 1 + EDGE / l); });
      if (J.front) { a.L = [part(u, Ta, 0, 2.7), part(f, Tz, 2.7, 0, a.hand)]; a.G = [part(u, Ta, 0, 2.7, null, 1), part(f, Tz, 2.7, 0, big, 1)]; return a; }
      a.line = limb(u, f, Ta, Tz, 2.7, 2.55, a.hand, 0.9, -100);
      a.halo = limb(u, f, Ta, Tz, 2.7, 2.55, big, 0.9, -100, function (x) { return EDGE * smooth(0.06, 0.5, x); }).line;
    }
    if (!a.halo) a.halo = limb(u, f, Ta, Tz, 2.7, 2.55, null, 0.9, -100, function (x) { return EDGE * smooth(0.06, 0.5, x); }).line;
    a.ua = a.line.ua; a.uz = a.line.uz; a.line = a.line.line; return a;
  }
  /* the outlines of an arm, and the slightly larger ones its shadow is made of */
  function skin(a) { return a.L || [a.line].concat(a.C ? [] : [a.hand]); }
  function halo(a) { return a.G || [a.halo]; }
  function flat(L) { return [].concat.apply([], L); }
  function leg(J, i, side, T1a, T2a, flatTo) {
    var H = J.ho[i], K = J.knee[i], A = J.ankle[i], t = bone(H, K, side), s = bone(K, A, side), k = J.kl[i], Ta = even(T1a, k[0]), Tz = even(T2a, k[1]), l = { i: i, t: t, s: s, H: H, K: K, A: A, Ta: Ta, Tz: Tz, k: k, P: onSkin(t, T1a, Ta), Q: onSkin(s, T2a, Tz) };
    if (!J.front) {
      var x = U.dir(J.fd[i]), y = [-x[1] * J.face, x[0] * J.face], al = J.face > 0 ? J.fd[i] : 180 - J.fd[i], ball = add(add(A, x, 6.9), y, 3); al = ((al + 180) % 360 + 360) % 360 - 180;
      /* with the heel up the toes stay flat on what they push against */
      var bend = flatTo != null ? clamp(-20, 72, al - flatTo) : clamp(0, 72, al) * smooth(104.4, 107.6, ball[1]), c = FOOT.map(function (p) { var q = smooth(5.6, 8.4, p[0]); if (!q || !bend) return p; var v = rot([p[0] - 6.9, p[1] - 3], -bend * q); return [6.9 + v[0], 3 + v[1]]; });
      l.tail = place(c, A, x, y); l.fx = x;
    } else {
      var dn = J.down ? J.down[i % J.down.length] : [0, 1], ox = side > 0 ? [-dn[1], dn[0]] : [dn[1], -dn[0]], q = function (a, b) { return add(add(A, ox, a), dn, b); };
      l.tail = [q(2.1, -2), q(2.9, 0), q(4.2, 1.6), q(4.3, 2.9), q(2.6, 3.35), q(-1.6, 3.35), q(-2.6, 2.7), q(-2.5, 0.8)];
    }
    var r = limb(t, s, Ta, Tz, J.front ? 3.3 : 3.65, J.front ? 3.3 : 3.2, l.tail, 3.2, J.front ? -180 : -240); l.line = r.line; l.ua = r.ua; l.uz = r.uz; return l;
  }

  /* a leg that lies across the body, the hips rolled after it: we look at its outer side, so it is a leg from the side, with the hip it hangs on */
  function across(J, i) {
    var K = Object.create(J), d = J.d1, f = i === 0 ? [-d[1], d[0]] : [d[1], -d[0]], l, dn = [-d[0], -d[1]], phi; K.front = false; K.face = i === 0 ? 1 : -1; l = leg(K, i, -K.face, W.thigh, W.shank);
    phi = Math.atan2(dn[0] * l.t.d[1] - dn[1] * l.t.d[0], dot(dn, l.t.d)) / RAD;
    function S(s, w) { return add(add(l.H, d, s), f, w); }
    function q(k, w, e) { return add(add(l.H, rot([-f[0], -f[1]], phi * k), w * 0.8176), rot(dn, phi * k), e); }
    l.across = 1; l.hip = [S(4.6, -4.35), S(2.4, -5.15), S(0, -5.8), q(0.33, 7.1, 3.1), q(0.66, 6.1, 6), q(1, 4.8, 9), q(1.05, 1, 9.5), S(-2, 3), S(3, 3)];
    l.seat = [S(5.6, -4), S(3, -5), S(0, -5.8), q(0.33, 7.1, 3.1), q(0.66, 6.1, 5.6), q(0.85, 4.2, 6.9), q(0.7, 1.9, 5), q(0.4, 0.6, 1.6), S(2.4, -1.2), S(4.6, -2.7)]; return l;
  }

  /* ---- the figure from the side ---- */
  function sideFig(J, ex) {
    var F = { v: 'side', J: J, arms: [], legs: [], face: J.face }, face = J.face, sp = J.spine, hd = J.hd, hf = rot(hd, 90 * face), el = bends(ex), R = 6.6;
    function S(s, w) { var c = sp.at(s), a = U.dir(sp.ang(s)); return [c[0] - a[1] * face * w, c[1] + a[0] * face * w]; }
    F.S = S; var N1 = add(add(J.head, hd, -3.2), hf, 0.2);
    F.neck = [S(29.8, 5.2), S(32, 3.1), S(34, 2.5), add(add(N1, hd, 0.4), hf, 2.4), add(add(N1, hd, 3), hf, 1.6), add(add(N1, hd, 3), hf, -3.4), add(N1, hf, -3.3), S(33.6, -3.1), S(31.4, -3.49), S(28.8, -4.8), S(26, -3), S(26, 3)];
    /* the seat turns with the thigh, so a bent hip stays round */
    var nb = [-J.f1[0], -J.f1[1]], dn = [-J.d1[0], -J.d1[1]], th = J.knee.length ? unit(sub(J.knee[0], J.ho[0])) : dn, phi = Math.atan2(dn[0] * th[1] - dn[1] * th[0], dot(dn, th)) / RAD;
    F.seat = function (k, w, d) { return add(add(J.hip, rot(nb, phi * k), w * 0.8176), rot(dn, phi * k), d); };
    F.torso = TF.map(function (p) { return S(p[0], p[1]); }).concat([S(32, 0)], TB.slice().reverse().map(function (p) { return S(p[0], -p[1]); }), [F.seat(0.33, 7.1, 3.1), F.seat(0.66, 6, 6), F.seat(1, 4.4, 9)]);
    F.hip = [S(4, -5.2), S(1.5, -5.75), S(0, -5.95), F.seat(0.33, 7.1, 3.1), F.seat(0.66, 6.1, 6), F.seat(1, 4.8, 9), F.seat(1.05, 1, 9.5), S(-2, 3), S(3, 3)];
    var hc = add(J.head, hf, 0.9); F.head = place(HEAD_S, hc, hf, hd, R); F.hair = place(HAIR_S, hc, hf, hd, R); F.jaw = place(JAW_S, hc, hf, hd, R); F.ear = place(EAR_S, hc, hf, hd, R); F.hd = hd; F.hf = hf;
    J.el.forEach(function (e, i) { F.arms.push(arm(J, i, el[i], W.uarm, W.farm, 0.95)); });
    J.knee.forEach(function (k, i) { F.legs.push(leg(J, i, -face, W.thigh, W.shank, ex.toe)); });
    return F;
  }
  /* ---- the figure from the front or from behind ---- */
  function frontFig(J, ex) {
    var F = { v: J.v, J: J, arms: [], legs: [], face: 1 }, isBack = J.v === 'back', sp = J.spine, hd = J.hd, hx = [-hd[1], hd[0]], R = 6.35, NK = 1.16;
    function tw(s) { return (J.tp + (J.tw - J.tp) * smooth(4, 27, s)) * RAD; }
    function at(s, w) { var c = sp.at(s), a = U.dir(sp.ang(s)); return [c[0] - a[1] * w, c[1] + a[0] * w]; }
    /* a turned trunk: what lies on its front moves across, the outline gets narrower */
    function edge(s, w) { if (!J.tw && !J.tp) return at(s, w); var q = tw(s), c = Math.cos(q), d = 0.66 * Math.sin(q); return at(s, w * Math.sqrt(c * c + d * d)); }
    function S(s, w) { if (!J.tw && !J.tp) return at(s, w); var q = tw(s), a = rd(TW, s), y = clamp(-1, 1, w / a), m = a * 0.985 * Math.sqrt(Math.pow(Math.cos(q), 2) + Math.pow(0.66 * Math.sin(q), 2)); return at(s, clamp(-m, m, w * Math.cos(q) + (isBack ? -1 : 1) * 0.66 * a * Math.sqrt(1 - y * y) * Math.sin(q))); }
    F.S = S; var sl = F.sl = J.so[0] || at(30.5, -U.SW), sr = F.sr = J.so[1] || at(30.5, U.SW), lift = Math.max(0, at(29.5, -U.SW)[1] - sl[1]), liftR = Math.max(0, at(29.5, U.SW)[1] - sr[1]);
    /* the neck leans with the head; the shoulders do not */
    function nape(s, w) { var a = at(s, w), k = smooth(31.5, 36.6, s); return hd[0] === J.d2[0] ? a : mixp(a, add(add(J.sh, hd, (s - 30.5) * J.fs), hx, w), k); }
    F.nape = nape;
    function slope(k, o, h) { var N = nape(34.8 + h * 0.3, k * 4.3), A = add(o, [-0.6 * k, -3.1]), M = mixp(N, A, 0.4); return { N: N, A: A, M: [M[0], M[1] + 1.05 * (1 - Math.min(1.3, h / 4.4))] }; }
    F.lineL = slope(-1, sl, lift); F.lineR = slope(1, sr, liftR);
    var top = [add(sl, [-1.2, 0.2]), F.lineL.A, F.lineL.M, F.lineL.N, nape(36.6, -3.15 * NK), nape(38.4, -3.1 * NK), nape(38.4, 3.1 * NK), nape(36.6, 3.15 * NK), F.lineR.N, F.lineR.M, F.lineR.A, add(sr, [1.2, 0.2])];
    F.torso = TW.map(function (p) { return edge(p[0], -p[1]); }).concat(top, TW.slice().reverse().map(function (p) { return edge(p[0], p[1]); }), [at(-6.4, 2.6), at(-7.3, 0), at(-6.4, -2.6)]);
    F.neck = [nape(35.8, -3.7), nape(39, -3.6), nape(39, 3.6), nape(35.8, 3.7), at(32.8, 5.3), at(30, 0), at(32.8, -5.3)];
    var hc = add(J.head, hd, 0.1); F.head = place(HEAD_F, hc, hx, hd, R); F.hair = place(isBack ? HAIR_B : HAIR_F, hc, hx, hd, R); F.ears = [-1, 1].map(function (k) { return place(EAR_F.map(function (p) { return [p[0] * k, p[1]]; }), hc, hx, hd, R); }); F.hd = hd;
    J.el.forEach(function (e, i) { F.arms.push(arm(J, i, i === 0 ? 1 : -1, W.uarmF, W.farmF, 0)); });
    J.knee.forEach(function (k, i) { F.legs.push(ex.over === i ? across(J, i) : leg(J, i, i === 0 ? 1 : -1, W.thighF, W.shankF)); });
    F.rim = function (s, sg) { return edge(s, sg * 0.985 * rd(TW, s)); };
    return F;
  }

  /* ---- muscles: { n: name, i: which arm or leg (-1 the trunk), P: outline, o: how clearly it shows } ---- */
  function edgeOf(S, tab, sg, s0, s1, m) { var o = [], i, s; for (i = 0; i <= m; i++) { s = s0 + (s1 - s0) * i / m; o.push(S(s, sg * rd(tab, s))); } return o; }
  function shows(k) { return smooth(0.4, 0.74, k); }
  function legSide(l, put) {
    var o1 = shows(l.k[0]), o2 = shows(l.k[1]);
    put('quads', belly(l.t, l.Ta.f, 1, 0.1, 0.93, 5.9, 0.85), l.i, o1);
    put('hams', belly(l.t, l.Ta.b, -1, 0.2, Math.min(0.96, l.ua[1] + 0.05), 4.5, 0.85), l.i, o1);
    put('calves', belly(l.s, l.Tz.b, -1, Math.max(0.03, l.uz[1] - 0.05), 0.66, 4.7, 0.8), l.i, o2);
    put('shin', belly(l.s, l.Tz.f, 1, 0.1, 0.78, 2.2, 0.7), l.i, o2);
  }
  function sideMus(F) {
    var S = F.S, M = [], q = F.seat, a = F.arms[0], l = F.legs[0];
    function put(nm, P, i, o) { M.push({ n: nm, i: i == null ? -1 : i, P: P, o: o == null ? 1 : o }); }
    put('back', edgeOf(S, TB, -1, 28.4, 10.2, 7).concat([S(11.8, -2.95), S(16.2, -0.7), S(20.6, 1.1), S(24, 1.7), S(26.6, 0.6), S(28.1, -1.6)]));
    put('lowback', edgeOf(S, TB, -1, 13, 3.4, 4).concat([S(5.6, -3.1), S(9, -2.4), S(12, -3.3)]));
    put('chest', edgeOf(S, TF, 1, 18.6, 28.8, 5).concat([S(28.6, 3.16), S(26, 0.85), S(22.6, 0.96), S(19.9, 3.05)]));
    put('abs', edgeOf(S, TF, 1, 0, 17.4, 6).concat([S(17, 3.67), S(12, 2.41), S(6, 2.14), S(1.5, 2.8)]));
    put('obliques', [S(16, 2.62), S(12, 1.54), S(6, 1.4), S(2.6, 1.78), S(3.6, -1.18), S(7, -2.69), S(10.6, -2.32), S(14.4, -0.41)]);
    put('glutes', [S(6, -5.35), S(3, -5.75), S(0, -6.05), q(0.33, 7.1, 3.1), q(0.66, 6.1, 5.6), q(0.85, 4.2, 6.9), q(0.7, 1.9, 5), q(0.4, 0.6, 1.6), S(2.4, -1.49), S(4.8, -3.3)]);
    put('abductors', [S(7.6, -2.47), S(8.4, 0.56), S(6, 2.42), S(1.6, 1.96), S(-1.4, 0.38), S(1.4, -1.15), S(4.6, -2.24)]);
    if (l) legSide(l, put);
    if (a) {
      var P = a.u.P, T = a.Ta, o = shows(a.k[0]), oo = shows(a.k[1]), cf = function (u) { return rd(T.f, u); }, cb = function (u) { return -rd(T.b, u); };
      put('cap', [P(-0.165, 0), P(-0.12, cf(-0.12)), P(-0.03, cf(-0.03)), P(0.1, cf(0.1)), P(0.22, cf(0.22) - 0.1), P(0.35, cf(0.35) * 0.62), P(0.5, 0.15), P(0.37, cb(0.37) * 0.58), P(0.24, cb(0.24) + 0.15), P(0.1, cb(0.1)), P(-0.03, cb(-0.03)), P(-0.12, cb(-0.12))], 0, o);
      put('frontDelts', [P(-0.15, 0.9), P(-0.12, cf(-0.12)), P(-0.03, cf(-0.03)), P(0.1, cf(0.1)), P(0.22, cf(0.22) - 0.1), P(0.35, cf(0.35) * 0.62), P(0.49, 0.35), P(0.3, 0.75), P(0.1, 1.05), P(-0.05, 1.05)], 0, 1);
      put('sideDelts', [P(-0.165, 0), P(-0.14, 1.7), P(-0.02, 2.1), P(0.14, 1.95), P(0.32, 1.15), P(0.5, 0.15), P(0.32, -1.25), P(0.14, -2.1), P(-0.02, -2.2), P(-0.14, -1.8)], 0, 1);
      put('rearDelts', [P(-0.15, -1), P(-0.12, cb(-0.12)), P(-0.03, cb(-0.03)), P(0.1, cb(0.1)), P(0.24, cb(0.24) + 0.15), P(0.37, cb(0.37) * 0.58), P(0.49, -0.1), P(0.3, -0.9), P(0.1, -1.25), P(-0.05, -1.2)], 0, 1);
      put('biceps', belly(a.u, T.f, 1, 0.24, Math.min(0.96, a.ua[0] + 0.07), 3.9, 0.95), 0, o);
      put('triceps', belly(a.u, T.b, -1, 0.24, Math.min(0.95, a.ua[1] + 0.07), 3.7, 0.8), 0, o);
      put('forearms', belly(a.f, a.Tz.f, 1, 0.02, 0.76, 3, 0.75), 0, oo); put('forearms', belly(a.f, a.Tz.b, -1, 0.02, 0.76, 2.5, 0.75), 0, oo);
      put('forearm1', plate(a.f, a.Tz, 0.03, 0.8, 0.35), 0, 1);
    }
    put('traps', [S(35.6, -2.75), S(35.9, -1.3), S(34.6, 0.5), S(33.5, 1.5), S(32.7, -0.5), S(31.2, -2.2), S(28.4, -4.2), S(28.6, -4.85), S(31, -4), S(33.4, -3.1)]);
    return M;
  }
  function frontMus(F) {
    var S = F.S, M = [], isBack = F.v === 'back';
    function put(nm, P, i, o) { M.push({ n: nm, i: i == null ? -1 : i, P: P, o: o == null ? 1 : o }); }
    function both(nm, L, limb) { [-1, 1].forEach(function (k, i) { put(nm, L.map(function (p) { return S(p[0], p[1] * k); }), limb ? i : -1); }); }
    if (!isBack) {
      [F.lineL, F.lineR].forEach(function (l, i) { var k = i ? 1 : -1, o = i ? F.sr : F.sl; put('traps', [F.nape(35.9, 3.5 * k), l.N, l.M, add(l.A, [-k * 0.5, 0.15]), add(o, [-k * 2.4, -1.1]), S(30.9, 5.4 * k), S(31.8, 3 * k), F.nape(34, 2.7 * k)], i); });
      [-1, 1].forEach(function (k, i) {                                    /* the chest follows the arm: r = 0 hanging, 1 overhead */
        var a = F.arms[i], r = a ? (1 - a.u.d[1]) / 2 : 0;
        put('chest', [[29.2, 0.99], [29.8 + r * 0.6, 5.08], [29.4 + r * 1.2, 8.73], [26.6 + r * 1.6, 10.5], [23.2 + r * 0.8, 9.37], [20.9, 6.14], [20.6, 2.85], [21.8, 0.88], [25.5, 0.61]].map(function (p) { return S(p[0], p[1] * k); }), i);
      });
      [[19.6, 16.2, 3.8], [15.6, 12.2, 3.8], [11.6, 8.2, 3.55], [7.6, 1.4, 2.95]].forEach(function (r, j) {
        both('abs', j < 3 ? [[r[0], 0.45], [r[0] + 0.1, r[2] * 0.6], [r[0] - 0.5, r[2]], [(r[0] + r[1]) / 2, r[2] + 0.15], [r[1] + 0.4, r[2] - 0.1], [r[1], r[2] * 0.6], [r[1], 0.45], [(r[0] + r[1]) / 2, 0.4]] : [[r[0], 0.45], [r[0], 2.1], [r[0] - 0.4, r[2] + 0.4], [4.6, 2.7], [2.2, 1.5], [0.6, 0.4], [4, 0.38]]);
      });
      both('obliques', [[19, 5.44], [18.6, 8.03], [14.5, 7.32], [10, 7.18], [7, 7.21], [5, 5.65], [6.8, 4.03], [12, 4.56]]);
      if (F.ex.over == null) both('abductors', F.ex.seat ? [[9.6, 7.1], [6.4, 7.62], [2.4, 7.8], [-2.6, 7.9], [-3.4, 4.4], [1, 3.7], [5.2, 4.2], [8.2, 5.5]] : [[8.8, 6.2], [7.4, 7.3], [4, 7.65], [0.6, 7.8], [-2, 7.75], [-2.2, 6.3], [0.6, 4.7], [3.8, 3.7], [6.6, 3.8], [8.3, 4.8]], 1);
      else {                                                               /* the hips rolled over: the lower back shows behind the flank */
        var sg = F.ex.over === 0 ? -1 : 1, r = function (s, k) { return mixp(F.rim(s, sg), S(s, sg * 7.3), k); };
        put('lowback', [F.rim(6.4, sg), F.rim(9, sg), F.rim(11.6, sg), F.rim(14.2, sg), F.rim(16.6, sg), r(14.4, 0.62), r(11.6, 0.8), r(8.8, 0.78)], F.ex.over);
        put('glutes', F.legs[F.ex.over].seat, F.ex.over);
      }
    } else {
      put('traps', [[37, -1.44], [34.6, -3.65], [32.4, -7.29], [31, -9.51], [29.2, -6.85], [27.2, -3.54], [22, -1.32], [17, 0], [22, 1.32], [27.2, 3.54], [29.2, 6.85], [31, 9.51], [32.4, 7.29], [34.6, 3.65], [37, 1.44], [37.4, 0]].map(function (p) { return S(p[0], p[1]); }));
      both('back', [[27.8, 9.06], [26.4, 10.72], [23, 10.47], [19, 8.81], [14.6, 6.82], [10.4, 3.71], [9.2, 0.93], [13, 0.56], [16.6, 0.74], [21.6, 2.2], [26, 4.09], [28, 6.41]], 1);
      both('lowback', [[15.6, 0.63], [15, 2.49], [10, 3.12], [5.4, 2.47], [4.4, 0.67], [9, 0.46]]);
      both('glutes', [[4.6, 0.84], [5.2, 3.39], [3.4, 5.88], [-0.6, 7.12], [-4.4, 6.95], [-6.6, 4.53], [-6, 1.42], [-2.6, 0.37], [1.6, 0.4]], 1);
      both('abductors', [[8.6, 6.58], [5, 7.34], [1.8, 7.5], [3.8, 5.76], [6.4, 4.34]], 1);
    }
    F.legs.forEach(function (l) {
      if (l.across) return legSide(l, put);
      var P = l.P, Q = l.Q, i = l.i, o = shows(l.k[0]), oo = shows(l.k[1]), p = l.t.P;
      if (!isBack) {
        /* a thigh turned out to the side shows its inside, all along; one that points at us shows its top and its inside */
        if (F.ex.inner) { put('quads', belly(l.t, l.Ta.f, 1, 0.14, 0.93, 3.7, 0.9), i, o); put('adductors', belly(l.t, l.Ta.b, -1, 0.03, Math.min(0.9, l.ua[1]), 5, 0.8), i, o); }
        else if (F.ex.seat) { put('quads', [p(-0.1, 0.4), p(-0.02, 2.9), p(0.32, 3.9), p(0.72, 3.6), p(0.95, 2.2), p(1, -0.3), p(0.86, -1.7), p(0.55, -1.7), p(0.22, -0.9)], i, 1); put('adductors', belly(l.t, l.Ta.b, -1, 0.02, Math.min(0.88, l.ua[1]), 2.5, 0.9), i, 1); }
        else {
        put('quads', [P(0.1, 3.75), P(0.24, 4.35), P(0.44, 4.5), P(0.64, 4.1), P(0.82, 3.2), P(0.86, 2.2), P(0.7, 1.9), P(0.45, 2.4), P(0.22, 2.9)], i, o);
        put('quads', [P(0.08, 1.9), P(0.2, 2.4), P(0.45, 1.8), P(0.7, 1.2), P(0.86, 0.6), P(0.8, -0.5), P(0.55, -1.3), P(0.3, -1.6), P(0.14, 0)], i, o);
        put('quads', [P(0.46, -2), P(0.6, -1.7), P(0.78, -1.1), P(0.9, -1.4), P(0.92, -2.8), P(0.82, -3.5), P(0.68, -3.6), P(0.54, -3.3)], i, o);
        put('adductors', [P(0.17, -1.1), P(0.28, -2.1), P(0.44, -2.5), P(0.58, -3.7), P(0.44, -3.85), P(0.29, -3.85), P(0.19, -3.2)], i, o); }
        put('calves', [Q(0.12, 2.6), Q(0.22, 3.8), Q(0.36, 3.65), Q(0.5, 2.8), Q(0.62, 1.9), Q(0.44, 1.9), Q(0.24, 1.9)], i, oo); put('calves', [Q(0.12, -2.6), Q(0.22, -3.8), Q(0.34, -3.7), Q(0.48, -2.8), Q(0.6, -1.9), Q(0.42, -1.9), Q(0.22, -1.8)], i, oo);
        put('shin', [Q(0.14, 0.9), Q(0.3, 1.2), Q(0.5, 1.2), Q(0.76, 0.6), Q(0.5, -0.5), Q(0.3, -0.7), Q(0.16, -0.3)], i, oo);
      } else {
        put('hams', [P(0.3, 4.3), P(0.44, 4.65), P(0.64, 4.15), P(0.84, 3.4), P(0.96, 2.9), P(0.8, 1.1), P(0.55, 0.5), P(0.34, 1.2)], i, o); put('hams', [P(0.28, -0.4), P(0.5, -0.3), P(0.74, -0.5), P(0.94, -2.3), P(0.82, -3.4), P(0.64, -3.7), P(0.44, -4), P(0.3, -4.1)], i, o);
        put('calves', [Q(0.06, 1), Q(0.12, 2.8), Q(0.24, 3.75), Q(0.38, 3.5), Q(0.5, 2.2), Q(0.52, 0.8), Q(0.36, 0.4), Q(0.18, 0.4)], i, oo); put('calves', [Q(0.06, -1), Q(0.12, -2.9), Q(0.24, -3.8), Q(0.4, -3.4), Q(0.54, -2.2), Q(0.57, -0.8), Q(0.4, -0.4), Q(0.18, -0.4)], i, oo);
      }
    });
    F.arms.forEach(function (a) {
      var P = a.P, Q = a.Q, i = a.i, o = shows(a.k[0]), oo = shows(a.k[1]), T = a.Ta;
      put('sideDelts', [P(-0.2, 1.1), P(-0.14, 3.1), P(-0.05, 4.2), P(0.08, 4.68), P(0.22, 4.45), P(0.36, 3.2), P(0.5, 1.5), P(0.34, 1.6), P(0.18, 1.7), P(0.02, 1.7), P(-0.1, 1.4)], i, o);
      put(isBack ? 'rearDelts' : 'frontDelts', [P(-0.2, 0.6), P(-0.1, 0.9), P(0.02, 1.2), P(0.18, 1.2), P(0.34, 1.1), P(0.48, 1.1), P(0.36, 0), P(0.2, -1.6), P(0.04, -2.6), P(-0.1, -2.2)], i, o);
      if (!isBack) {
        /* the upper arm turns with the forearm: the biceps lies on the side the elbow closes, the triceps shows on the other */
        var c = F.ex.turn || clamp(-1, 1, dot(a.f.d, a.u.n) * 1.25) * smooth(0.25, 0.7, a.k[1]), m = -0.65 + 1.75 * c, h = 2.2 - 0.35 * Math.abs(c), th = 2.5 * (F.ex.tri || 1) * Math.abs(c), sg = c > 0 ? -1 : 1;
        put('biceps', [P(0.3, m + 0.3), P(0.42, m + h * 0.75), P(0.56, m + h), P(0.74, m + h * 0.9), P(0.93, m * 0.6 + 0.8), P(0.86, m - h * 0.45), P(0.7, m - h * 0.92), P(0.52, m - h), P(0.36, m - h * 0.9)], i, o);
        put('triceps', belly(a.u, sg > 0 ? T.f : T.b, sg, sg > 0 ? 0.5 : 0.26, 0.94, Math.max(0.05, th), 0.85), i, o * smooth(0.12, 0.4, Math.abs(c)));
      } else { put('triceps', [P(0.3, 2.9), P(0.44, 3.3), P(0.6, 3.1), P(0.78, 2.3), P(0.72, 0.9), P(0.56, 0.5), P(0.42, 1.2)], i, o); put('triceps', [P(0.22, -0.6), P(0.38, 0.4), P(0.56, -0.2), P(0.74, 0.2), P(0.82, -1.4), P(0.7, -2.7), P(0.5, -3.2), P(0.32, -3.1)], i, o); }
      put('forearms', [Q(0.02, 1.6), Q(0.14, 2.8), Q(0.28, 2.9), Q(0.46, 2.4), Q(0.74, 1.4), Q(0.5, 0.5), Q(0.24, 0.4)], i, oo); put('forearms', [Q(0.04, -1.3), Q(0.16, -2.5), Q(0.3, -2.45), Q(0.48, -2), Q(0.72, -1.3), Q(0.48, -0.2), Q(0.2, -0.3)], i, oo);
      put('forearm1', plate(a.f, a.Tz, 0.02, 0.8, 0.3), i, 1);
    });
    return M;
  }

  /* what would dip under the floor flattens on it */
  function onFloor(F) { F.legs.forEach(function (l) { l.line = l.line.map(function (q) { return q[1] > FLOOR ? [q[0], FLOOR] : q; }); }); F.arms.forEach(function (a) { ['line', 'hand', 'fist'].forEach(function (k) { a[k] = a[k].map(function (q) { return q[1] > FLOOR ? [q[0], FLOOR] : q; }); }); }); }
  function build(key, t) {
    var ex = ILLO.get(key), J = ILLO.solve(ex, ILLO.poseAt(ex, t)), F; if (ex.down) J.down = ex.down;
    F = J.front ? frontFig(J, ex) : sideFig(J, ex); F.ex = ex; F.t = t; F.key = key; if (ex.ground !== false && !ex.rot && !J.front) onFloor(F); F.mus = J.front ? frontMus(F) : sideMus(F); return F;
  }

  /* ---- the drawing: one tone, flat fills, light plates for the muscles, orange for the ones that work ---- */
  var TRUNK = ['lowback', 'obliques', 'abs', 'back', 'traps', 'chest', 'abductors', 'glutes'], LEGS = ['adductors', 'quads', 'hams', 'shin', 'calves'], ARMS = ['cap', 'triceps', 'biceps', 'frontDelts', 'rearDelts', 'sideDelts'], ZA = [2.3, -1.1], ZL = [1.7, -0.8], PART = { calves: 1, shin: 1 };
  function shift(P, z) { return P.map(function (q) { return [q[0] + z[0], q[1] + z[1]]; }); }
  function off(P, S, z, a, b) { return P.map(function (q) { var k = smooth(a, b, dist(q, S)); return [q[0] + z[0] * k, q[1] + z[1] * k]; }); }
  function op(o) { return ' fill-opacity="' + n(o) + '"'; }
  var last = 0;
  function render(key, t, o) {
    o = o || {}; TINY = !!o.small; MEMO = o.memo || null; at0 = 0;
    var F = build(key, t == null ? ILLO.restT(key) : t), ex = F.ex, J = F.J, side = F.v === 'side', isBack = F.v === 'back', g = ILLO.gear(F), id = o.id || 'il' + (++last), small = o.small, hot = {}, warm = {}, s = '', z = ex.z || 1, a = '', b = '';
    function mark(list, into) { (list || []).forEach(function (m) { if (m === 'delts') { into.frontDelts = into.sideDelts = into.rearDelts = 1; } else into[m === 'lowerBack' ? 'lowback' : m] = 1; }); }
    mark(o.hot || ex.hot, hot); mark(o.hot ? o.warm : ex.warm, warm); (ex.plus || []).forEach(function (m) { if (hot.abs) hot[m] = 1; else if (warm.abs) warm[m] = 1; }); if (F.v === 'front' && (hot.glutes || warm.glutes) && !hot.abductors) (hot.glutes ? hot : warm).abductors = 1;
    /* hot, warm or neither; an exercise for one side marks only that side */
    function kind(m) {
      var nm = m.n === 'forearm1' ? 'forearms' : m.n, c = hot[nm] ? 'hot' : warm[nm] ? 'warm' : ''; if (!c || !ex.only || m.i < 0) return c;
      return ex.only.indexOf(m.i) >= 0 ? c : '';
    }
    function plates(names, own, but) {                                              /* the quiet ones: one path for each arm and leg, one for the trunk */
      var by = {}, out = ''; F.mus.forEach(function (m) { if (names.indexOf(m.n) < 0 || kind(m) || (own != null && m.i !== own) || (but != null && m.i === but)) return; if ((m.n === 'glutes' || m.n === 'abductors') || (side && /Delts$/.test(m.n)) || (side && m.n === 'traps')) return; var k = m.i + '|' + (names === TRUNK ? 1 : small ? n(m.o) : PART[m.n] || 0); (by[k] = by[k] || []).push(m); });
      Object.keys(by).forEach(function (k) { out += path('t', by[k].map(function (m) { return m.P; }), op(by[k][0].o)); }); return out;
    }
    function lit(names, own) {                                                 /* the working ones: two paths, whatever their number */
      var L = { warm: [], hot: [] }; F.mus.forEach(function (m) { var c = names.indexOf(m.n) >= 0 && (own == null || m.i === own) && kind(m); if (c) L[c].push(m.P); });
      return { warm: L.warm, hot: L.hot, s: (L.warm.length ? path('w', L.warm) : '') + (L.hot.length ? path('h', L.hot) : '') };
    }
    /* in a small picture nobody sees a soft shadow: the arm has a thin dark edge there instead */
    function clip(k, L, d) { return small ? '' : '<clipPath id="' + id + k + '">' + '<path d="' + L.map(curve).join('') + '"/></clipPath><g clip-path="url(#' + id + k + ')">' + d + '</g>'; }
    /* the arm's shadow on what lies behind it: grey on the body, a deeper orange on a working muscle */
    function cast(arms) { return flat(arms.map(function (q) { return q._c || (q._c = halo(q).map(function (P) { return shift(P, [0.16, 0.32]); })); })); }
    function shade(k, arms, on, lits) { if (small) return { a: '', b: '' }; var c = cast(arms), L = lits.warm.concat(lits.hot); return { a: clip(k + 'a', on, path('c', c)), b: L.length ? clip(k + 'b', L, path('k', c)) : '' }; }
    var ARM = small ? 'b il-o' : 'b';
    function grip(q) {
      if (small || !q.C) return ''; var d = ''; (side ? [[-0.3, 1]] : [[-1.15, 1], [0.05, 1.15], [1.25, 0.95]]).forEach(function (r) { var u = add(add(q.C, q.d, 2.5), q.n, r[0]), v = add(add(q.C, q.d, 2.5 - 1.9 * r[1]), q.n, r[0]); d += 'M' + n(u[0]) + ' ' + n(u[1]) + 'L' + n(v[0]) + ' ' + n(v[1]); });
      return '<path class="il-l" d="' + d + '"/>';
    }
    function face() { return side ? path('b', [F.head]) + (small ? '' : path('a', [F.jaw])) + path('e', [F.ear]) + path('r', [F.hair]) : path('b', F.ears.concat([F.head])) + path('r', [F.hair]); }
    function armTop(list, own) {                                            /* a bent forearm lies on top of the upper arm, and so do its muscles */
      var u = plates(ARMS, own) + lit(ARMS, own).s; u += list.map(function (q) { var c = Math.acos(clamp(-1, 1, dot(q.u.d, q.f.d))) / RAD; return path('b', [foreOver(q, smooth(80, 125, c))]); }).join(''); return u + plates(['forearms'], own) + lit(['forearm1'], own).s;
    }
    /* one arm holds the other: its upper arm behind, then the held arm, then its forearm across it */
    function hooked(A, B) {
      return path(ARM, [B.L[0]]) + plates(ARMS, B.i) + lit(ARMS, B.i).s + clip('p', [B.L[0]], path('c', cast([A]))) + path(ARM, skin(A)) + armTop([A], A.i) +
        clip('q', skin(A), path('c', [shift(B.G[1], [0.16, 0.32])])) + path(ARM, B.L.slice(1)) + plates(['forearms'], B.i) + lit(['forearm1'], B.i).s;
    }
    function foreOver(q, k) { var T = q.Tz, A = [], B = [], i, u; for (i = 0; i <= 4; i++) { u = 0.16 + 0.64 * i / 4; A.push(q.f.P(u, rd(T.f, u) - 0.05)); B.push(q.f.P(u, -rd(T.b, u) + 0.05)); } return A.concat(B.reverse(), [q.f.P(0.16 - 2.2 * k / q.f.L, 0)]); }
    function ground() {                                                     /* soft shadows where feet and hands meet the floor */
      if (ex.ground === false || ex.rot) return ''; var r = ''; function el(x, rx, ry, h, y) { var k = Math.max(0, 1 - h / 9); r += '<ellipse class="il-s" cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx * k) + '" ry="' + n(ry * k) + '"/>'; }
      J.ankle.forEach(function (q, i) { var fy = G; if (!side) { fy = J.kl[i] && ex.seat ? Math.max(G, q[1] + 3.2) : G; } el(q[0] + (side ? 3.4 * J.face : 0), side ? 10.5 : 6.6, 1.5, Math.max(0, fy - q[1] - 3.2), fy + 0.6); });
      if (side) J.hand.forEach(function (q) { el(q[0] + (J.wr[0].flat ? 2.6 : 0), 6, 1.2, Math.max(0, G - q[1] - 2.6), G + 0.6); }); return r;
    }
    if (z !== 1 || ex.rot) { a = '<g transform="translate(60 109) ' + (ex.rot ? 'rotate(' + ex.rot + ') ' : '') + 'scale(' + z + ') translate(-60 -109)">'; b = '</g>'; }
    if (ex.ground !== false && !o.plain) s += '<rect class="il-f0" x="-60" y="' + (G + 0.2) + '" width="240" height="60"/>';
    s += a + (o.plain ? '' : ground()) + g.b;

    var jaw = shift(F.head, side ? [-F.hd[0] * 1.5 + F.hf[0] * 0.7, -F.hd[1] * 1.5 + F.hf[1] * 0.7] : [0.4, isBack ? 0.8 : 1.5]);
    if (side) {
      var A = F.arms[0], L = F.legs[0], T, C, Lg = L ? [L.line] : [];
      s += F.arms.length > 1 ? F.arms.slice(1).map(function (q) { return path('f', skin(q)); }).join('') : A ? path('f', [off(A.line, A.S, ZA, 3, 15)].concat(A.C ? [] : [shift(A.hand, ZA)])) : '';
      s += g.m; s += F.legs.length > 1 ? F.legs.slice(1).map(function (q) { return path('f', [q.line]); }).join('') : L ? path('f', [off(L.line, L.H, ZL, 4, 18)]) : ''; s += g.n;
      s += path('b', [F.neck]) + clip('n', [F.neck], path('c', [jaw])) + (ex.under ? path('b', [F.torso]) : '') + face();
      var UPPER = TRUNK.filter(function (m) { return m !== 'glutes' && m !== 'abductors' && m !== 'traps'; }), SEAT = ['glutes', 'abductors'];
      if (ex.under) s += plates(TRUNK) + lit(UPPER).s + (A ? path(ARM, skin(A)) + armTop([A]) : '');
      s += path('b', (L ? [L.line] : []).concat([F.hip])) + (ex.under ? '' : path('b', [F.torso]) + plates(TRUNK)) + plates(LEGS);
      T = lit((ex.under ? SEAT : UPPER.concat(SEAT)).concat(LEGS));
      if (A && !ex.under) { C = shade('s', [A], [F.torso, F.neck, F.head].concat(Lg), T); s += C.a + T.s + C.b + path(ARM, skin(A)) + armTop([A]); } else s += T.s;
      s += lit(['traps']).s;
    } else {
      var on = isBack ? [F.torso, F.neck] : [F.torso, F.neck, F.head], armsS = ex.hook != null ? hooked(F.arms[1 - ex.hook], F.arms[ex.hook]) : path(ARM, flat(F.arms.map(skin))) + armTop(F.arms), Q;
      if (ex.under) { s += g.m + armsS + (g.hold ? F.arms.map(grip).join('') : '') + g.u; g.hold = false; }
      if (ex.seat && !isBack) {
        var legsS = function () { return F.legs.map(function (l) { return path('b', [l.line]); }).join('') + plates(LEGS) + lit(LEGS).s; }, legC = function () { return clip('l', [F.torso].concat(ex.armsLow ? flat(F.arms.map(skin)) : []), path('c', F.legs.map(function (l) { return shift(l.line, [0, -0.9]); }))); };
        s += path('b', [F.neck, F.torso]) + plates(TRUNK) + clip('n', [F.neck, F.torso], path('c', [jaw])); Q = lit(TRUNK); C = shade('s', F.arms, on, Q);
        s += face() + C.a + Q.s + C.b + (ex.armsLow ? armsS : '') + legC() + legsS() + (ex.armsLow ? '' : clip('m', F.legs.map(function (l) { return l.line; }), path('c', cast(F.arms))) + armsS);
        return finish();
      }
      var bent = isBack && J.fs < 0.85, sit = isBack && ex.seat, legsQ = lit(LEGS), xi = ex.over != null ? ex.over : ex.fore, X = xi == null ? null : F.legs[xi], under = F.legs.filter(function (l) { return l !== X; }).map(function (l) { return l.line; });
      s += path('b', under) + (sit ? plates(LEGS) + legsQ.s : '') + g.l + (bent ? face() : '') + path('b', bent ? [F.torso] : [F.neck, F.torso]) + plates(TRUNK) + (sit ? '' : plates(LEGS, null, xi)) + (bent ? '' : clip('n', [F.neck, F.torso], path('c', [jaw])));
      /* a leg in front of the other one, or across the whole body: its own shape and muscles, on top, with its shadow */
      if (X) s += clip('x', (X.hip ? [F.torso] : []).concat(under), path('c', [0.9, -0.9].map(function (d) { return X.hip ? shift(X.line, [d, 0.5]) : X.line.map(function (q) { var k = smooth(8, 24, dist(q, X.H)), p = mixp(X.H, q, 0.86 + 0.14 * k); return [p[0] + d * k, p[1] + 0.5 * k]; }); }))) + path(X.hip ? ARM : 'b', [X.line].concat(X.hip ? [X.hip] : [])) + plates(LEGS, X.i);
      Q = lit(sit ? TRUNK : TRUNK.concat(LEGS)); if (ex.under) s += Q.s + (bent ? '' : face()) + plates(['sideDelts', 'rearDelts', 'frontDelts']) + lit(['sideDelts', 'rearDelts', 'frontDelts']).s;
      else { C = shade('s', F.arms, on.concat(F.legs.map(function (l) { return l.line; })), Q); s += face() + C.a + Q.s + C.b + armsS; }
    }
    return finish();
    function finish() { s += g.f; if (g.hold) F.arms.forEach(function (q, i) { if (!q.C || (side && i)) return; s += path('b', [q.fist]) + grip(q); }); MEMO = null; return s + g.t + b; }
  }

  /* ---- the tile. frame: the whole movement, floor always at the same height; near: one moment, closer, for small pictures ---- */
  function box(s, B) {
    function pt(x, y, r) { r = r || 0; B[0] = Math.min(B[0], x - r); B[1] = Math.min(B[1], y - r); B[2] = Math.max(B[2], x + r); B[3] = Math.max(B[3], y + r); }
    s = s.replace(/<rect class="il-f0"[^>]*>|<ellipse class="il-s"[^>]*>/g, '').replace(/<clipPath.*?<\/clipPath>/g, '');
    s = s.replace(/<g transform="matrix\(([^)]*)\)">(.*?)<\/g>/g, function (m, mt, inn) { var q = mt.split(' ').map(Number); inn.replace(/<rect class="[^"]*" x="([^"]*)" y="([^"]*)" width="([^"]*)" height="([^"]*)"/g, function (m0, x, y, w, h) { [[+x, +y], [+x + +w, +y], [+x, +y + +h], [+x + +w, +y + +h]].forEach(function (c) { pt(q[0] * c[0] + q[2] * c[1] + q[4], q[1] * c[0] + q[3] * c[1] + q[5]); }); return ''; }); return ''; });
    s = s.replace(/<g transform="translate\(([-\d.]+) ([-\d.]+)\) rotate[^>]*>.*?<\/g>/g, function (m, x, y) { pt(+x, +y, 7.4); return ''; });
    s.replace(/<circle [^>]*cx="([^"]*)" cy="([^"]*)" r="([^"]*)"/g, function (m, x, y, r) { pt(+x, +y, +r); return m; });
    s.replace(/<rect [^>]*x="([^"]*)" y="([^"]*)" width="([^"]*)" height="([^"]*)"/g, function (m, x, y, w, h) { pt(+x, +y); pt(+x + +w, +y + +h); return m; });
    s.replace(/ d="([^"]*)"/g, function (m, d) { if (d === 'M0 0' || /[VHAa]/.test(d)) return m; var q = d.match(/-?\d+(\.\d+)?/g).map(Number), i; for (i = 0; i + 1 < q.length; i += 2) pt(q[i], q[i + 1]); return m; });
    return B;
  }
  function r2(v) { return Math.round(v * 100) / 100; }
  function measure(key, small) {
    var ex = ILLO.get(key), B = [1e3, 1e3, -1e3, -1e3], z = ex.z || 1, i, X0, X1, Y0, Y1, w, h, S; TINY = false; if (ex.box) return small && ex.boxS ? ex.boxS : ex.box;
    if (small) { var F = build(key, ILLO.restT(key)), g = ILLO.gear(F); flat(F.arms.map(skin)).concat(F.legs.map(function (l) { return l.line; })).forEach(function (P) { B = box(' d="' + spline(P) + '"', B); }); B = box(' d="' + spline(F.torso) + '" d="' + spline(F.hair) + '"', B); B = box((g.f + g.n + g.t).replace(/<circle class="il-gz"[^>]*r="([\d.]+)"[^>]*>|<path class="il-wf il-hx"[^>]*>|<g transform="translate[^]*?<\/g>|<[^>]*>/g, function (m, r) { return r || /hx|translate/.test(m) ? m : ''; }), B); } else for (i = 0; i <= 8; i++) B = box(render(key, i / 8, { id: 'm' }), B);
    X0 = 60 + (B[0] - 60) * z; X1 = 60 + (B[2] - 60) * z; Y0 = 109 + (B[1] - 109) * z; Y1 = 109 + (B[3] - 109) * z; w = X1 - X0; h = Y1 - Y0;
    if (ex.ground === false) { S = small ? Math.max(66, w + 9, h + 9) : Math.min(126, Math.max(92, w + 12, h + 10)); return [r2((X0 + X1) / 2 - S / 2), r2((Y0 + Y1) / 2 - S / 2), r2(S)]; }
    S = small ? Math.max(66, w + 9, (109 - Y0) / 0.86) : Math.min(124, Math.max(86, w + 11, (109 - Y0) / 0.855)); return [r2((X0 + X1) / 2 - S / 2), r2(109 - S * (small ? 0.93 : 0.905)), r2(S)];
  }
  var MEM = {};
  function frame(key, small) { var k = key + (small ? '|s' : ''); return MEM[k] || (MEM[k] = (ILLO.BOX && ILLO.BOX[key] ? ILLO.BOX[key].slice(small ? 3 : 0, small ? 6 : 3) : measure(key, small))); }

  /* ---- in motion: the shapes stay, only their outlines move ---- */
  function read(s) { return s.match(/<[a-zA-Z][^>]*>/g).map(function (t) { var a = [t.slice(1, t.search(/[ >\/]/))]; t.replace(/([\w-]+)="([^"]*)"/g, function (m, k, v) { a.push(k, v); return m; }); return a; }); }
  function paint(el, key, t, o) {
    o = o || {}; var P = el._illo; o.id = P ? P.id : 'il' + (++last); o.memo = P && P.key === key ? P.memo : []; var s = render(key, t, o), next = read(s), i, k, a, b, same = P && P.key === key && P.nodes.length === next.length && P.nodes[0].parentNode === el;
    if (same) for (i = 0; i < next.length; i++) if (next[i][0] !== P.nodes[i].nodeName) { same = false; break; }
    if (!same) { el.innerHTML = s; el._illo = { id: o.id, key: key, memo: o.memo, nodes: [].slice.call(el.querySelectorAll('*')), now: next }; return; }
    for (i = 0; i < next.length; i++) { a = next[i]; b = P.now[i]; for (k = 1; k < a.length; k += 2) if (b[k] !== a[k] || b[k + 1] !== a[k + 1]) P.nodes[i].setAttribute(a[k], a[k + 1]); }
    P.now = next;
  }

  ILLO.render = render; ILLO.paint = paint; ILLO.frame = frame; ILLO.measure = measure; ILLO.build = build;
  ILLO.draw = { n: n, add: add, sub: sub, dot: dot, unit: unit, rot: rot, spline: spline, path: path, rd: rd, mixp: mixp, smooth: smooth };
})();
