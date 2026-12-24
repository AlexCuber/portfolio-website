/* Poses, 1 of 4: chest, back and shoulders. Side views face right unless the equipment says otherwise.
   Hands and feet: [x, y, bend, share of the upper bone, share of the lower bone] reaches for a point (a share under 1 is a limb that leans
   towards us); ['fk', a, b] gives the angles of the two bones; ['fkr', …] the same, measured from the back; ['z', x, y, z, …] reaches in space
   from the figure's own joint: outwards, down, forwards; ['p', …] gives the joints themselves.
   What stays put in the gym stays put here: hands do not slide on a bar, planted feet and knees do not move, a bar travels straight up. */
(function () {
  'use strict';
  var EX = ILLO.EX, U = ILLO._, K = ILLO.kit, D = ILLO.draw, dir = U.dir, add = U.add, sub = U.sub, unit = U.unit, mixp = U.mixp, smooth = U.smooth, dist = U.dist, G = U.G, RAD = U.RAD, AN = 105.8;
  function mix(a, b, t) { return a + (b - a) * t; }
  function at(T) { return function (u) { return D.rd(T, u); }; }                    /* a value along a movement, from a table of moments */
  function S(J, s, w) { var c = J.spine.at(s), a = dir(J.spine.ang(s)); return [c[0] - a[1] * J.face * w, c[1] + a[0] * J.face * w]; }
  function slerp(a, b, t) { var la = Math.hypot(a[0], a[1], a[2]), lb = Math.hypot(b[0], b[1], b[2]), u = a.map(function (v) { return v / la; }), v = b.map(function (q) { return q / lb; }), o = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))), s = Math.sin(o) || 1, l = mix(la, lb, t); return u.map(function (q, i) { return (q * Math.sin((1 - t) * o) + v[i] * Math.sin(t * o)) / s * l; }); }
  /* a seat seen from the front or from behind: its pad, a post and a foot; and the legs of whoever sits on it */
  function stool(y, fy) { fy = fy || G; return [K.tube(60, y + 3, 60, fy - 1.4, 4), '<rect class="il-gd" x="49" y="' + (fy - 2.4) + '" width="22" height="3" rx="1.3"/>', K.pad(47.5, y, 72.5, y, 7)]; }
  function rest(y1, y2, w) { return K.slab(60, y1 - 2.6, y2 + 2.6, w || 15); }
  var SIT = ['z', 3.4, 24.6, 22, 0.1, -1, 0.9];
  ILLO.sit = { stool: stool, rest: rest, legs: SIT };
  function db(p) { return K.pair(K.dbEnd(p)); }

  /* ================= CHEST ================= */
  /* on the bench: the bar comes down to the lower chest with the forearms upright, and goes up and back to stand over the shoulders */
  EX['bench-press'] = { v: 'side', still: 0.94, hot: ['chest', 'triceps'],
    a: { hip: [74, 85], t: 180, hands: [[53, 75.6, 1, 0.68, 1]], feet: [[98, AN, -1]] }, m: { hands: [[48.4, 64.6]] },
    b: { hip: [74, 85], t: 180, hands: [[45.6, 52.8, 1, 0.97, 0.985]] },
    props: function (J) { return { b: K.bench(24, 88, 94.6), f: K.plate(J.hand[0], 10.5) }; } };
  EX['bench-press-db'] = { use: 'bench-press', a: { hip: [74, 85], t: 180, hands: [[52, 77.4, 1, 0.7, 1]], feet: [[98, AN, -1]] }, props: function (J) { var d = db(J.hand[0]); d.b = K.bench(24, 88, 94.6); return d; } };
  EX['bench-press-smith'] = { use: 'bench-press', m: { hands: [[49.6, 64.6]] }, a: { hip: [74, 85], t: 180, hands: [[49.6, 75.8, 1, 0.7, 1]], feet: [[98, AN, -1]] }, b: { hip: [74, 85], t: 180, hands: [[49.6, 53.2, 1, 0.97, 0.985]] },
    props: function (J) { return { b: K.tube(49.6, 20, 49.6, G - 2, 3.2) + K.rail(38, 62) + K.bench(24, 88, 94.6), f: K.plate(J.hand[0], 10.5) }; } };
  EX['bench-press-close'] = { use: 'bench-press', still: 0.72, a: { hip: [74, 85], t: 180, hands: [[56, 76, 1, 0.95, 1]], feet: [[98, AN, -1]] }, m: { hands: [[50.4, 64.6]] }, b: { hip: [74, 85], t: 180, hands: [[46.4, 52.2, 1, 1, 1]] } };
  EX['bench-press-decline'] = { v: 'side', still: 1, hot: ['chest', 'triceps'],
    a: { hip: [74, 76], t: 164, hands: [[54.2, 74.8, 1, 0.68, 1]], feet: [['fk', -14, 78, 34]] }, m: { hands: [[49.6, 64]] },
    b: { hip: [74, 76], t: 164, hands: [[46.6, 52.4, 1, 0.97, 0.985]], feet: [['fk', -14, 78, 34]] },
    props: function (J) { var k = J.knee[0], a = J.ankle[0]; return { b: K.post(40, 96) + K.post(84, 86) + K.rail(40, 104) + K.tube(102, 80, 102, G - 2, 3) + K.backPad(J, -3, 14) + K.ball([k[0] - 1, k[1] + 7.4], 3.6), f: K.plate(J.hand[0], 10.5) + K.ball([a[0] + 5.6, a[1] - 3.4], 3.5) }; } };
  EX['incline-db-press'] = { v: 'side', hot: ['chest', 'triceps'],
    a: { hip: [78, 85], t: 210, hands: [[58.4, 64.8, 1, 0.7, 1]], feet: [[102, AN, -1]] }, m: { hands: [[54.6, 50.6]] },
    b: { hip: [78, 85], t: 210, hands: [[52.8, 37.6, 1, 0.97, 0.985]] },
    props: function (J, t, ex) { var d = ex.bar ? { f: K.plate(J.hand[0], 10.5) } : db(J.hand[0]); d.b = K.post(46, 78) + K.post(88, 96) + K.rail(46, 88) + K.backPad(J, -1, 12) + K.pad(76, 94.6, 94, 94); return d; } };
  EX['incline-press'] = { use: 'incline-db-press', bar: 1, a: { hip: [78, 85], t: 210, hands: [[58.6, 63.4, 1, 0.69, 1]], feet: [[102, AN, -1]] } };
  EX['machine-chest-press'] = { v: 'side', still: 1, hot: ['chest', 'triceps'],
    a: { hip: [42, 85], t: -97, hands: [[50.4, 61, 1, 0.47, 1]], feet: [[66, AN, -1]] }, b: { hip: [42, 85], t: -97, hands: [[69.4, 58.6, 1, 0.95, 1]] },
    props: function (J) { var h = J.hand[0]; return { b: K.post(24, 9) + K.rail(16, 62) + K.tube(24, 9.6, 60, 9.6, 3.1) + K.post(44, 96) + K.tube(60, 10.5, h[0] + 1.5, h[1] - 8, 2.6, 1) + K.pulley([60, 9.8]) + K.tube(24, 84, 33, 84, 2.7) + K.tube(24, 56, 30, 56, 2.7) + K.pad(33, 93.6, 56, 93.6) + K.backPad(J, 1, 1), f: K.bar(h[0] + 1.5, h[1] - 8, h[0] + 1.5, h[1] + 6.5, 3, 1) }; } };
  /* the back leans away and the handles go up and forward: they swing about a hinge behind the head */
  EX['machine-incline-press'] = { v: 'side', still: 1, hot: ['chest', 'triceps'],
    at: function (t) { var a = mix(40, 4, t) * RAD; return { hip: [43, 85], t: -115, head: 9, hands: [[15 + 37.6 * Math.cos(a), 31 + 37.6 * Math.sin(a), 1, mix(0.52, 0.95, t), 1]], feet: [[67, AN, -1]] }; },
    props: function (J) { var h = J.hand[0]; return { b: K.post(15, 26) + K.rail(8, 62) + K.tube(15, 80, 33, 88, 2.7) + K.tube(15, 54, 24, 58, 2.7) + K.post(45, 96) + K.tube(15, 31, h[0], h[1], 2.6, 1) + K.pulley([15, 31]) + K.pad(34, 93.6, 57, 93.6) + K.backPad(J, 1, 1), f: K.grip(h) }; } };
  /* the body is one line from the heels to the head and turns about the toes; the hands stay flat under the chest */
  function board(ankle, y) { var L = 77.9, a = Math.asin((ankle[1] - y) / L) / RAD, d = dir(-a); return { a: a, hip: add(ankle, d, 47.4), sh: add(ankle, d, L) }; }
  EX['push-up'] = { v: 'side', hot: ['chest', 'triceps'], ecc: 1, still: 0.95, flat: [0],
    at: function (t) { var A = [7.5, 101.5], b = board(A, mix(75.4, 97.6, t)); return { hip: b.hip, t: -b.a, head: mix(-6, -12, t), hands: [[80, 106.5, 1, mix(1, 0.675, t), 1]], feet: [[A[0], A[1], -1, 78]] }; } };
  EX['dip'] = { v: 'side', hot: ['chest', 'triceps'], ecc: 1, still: 0.8,
    a: { hip: [55.8, 55.2], t: -84, hands: [[58, 58, 1]], feet: [['fk', 99, 164, 112]] }, b: { hip: [48.7, 69.9], t: -62, head: -8, hands: [[58, 58, 1]], feet: [['fk', 84, 176, 122]] },
    props: function () { return { b: K.tube(40, 58.6, 80, 58.6, 2.6) + K.rail(62, 92), f: K.post(80, 60) + K.tube(40, 60.4, 80, 60.4, 3.2) }; } };
  EX['bench-dip'] = { v: 'side', hot: ['triceps', 'chest'], ecc: 1, still: 0.8, flat: [180], el: [-1],
    a: { hip: [43.4, 74.6], t: -92, hands: [[36.4, 75.4, 1]], feet: [[74, AN, -1]] }, b: { hip: [44.6, 91], t: -91, hands: [[36.4, 75.4, 1]] },
    props: function () { return { b: K.bench(2, 38, 81.3) }; } };
  /* seen from the front: the arms sweep in a wide arc and meet in front of the chest */
  EX['pec-deck'] = { v: 'front', mirror: true, seat: 1, hot: ['chest'],
    at: function (t) { var q = mix(-8, 106, t), R = 30.9, c = Math.cos(q * RAD), s = Math.sin(q * RAD); return { hip: [60, 80], hands: [['z', R * c, 3, R * s, s, 0.4, -c]], feet: [SIT] }; },
    props: function (J) { return { b: stool(89).concat([rest(24, 74, 15)]), f: J.hand.map(function (h) { return K.bar(h[0], h[1] - 9, h[0], h[1] + 7, 3.4, 1); }) }; } };
  /* pulleys at shoulder height: the hands meet in front of the chest; pulleys high: they meet in front of the hips */
  EX['cable-fly'] = { v: 'front', mirror: true, hot: ['chest'],
    at: function (t) { var h = slerp([31, -1, -5], [-9, 5.5, 29], t); return { hip: [60, 58.3], hands: [['z', h[0], h[1], h[2], 0.8, 0.2, -0.8]], feet: [[52.5, AN, 1]] }; },
    props: function (J) { return { b: K.mast(6) + K.mast(114) + K.pulley([8, 30]) + K.pulley([112, 30]), f: K.cable([8, 30], J.hand[0]) + K.cable([112, 30], J.hand[1]) + K.grip(J.hand[0]) + K.grip(J.hand[1]) }; } };
  EX['cable-fly-high'] = { v: 'front', mirror: true, hot: ['chest'],
    at: function (t) { var h = slerp([31, -7, -4], [-9, 22, 20.5], t); return { hip: [60, 58.3], hands: [['z', h[0], h[1], h[2], 0.7, -0.4, -1]], feet: [[52.5, AN, 1]] }; },
    props: function (J) { return { b: K.mast(6) + K.mast(114) + K.pulley([8, 9]) + K.pulley([112, 9]), f: K.cable([8, 9], J.hand[0]) + K.cable([112, 9], J.hand[1]) + K.grip(J.hand[0]) + K.grip(J.hand[1]) }; } };
  EX['low-to-high-cable-fly'] = { v: 'front', mirror: true, hot: ['chest'],
    at: function (t) { var h = slerp([17, 27, -3], [-8.9, -15.5, 26], t); return { hip: [60, 58.3], hands: [['z', h[0], h[1], h[2], 1, 0.55, -0.35]], feet: [[52.5, AN, 1]] }; },
    props: function (J) { return { b: K.mast(6, 46) + K.mast(114, 46) + K.pulley([8, 101]) + K.pulley([112, 101]), f: K.cable([8, 101], J.hand[0]) + K.cable([112, 101], J.hand[1]) + K.grip(J.hand[0]) + K.grip(J.hand[1]) }; } };
  EX['db-fly'] = { v: 'front', mirror: true, hot: ['chest'], ground: false,                /* on a bench, seen from above */
    at: function (t) { var h = slerp([31.4, 0, 1], [-5, 1, 31], t); return { hip: [60, 66], hands: [['z', h[0], h[1], h[2], 0.8, 0.5, -0.8]], feet: [['p', 50.6, 88, 47.8, 101]] }; },
    props: function (J) { return { b: '<rect class="il-pf" x="47" y="6" width="26" height="76" rx="6"/>', f: K.dbEnd(J.hand[0]) + K.dbEnd(J.hand[1]) }; } };
  EX['pullover'] = { v: 'side', hot: ['chest', 'back'], el: [-1],
    a: { hip: [78, 85], t: 180, hands: [['fk', 173, 163]], feet: [[102, AN, -1]] }, b: { hip: [78, 85], t: 180, hands: [['fk', 275, 262]] },
    props: function (J) { var f = sub(J.hand[0], J.el[0]); return { b: K.bench(30, 92, 94.6), f: K.dbSide(J.hand[0], Math.atan2(f[1], f[0]) / RAD), hold: true }; } };

  /* ================= BACK ================= */
  /* seated, seen from behind: the bar keeps its grip and comes down in front of the face to the upper chest */
  EX['lat-pulldown'] = { v: 'back', mirror: true, seat: 1, hot: ['back', 'biceps'],
    at: function (t) { return { hip: [60, 85], sy: mix(-2.4, 1, t), hands: [[37, mix(22.6, 59, t), -1]], feet: [SIT] }; },
    props: function (J) { var y = J.hand[0][1] - 0.4; return { b: K.tube(44, 3.4, 76, 3.4, 3.2) + K.cable([60, 3], [60, y]), l: stool(95, 113), f: K.bar(J.hand[0][0] - 9, y, J.hand[1][0] + 9, y, 2.8) }; } };
  /* a short handle, the palms facing each other: the elbows come down in front, not to the sides */
  EX['lat-pulldown-neutral'] = { v: 'back', mirror: true, seat: 1, under: 1, hot: ['back', 'biceps'],
    at: function (t) { var z = mix(0, 9, t); return { hip: [60, 85], sy: mix(-2.4, 1, t), hands: [['z', -1.5, mix(-32.5, 1.5, t) + 0.17 * z, z, mix(0.7, 0.45, t), mix(0.5, 1, t), 0.5]], feet: [SIT] }; },
    props: function (J) { var y = J.hand[0][1] - 0.4, a = J.hand[0][0], b = J.hand[1][0]; return { b: K.tube(44, 3.4, 76, 3.4, 3.2) + K.cable([60, 3], [60, y - 5]) + K.bar(a, y - 5, b, y - 5, 2.2) + K.bar(a, y - 5, a, y + 3, 2.4, 1) + K.bar(b, y - 5, b, y + 3, 2.4, 1), l: stool(95, 113) }; } };
  function rig(x) { return { b: K.tube(x ? 60 - x : 30, 10, x ? 60 - x : 30, 0, 3) + K.tube(x ? 60 + x : 90, 10, x ? 60 + x : 90, 0, 3), f: K.bar(24, 11, 96, 11, 3.1) }; }
  /* from a dead hang until the chin is over the bar */
  function hang(grip, su, sf, low) { return function (t) { var y = mix(low || 77.8, 43.4, t); return { hip: [60, y], sy: mix(-3.4, 1, smooth(0, 0.35, t)), hands: [[grip, 12.4, -1, mix(1, su || 1, t), mix(1, sf || 1, t)]], feet: [[56, y + 33.2, 1, 0, 1, 0.42]] }; }; }
  EX['pull-up'] = { v: 'back', mirror: true, ground: false, hot: ['back', 'biceps'], at: hang(42.5), props: function () { return rig(); } };
  EX['pull-up-assisted'] = { v: 'back', mirror: true, ground: false, hot: ['back', 'biceps'], at: hang(42.5), props: function (J) { var y = J.knee[0][1] + 8.6, r = rig(); r.b += K.tube(60, y + 2, 60, 122, 4.2) ; r.t = K.pad(48, y, 72, y, 6.4); return r; } };
  EX['chin-up'] = { v: 'back', mirror: true, ground: false, under: 1, hot: ['biceps', 'back'],
    at: function (t) { var p = hang(50.4, 1, 1, 78.5)(t), so = p.hip[1] - 30.5 + 1 + p.sy, z = mix(0, 7, t); p.hands = [['z', -0.9, 12.4 - so + 0.17 * z, z, mix(0.7, 0.42, t), mix(0.5, 1, t), 0.5]]; return p; }, props: function () { return rig(); } };
  EX['dead-hang'] = { v: 'back', mirror: true, ground: false, hot: ['forearms'], a: { hip: [60, 77.8], sy: -3.4, hands: [[42.5, 12.4, -1]], feet: [[56, 111, 1, 0, 1, 0.42]] }, props: function () { return rig(); } };
  EX['straight-arm-pulldown'] = { v: 'side', hot: ['back'], el: [-1],
    a: { hip: [44, 59.4], t: -70, head: -8, hands: [['fk', -20, -27]], feet: [[47, AN, -1]] }, b: { hip: [44, 59.4], t: -70, head: -8, hands: [['fk', 98, 91]] },
    props: function (J) { return { b: K.stack(108) + K.pulley([103, 8]) + K.cable([103, 8], J.hand[0]), f: K.grip(J.hand[0], 2) }; } };
  /* hips back, the back flat and still; the bar hangs under the shoulders and is pulled to the waist */
  EX['bent-row'] = { v: 'side', still: 0.45, hot: ['back', 'biceps'], el: [-1],
    a: { hip: [32, 62], t: -27, head: -14, sx: 1.6, hands: [[58.6, 81.6, 1]], feet: [[48, AN, -1]] }, b: { hip: [32, 62], t: -27, head: -14, sx: -0.8, hands: [[46.8, 62.6, 1]] },
    props: function (J) { return { f: K.plate(J.hand[0], 9) }; } };
  EX['t-bar-row'] = { use: 'bent-row', a: { hip: [32, 62], t: -30, head: -14, sx: 1.6, hands: [[57.4, 79.8, 1]], feet: [[48, AN, -1]] }, b: { hip: [32, 62], t: -30, head: -14, sx: -0.8, hands: [[48.4, 63, 1]] },
    props: function (J) { var h = J.hand[0], o = [2, 106.8], d = unit(sub(h, o)); return { n: K.bar(o[0], o[1], h[0] + d[0] * 13, h[1] + d[1] * 13, 2.6), f: K.plate(add(h, d, 9), 7.4) + K.grip(h) }; } };
  EX['db-row'] = { v: 'side', still: 0.5, hot: ['back', 'biceps'], flat: [null, 0], el: [-1, -1],
    a: { hip: [42, 62], t: -14, head: -16, sx: 1.6, hands: [[72.6, 88.6, 1], [75, 85.5, 1]], feet: [[34, AN, -1], [26.4, 84.8, -1, 176]] }, b: { hip: [42, 62], t: -14, head: -16, sx: -0.6, hands: [[56, 66.4, 1], [75, 85.5, 1]] },
    props: function (J) { return { b: K.bench(38, 106, 91.4), f: K.dbEnd(J.hand[0]) }; } };
  EX['chest-supported-row'] = { v: 'side', still: 0.45, hot: ['back', 'biceps'], el: [-1],
    a: { hip: [44, 70], t: -40, head: -20, sx: 1.4, hands: [[68.4, 84.4, 1]], feet: [[14, 101.6, -1, 72]] }, b: { hip: [44, 70], t: -40, head: -20, sx: -1, hands: [[56.4, 66.4, 1]] },
    props: function (J) { var a = S(J, 5, 8.4), b = S(J, 27.5, 11.2), h = J.hand[0], o = [20.8, 103], d = unit(sub(h, o)), e = add(h, d, 9); return { b: K.tube(70, 66, 86, G - 2, 3.2) + K.post(58, 74) + K.rail(14, 96) + K.pad(a[0], a[1], b[0], b[1]), n: K.bar(o[0], o[1], h[0] + d[0] * 13, h[1] + d[1] * 13, 2.8) + K.pulley(o), f: K.plate(e, 7.4) + K.grip(h) }; } };
  EX['seated-cable-row'] = { v: 'side', hot: ['back', 'biceps'], el: [-1],
    a: { hip: [36, 88], t: -73, sx: 2, hands: [[77.6, 69, 1]], feet: [[81.4, 93, -1, -72]] }, b: { hip: [36, 88], t: -95, sx: -1.2, hands: [[43.4, 74.6, 1]] },
    props: function (J) { return { b: K.rail(20, 110) + K.bench(20, 52, 97.4) + K.stack(110) + K.pulley([104, 73]) + K.tube(88.6, 84, 86.4, 102, 4.6) + K.tube(87, 100, 94, G - 2, 3) + K.cable(J.hand[0], [104, 73]), f: K.grip(J.hand[0]) }; } };
  EX['seated-machine-row'] = { v: 'side', hot: ['back', 'biceps'], el: [-1],
    a: { hip: [40, 85], t: -86, sx: 2.2, hands: [[74.4, 63, 1]], feet: [[66, AN, -1]] }, b: { hip: [40, 85], t: -88, sx: -1.4, hands: [[52.4, 66.4, 1]] },
    props: function (J) { var h = J.hand[0]; return { b: K.rail(26, 100) + K.post(42, 96) + K.pad(28, 93.6, 54, 93.6) + K.mast(96, 30) + K.tube(96, 78, 57, 72, 3) + K.pad(53.4, 59, 53.4, 76, 6.4) + K.tube(92, 34, h[0] + 1, h[1] - 6, 2.7, 1) + K.pulley([92, 34]), f: K.bar(h[0] + 1, h[1] - 6, h[0] + 1, h[1] + 6, 2.8, 1) }; } };

  /* a barbell from the floor to the hips: straight up beside the shins; the knees open first, then the back comes up */
  var LIFT = { back: at([[0, -24], [0.42, -33], [0.7, -48], [0.85, -64], [1, -90]]), lean: at([[0, 63.6], [0.42, 64], [0.7, 61], [0.85, 58.9], [1, 56.6]]) };
  function pull(u) {
    var by = mix(97.6, 60.7, u), bx = 61.8, sx = LIFT.lean(u), sh = [sx, by - Math.sqrt(33.15 * 33.15 - (sx - bx) * (sx - bx))], a = LIFT.back(u);
    return { hip: sub(sh, [30.5 * Math.cos(a * RAD), 30.5 * Math.sin(a * RAD)]), t: a, head: mix(-20, 0, smooth(0.2, 0.95, u)), hands: [[bx, by, 1]], feet: [[56.5, AN, -1]] };
  }
  EX['deadlift'] = { v: 'side', hot: ['hams', 'glutes', 'lowback'], el: [-1], at: pull, props: function (J) { return { f: K.plate(J.hand[0], 11) }; } };
  EX['rack-pull'] = { v: 'side', hot: ['hams', 'glutes', 'lowback'], el: [-1], at: function (t) { return pull(mix(0.4, 1, t)); },
    props: function (J) { return { b: K.tube(40, 34, 40, G - 2, 3) + K.tube(84, 34, 84, G - 2, 3) + K.rail(40, 84) + K.tube(40, 84.8, 84, 84.8, 3), f: K.plate(J.hand[0], 11) }; } };
  /* wide stance, seen from behind, where the muscles that do it are: the hands go straight down between the knees */
  EX['sumo-deadlift'] = { v: 'back', mirror: true, under: 1, still: 0.4, hot: ['glutes', 'hams'],
    at: function (t) { var y = mix(79.5, 64, t), f = mix(0.86, 1, t); return { hip: [60, y], fs: f, hands: [['p', 52.4 - 1.2 * (1 - t), mix(80.6, 51.6, t), 53, mix(97, 67.4, t)]], feet: [[33, AN, 1, 0, mix(0.98, 1, t), 1]] }; },
    props: function (J) { return { b: K.barFront(J.hand[0], J.hand[1], 41, 11.4) }; } };
  /* the hinge: the hips travel back, the shins stay upright, the back stays flat */
  function hinge(q, back, deep, give) {
    var x = 56.5 - back * Math.sin(q * Math.PI / 2), d = 47.45 - (give || 1.2) * q, a = -89 + deep * q; return { hip: [x, AN - Math.sqrt(d * d - (56.5 - x) * (56.5 - x))], t: a, head: mix(0, -16, q), feet: [[56.5, AN, -1]] };
  }
  function shoulderOf(p) { return add(p.hip, dir(p.t), 30.5); }
  function holdBar(p, x) { var s = shoulderOf(p); p.hands = [[x, s[1] + Math.sqrt(33.1 * 33.1 - (x - s[0]) * (x - s[0])), 1]]; return p; }
  EX['romanian-deadlift'] = { v: 'side', hot: ['hams', 'glutes'], ecc: 1, el: [-1], at: function (t) { return holdBar(hinge(t, 19.5, 71), mix(62.4, 59.4, t)); }, props: function (J) { return { f: K.plate(J.hand[0], 9) }; } };
  EX['romanian-deadlift-db'] = { use: 'romanian-deadlift', props: function (J) { return db(J.hand[0]); } };
  EX['romanian-deadlift-single'] = { v: 'side', hot: ['hams', 'glutes'], ecc: 1, el: [-1, -1],
    at: function (t) { var p = holdBar(hinge(t, 11.5, 80, 0.9), mix(58, 64.5, t)); p.feet.push(['fk', mix(96, 172, t), mix(104, 176, t), mix(20, 96, t)]); return p; },
    props: function (J) { return db(J.hand[0]); } };
  /* the bar lies on the upper back and the hands hold it there, elbows down */
  var RACKED = ['fkr', 205, 3, 0.75, 0.68];
  function onBack(J) { return add(add(J.sh, J.f2, -5.4), J.d2, -1.2); }
  EX['good-morning'] = { v: 'side', hot: ['hams', 'glutes', 'lowback'], ecc: 1, el: [1],
    at: function (t) { var p = hinge(t, 23, 64, 1.6); p.hands = [RACKED]; return p; }, props: function (J) { return { f: K.plate(onBack(J), 8.6) }; } };
  ILLO.hold = { hinge: hinge, racked: RACKED, onBack: onBack, board: board };
  EX['back-extension'] = { v: 'side', hot: ['lowback', 'glutes', 'hams'], el: [-1],
    a: { hip: [60, 68], t: 50, head: -14, hands: [['fkr', 158, 30, 0.8, 0.72]], feet: [[26.2, 100.8, -1, 46]] }, b: { hip: [60, 68], t: -43, head: 0, hands: [['fkr', 158, 30, 0.8, 0.72]] },
    props: function () { return { b: K.tube(62, 80, 74, G - 2, 3.2) + K.rail(16, 92) + K.tube(25, 104, 20, G - 2, 3) + K.pad(50, 82.4, 67, 68.2) + K.ball([21.4, 96.6], 3.8) }; } };
  EX['shrug'] = { v: 'front', mirror: true, hot: ['traps'],
    a: { hip: [60, 58.3], sy: 1, hands: [['fk', 97, 93]], feet: [[52.5, AN, 1]] }, b: { hip: [60, 58.3], sy: -4.2, hands: [['fk', 97, 93]] },
    props: function (J) { return { f: K.dbEnd(J.hand[0]) + K.dbEnd(J.hand[1]) }; } };
  EX['shrug-bar'] = { use: 'shrug', a: { hip: [60, 58.3], sy: 1, hands: [['fk', 92, 88]], feet: [[52.5, AN, 1]] }, b: { hip: [60, 58.3], sy: -4.2, hands: [['fk', 92, 88]] }, props: function (J) { return { f: K.barFront(J.hand[0], J.hand[1], 25, 11) }; } };
  /* from behind: the rope comes to the face, the elbows go high and wide, the hands end beside the ears */
  EX['face-pull'] = { v: 'back', mirror: true, under: 1, hot: ['rearDelts', 'traps'],
    at: function (t) { var h = slerp([-6.5, -3.5, 31.6], [7, -13.5, 4.5], smooth(0, 1, t)); return { hip: [60, 58.3], hands: [['z', h[0], h[1], h[2], 1, mix(0.35, -0.05, t), mix(0, -0.55, t)]], feet: [[52.5, AN, 1]] }; },
    props: function (J) { return { b: K.column(60, 4) + K.cable([60, 19], J.hand[0]) + K.cable([60, 19], J.hand[1]) + K.pulley([60, 19]), u: K.grip(J.hand[0]) + K.grip(J.hand[1]) }; } };

  /* ================= SHOULDERS ================= */
  /* from the collarbones to straight arms, the bar level all the way */
  EX['ohp'] = { v: 'front', mirror: true, z: 0.84, hot: ['delts', 'triceps'],
    at: function (t) { return { hip: [60, 58.3], sy: mix(0, -3, smooth(0.5, 1, t)), hands: [['z', 6, mix(1.6, -32.8, t), mix(5.6, 0.4, t), mix(0.6, 1, t), mix(1, 0.25, t), mix(0, -0.1, t)]], feet: [[52, AN, 1]] }; },
    props: function (J) { return { f: K.barFront(J.hand[0], J.hand[1], 17) }; } };
  function overhead(t) { return { hip: [60, 80], sy: mix(0, -2.6, smooth(0.5, 1, t)), hands: [['z', mix(10.4, 5.4, t), mix(-3, -32.7, t), 1, 1, mix(0.9, 0.2, t), 0]], feet: [SIT] }; }
  EX['ohp-db'] = { v: 'front', mirror: true, z: 0.88, seat: 1, hot: ['delts', 'triceps'], at: overhead,
    props: function (J) { return { b: stool(89).concat([rest(38, 74, 16)]), f: K.dbSide(J.hand[0], 0) + K.dbSide(J.hand[1], 0) }; } };
  EX['ohp-machine'] = { use: 'ohp-db', props: function (J) { var a = J.hand[0], b = J.hand[1]; return { b: stool(89).concat([rest(38, 74, 16), K.mast(26, 20), K.mast(94, 20), K.tube(26, 58, a[0] - 6, a[1], 2.8, 1), K.tube(94, 58, b[0] + 6, b[1], 2.8, -1), K.pulley([26, 58]), K.pulley([94, 58])]), f: K.bar(a[0] - 6, a[1], a[0] + 5, a[1], 3) + K.bar(b[0] - 5, b[1], b[0] + 6, b[1], 3) }; } };
  /* the palms start towards the face and turn out on the way up */
  EX['arnold-press'] = { v: 'front', mirror: true, z: 0.88, seat: 1, hot: ['delts', 'triceps'],
    at: function (t) { var k = smooth(0, 0.55, t); return { hip: [60, 80], sy: mix(0, -2.6, smooth(0.5, 1, t)), hands: [['z', D.rd([[0, -1.5], [0.5, 10], [1, 5.4]], t), D.rd([[0, 1], [0.4, -5], [1, -32.7]], t), D.rd([[0, 13], [0.5, 2], [1, 1]], t), mix(0.35, 1, k), mix(1, 0.4, t), mix(0.35, 0, k)]], feet: [SIT] }; },
    props: function (J) { return { b: stool(89).concat([rest(38, 74, 16)]), f: K.dbSide(J.hand[0], 0) + K.dbSide(J.hand[1], 0) }; } };
  EX['lateral-raise'] = { v: 'front', mirror: true, hot: ['sideDelts'],
    a: { hip: [60, 58.3], hands: [['fk', 98, 92]], feet: [[52.5, AN, 1]] }, b: { hip: [60, 58.3], hands: [['fk', 186, 178]] },
    props: function (J) { return { f: K.dbEnd(J.hand[0]) + K.dbEnd(J.hand[1]) }; } };
  /* sitting, the elbows bent and the pads on the outside of the arms: the elbows go up to shoulder height */
  EX['lateral-raise-machine'] = { v: 'front', mirror: true, seat: 1, hot: ['sideDelts'],
    at: function (t) { var q = mix(12, 88, t) * RAD, x = 17.5 * Math.sin(q), y = 17.5 * Math.cos(q); return { hip: [60, 80], hands: [['z', x - 1, y + 4.5 - 3 * t, 14.6, x, y, -4]], feet: [SIT] }; },
    props: function (J) {
      var P = J.el.map(function (e, i) { var s = J.so[i], k = i ? 1 : -1, d = unit(sub(e, s)), n = [d[1] * k, -d[0] * k]; return [add(add(s, d, 9), n, 6), add(add(s, d, 18), n, 6), add(add(s, d, 14), n, 9), add(s, [k, 0], -4)]; });
      return { b: stool(89).concat([rest(38, 74, 16)], P.map(function (p, i) { return K.tube(p[3][0], p[3][1], p[2][0], p[2][1], 2.6, i ? -1 : 1); })), f: P.map(function (p, i) { return K.pad(p[0][0], p[0][1], p[1][0], p[1][1], 4.6, i ? -1 : 1); }), hold: false };
    } };
  EX['cable-lateral-raise'] = { v: 'front', hot: ['sideDelts'], only: [1],
    a: { hip: [58, 58.3], hands: [[47.6, 57.6, 1], ['fk', 112, 106]], feet: [[51, AN, 1], [65, AN, -1]] }, b: { hip: [58, 58.3], hands: [[47.6, 57.6, 1], ['fk', -5, 2]] },
    props: function (J) { return { b: K.mast(12, 30) + K.pulley([14, 100]), f: K.cable([14, 100], J.hand[1]) + K.grip(J.hand[1]) }; } };
  EX['front-raise'] = { v: 'side', hot: ['frontDelts'], el: [-1],
    a: { hip: [52, 58.3], t: -89, hands: [['fk', 80, 75]], feet: [[53, AN, -1]] }, b: { hip: [52, 58.3], t: -92, hands: [['fk', -2, -7]] },
    props: function (J) { return db(J.hand[0]); } };
  EX['upright-row'] = { v: 'front', mirror: true, hot: ['delts', 'traps'],
    a: { hip: [60, 58.3], hands: [[47.6, 61.6, 1]], feet: [[52.5, AN, 1]] }, b: { hip: [60, 58.3], sy: -2, hands: [[47.6, 33.4, 1]] },
    props: function (J) { return { f: K.barFront(J.hand[0], J.hand[1], 13, 6) }; } };
  /* seen from behind the arms start in front of the chest, out of sight, and open to the sides */
  EX['reverse-pec-deck'] = { v: 'back', mirror: true, seat: 1, under: 1, hot: ['rearDelts', 'back'],
    at: function (t) { var q = mix(97, -4, t), R = 31, c = Math.cos(q * RAD), s = Math.sin(q * RAD); return { hip: [60, 84.6], hands: [['z', R * c, 2, R * s, s, 0.4, -c]], feet: [SIT] }; },
    props: function (J) { return { b: K.column(60, 12), l: stool(95, 113), m: J.hand.map(function (h) { return K.bar(h[0], h[1] - 9, h[0], h[1] + 7, 3.4, 1); }) }; } };
  /* bent over, seen from behind: the arms hang, then rise straight out to the sides */
  EX['reverse-fly'] = { v: 'back', mirror: true, under: 1, hot: ['rearDelts', 'back'],
    a: { hip: [60, 61.6], fs: 0.66, hands: [['fk', 94, 90]], feet: [['z', 3.6, 45, 5, 0.05, 0, 1]] }, b: { hip: [60, 61.6], fs: 0.66, hands: [['fk', 184, 177]] },
    props: function (J) { return { u: K.dbEnd(J.hand[0]) + K.dbEnd(J.hand[1]) }; } };
  EX['cable-rear-fly'] = { v: 'back', mirror: true, under: 1, hot: ['rearDelts', 'back'],
    at: function (t) { var q = mix(118, -4, t), R = 31.6, c = Math.cos(q * RAD), s = Math.sin(q * RAD); return { hip: [60, 58.3], hands: [['z', R * c, 1, R * s, s, 0.4, -c]], feet: [[52.5, AN, 1]] }; },
    props: function (J) { return { b: K.mast(6, 4) + K.mast(114, 4) + K.pulley([9, 24]) + K.pulley([111, 24]) + K.cable([111, 24], J.hand[0]) + K.cable([9, 24], J.hand[1]), u: K.grip(J.hand[0]) + K.grip(J.hand[1]) }; } };
})();
