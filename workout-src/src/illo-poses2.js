/* Poses, 2 of 4: arms, legs and core. The conventions are at the top of illo-poses.js. */
(function () {
  'use strict';
  var EX = ILLO.EX, U = ILLO._, K = ILLO.kit, D = ILLO.draw, H = ILLO.hold, SEAT = ILLO.sit, dir = U.dir, add = U.add, sub = U.sub, unit = U.unit, smooth = U.smooth, G = U.G, RAD = U.RAD, AN = 105.8;
  function mix(a, b, t) { return a + (b - a) * t; }
  function deg(v) { return Math.atan2(v[1], v[0]) / RAD; }
  function lower(J, i) { return deg(sub(J.hand[i || 0], J.el[i || 0])); }             /* the way a forearm points */
  function db(p) { return K.pair(K.dbEnd(p)); }
  /* a roller on the shin (side 1) or behind the ankle (side -1) */
  function roller(J, i, side) { var s = unit(sub(J.ankle[i], J.knee[i])); return K.ball(add(add(J.ankle[i], s, -2.6), [s[1] * J.face, -s[0] * J.face], 6 * side), 3.8); }

  /* ================= ARMS ================= */
  /* the upper arm stays at the side; only the forearm moves */
  EX['curl'] = { v: 'side', hot: ['biceps'], el: [-1],
    a: { hip: [52, 58.3], t: -90, hands: [['fk', 92, 84]], feet: [[53, AN, -1]] }, b: { hip: [52, 58.3], t: -91, hands: [['fk', 88, -60]] },
    props: function (J, t, ex) { var h = J.hand[0]; return ex.db ? db(h) : ex.ham ? K.pair(K.dbSide(h, lower(J) - 90)) : { f: K.plate(h, 7.4) }; } };
  EX['curl-db'] = { use: 'curl', db: 1 };
  EX['hammer-curl'] = { use: 'curl', ham: 1, hot: ['biceps', 'forearms'] };
  EX['curl-cable'] = { v: 'side', hot: ['biceps'], el: [-1],
    a: { hip: [58, 58.3], t: -91, hands: [['fk', 92, 78]], feet: [[59, AN, -1]] }, b: { hip: [58, 58.3], t: -92, hands: [['fk', 90, -58]] },
    props: function (J) { var h = J.hand[0]; return { b: K.stack(110) + K.pulley([104, 101]), f: K.cable([104, 101], h) + K.grip(h) }; } };
  /* facing away from the pulley, the arm behind the body all the way */
  EX['curl-cable-behind'] = { v: 'side', hot: ['biceps'], el: [-1, -1],
    a: { hip: [62, 58.3], t: -86, hands: [['fk', 122, 116], ['fk', 84, 70]], feet: [[58, AN, -1], [72, AN, -1]] }, b: { hip: [62, 58.3], t: -86, hands: [['fk', 112, -36], ['fk', 84, 70]] },
    props: function (J) { var h = J.hand[0]; return { b: K.stack(12) + K.pulley([18, 98]), f: K.cable([18, 98], h) + K.grip(h) }; } };
  EX['incline-db-curl'] = { v: 'side', hot: ['biceps'], el: [-1],
    a: { hip: [66, 86], t: 242, hands: [['fk', 94, 87]], feet: [[92, AN, -1]] }, b: { hip: [66, 86], t: 242, hands: [['fk', 91, -52]] },
    props: function (J) { var d = db(J.hand[0]); d.b = K.post(48, 74) + K.post(76, 96) + K.rail(48, 76) + K.backPad(J, -1, 12) + K.pad(62, 95, 82, 94); return d; } };
  EX['preacher-curl'] = { v: 'side', hot: ['biceps'], el: [-1],
    a: { hip: [36, 85], t: -70, hands: [['fk', 52, 46]], feet: [[62, AN, -1]] }, b: { hip: [36, 85], t: -70, hands: [['fk', 52, -78]] },
    props: function (J) { var s = J.sh, e = J.el[0]; return { b: K.rail(22, 82) + K.post(36, 96) + K.tube(57, 76, 77, G - 2, 3.2) + K.pad(26, 93.6, 46, 93.6), n: K.pad(s[0] + 0.5, s[1] + 8.3, e[0] + 5.8, e[1] + 7), f: K.plate(J.hand[0], 6) }; } };
  /* sitting, the elbow against the thigh */
  EX['concentration-curl'] = { v: 'side', hot: ['biceps'], el: [-1, -1],
    a: { hip: [36, 85], t: -52, head: 8, hands: [['fk', 84, 84], [66, 79.4, 1]], feet: [[62, AN, -1], [66, AN, -1]] }, b: { hip: [36, 85], t: -52, head: 8, hands: [['fk', 84, -66], [66, 79.4, 1]] },
    props: function (J) { return { b: K.bench(16, 50, 94.6), f: K.dbEnd(J.hand[0]) }; } };
  /* lying with the chest on an incline bench, the arms hanging straight down */
  EX['spider-curl'] = { v: 'side', hot: ['biceps'], el: [-1],
    a: { hip: [44, 70], t: -40, head: -16, hands: [['fk', 90, 86]], feet: [[14, 101.6, -1, 72]] }, b: { hip: [44, 70], t: -40, head: -16, hands: [['fk', 88, -58]] },
    props: function (J) { var a = add(J.hip, dir(-40), 5), b = add(J.hip, dir(-40), 26), f = dir(50), d = db(J.hand[0]); a = add(a, f, 8.6); b = add(b, f, 11.2); d.b = K.tube(68, 66, 82, G - 2, 3.2) + K.post(56, 74) + K.rail(44, 92) + K.pad(a[0], a[1], b[0], b[1]); return d; } };
  EX['triceps-pushdown'] = { v: 'side', hot: ['triceps'], el: [-1],
    a: { hip: [62, 58.3], t: -82, hands: [['fk', 97, -30]], feet: [[61, AN, -1]] }, b: { hip: [62, 58.3], t: -82, hands: [['fk', 97, 88]] },
    props: function (J) { var h = J.hand[0]; return { b: K.stack(108) + K.pulley([101, 8]) + K.cable([101, 8], h), f: K.grip(h, 2) }; } };
  /* one arm: the cable comes from the other side, high; the forearm sweeps down across the body */
  EX['triceps-cross-body'] = { v: 'front', hot: ['triceps'], only: [1], turn: -1, tri: 1.5,
    a: { hip: [62, 58.3], hands: [[51.6, 57.6, 1], ['fk', 86, 200]], feet: [[55, AN, 1], [69, AN, -1]] }, b: { hip: [62, 58.3], hands: [[51.6, 57.6, 1], ['fk', 84, 62]] },
    props: function (J) { return { b: K.mast(10, 4) + K.pulley([13, 10]), f: K.cable([13, 10], J.hand[1]) + K.grip(J.hand[1]) }; } };
  /* facing away from the pulley: the elbows stay by the ears, the forearms go from behind the head to straight */
  EX['overhead-triceps'] = { v: 'side', z: 0.9, hot: ['triceps'], el: [-1],
    a: { hip: [54, 59.4], t: -75, head: 14, hands: [['fk', -76, 146]], feet: [[43, AN, -1], [66, AN, -1]] }, b: { hip: [54, 59.4], t: -75, head: 14, hands: [['fk', -68, 290]] },
    props: function (J) { var h = J.hand[0]; return { b: K.stack(10) + K.pulley([16, 60]), f: K.cable([16, 60], h) + K.grip(h) }; } };
  EX['overhead-db-ext'] = { v: 'side', z: 0.86, hot: ['triceps'], el: [-1],
    a: { hip: [56, 58.3], t: -89, head: 13, hands: [['fk', -93, 138]], feet: [[57, AN, -1]] }, b: { hip: [56, 58.3], t: -89, head: 13, hands: [['fk', -90, 268]] },
    props: function (J) { return { f: K.dbSide(J.hand[0], lower(J)), hold: true }; } };
  EX['skullcrusher'] = { v: 'side', hot: ['triceps'], el: [-1],
    a: { hip: [78, 85], t: 180, hands: [['fk', 256, 158]], feet: [[102, AN, -1]] }, b: { hip: [78, 85], t: 180, hands: [['fk', 264, 261]] },
    props: function (J) { return { b: K.bench(30, 92, 94.6), f: K.plate(J.hand[0], 6) }; } };
  EX['kickback'] = { v: 'side', hot: ['triceps'], flat: [null, 0], el: [-1, -1],
    a: { hip: [40, 63], t: -15, head: -18, hands: [['fk', 170, 84], [72, 85.5, 1]], feet: [[34, AN, -1], [52, AN, -1]] }, b: { hip: [40, 63], t: -15, head: -18, hands: [['fk', 170, 171], [72, 85.5, 1]] },
    props: function (J) { return { b: K.bench(60, 104, 91.4), f: K.dbEnd(J.hand[0]) }; } };
  /* the forearm rests on the thigh and only the wrist moves */
  EX['wrist-curl'] = { v: 'side', hot: ['forearms'], el: [-1],
    a: { hip: [36, 85], t: -60, head: 14, hands: [['fk', 107, 9]], wr: [60], feet: [[60, AN, -1]] }, b: { hip: [36, 85], t: -60, head: 14, hands: [['fk', 107, 9]], wr: [-56] },
    props: function (J) { var d = db(J.hc[0]); d.b = K.bench(20, 52, 94.6); return d; } };

  /* ================= LEGS ================= */
  /* A squat from the floor up: the shin and the thigh fold, and the back leans just enough to keep the weight over the middle of the foot. */
  function squat(t, o) {
    var k = mix(0, o.shin || 31, t), h = mix(0, o.thigh || 95, t), A = [56, AN], kn = [A[0] + 23.5 * Math.sin(k * RAD), A[1] - 23.5 * Math.cos(k * RAD)], hip = [kn[0] - 24 * Math.sin(h * RAD), kn[1] - 24 * Math.cos(h * RAD)], a;
    if (o.over != null) a = -Math.acos(Math.max(-0.2, Math.min(0.98, (o.over - hip[0]) / 30.5))) / RAD; else a = mix(-88, o.back, t);
    return { hip: hip, t: a, head: mix(0, o.head == null ? -8 : o.head, t), feet: [[A[0], A[1], -1]] };
  }
  EX['squat'] = { v: 'side', hot: ['quads', 'glutes'], ecc: 1, still: 0.86, el: [1], at: function (t) { var p = squat(t, { over: 62.4 }); p.hands = [H.racked]; return p; },
    props: function (J, t, ex) { var c = H.onBack(J); return { b: ex.smith ? K.tube(c[0], 4, c[0], G - 2, 3.2) + K.rail(c[0] - 14, c[0] + 14) : '', f: K.plate(c, 9.6) }; } };
  EX['squat-smith'] = { use: 'squat', smith: 1 };
  var FRONT = ['fkr', 80, -86, 0.85, 0.56];
  EX['front-squat'] = { v: 'side', hot: ['quads', 'glutes'], ecc: 1, still: 0.86, el: [-1], at: function (t) { var p = squat(t, { over: 53.6, shin: 33, head: -4 }); p.hands = [FRONT]; return p; },
    props: function (J) { return { f: K.plate(add(add(J.sh, J.f2, 6.4), J.d2, 1.4), 8.8) }; } };
  /* one dumbbell upright against the chest */
  EX['goblet-squat'] = { v: 'side', hot: ['quads', 'glutes'], ecc: 1, still: 0.86, el: [-1], at: function (t) { var p = squat(t, { over: 55, shin: 33, head: -4 }); p.hands = [['fkr', 146, 40, 0.78, 0.74]]; return p; },
    props: function (J) { return { f: K.dbSide(add(add(J.hand[0], J.d2, -3.6), J.f2, 0.8), deg(J.d2)), hold: true }; } };
  var HACK = ['fkr', 128, 20, 0.8, 0.6];
  EX['hack-squat'] = { v: 'side', hot: ['quads', 'glutes'], ecc: 1, still: 0.86, el: [-1],
    a: { hip: [58, 55], t: 238, hands: [HACK], feet: [[93, 86.6, -1, -32]] }, b: { hip: [71, 75.8], t: 238, hands: [HACK] },
    props: function (J) { return { b: K.tube(77, G - 2, 14, 8, 3.1) + K.rail(54, 108) + K.tube(97, 90, 103, G - 2, 3.2) + K.tube(87.6, 94.8, 105, 84, 4.8) + K.backPad(J, -1, 8), n: shoulderPad(J, 0), f: shoulderPad(J, 1), hold: true }; } };
  /* the pad over the shoulder, and the handle in front of it */
  function shoulderPad(J, near) { var s = J.sh, u = J.d2, f = J.f2, a = add(add(s, u, 5.6), f, -7), b = add(add(s, u, 5.6), f, 5.4), h = J.hand[0], c = add(h, u, 4.6), d = add(h, u, -4.6); return near ? K.bar(d[0], d[1], c[0], c[1], 2.6, 1) + K.tube(b[0], b[1], c[0], c[1], 2, 1) + K.pad(a[0], a[1], b[0], b[1], 4.4, 1) : ''; }
  /* the sled runs on its rails; the hips stay on the seat */
  function sled(p, r, s) { var q = [p[0] + r, p[1] + r]; return K.tube(q[0] - 3.4, q[1] + 3.4, q[0] + 6.4, q[1] - 6.4, 4.2) + K.plate(add(p, [0.707, -0.707], 6.2), 6) + K.bar(q[0], q[1], p[0] - s, p[1] - s, 3.8); }
  function pressFrame(J) { return K.tube(58, 97.4, 107, 48.4, 2.9) + K.rail(34, 108) + K.tube(103, 53, 103, G - 2, 2.9) + K.backPad(J, -1, 8) + K.pad(51, 103.4, 61, 101.8); }
  EX['leg-press'] = { v: 'side', hot: ['quads', 'glutes'], el: [-1],
    a: { hip: [48, 92], t: 205, hands: [[46.4, 95.2, 1, 0.94, 0.94]], feet: [[61.3, 61.7, -1, -135]] }, b: { hip: [48, 92], t: 205, hands: [[46.4, 95.2, 1, 0.94, 0.94]], feet: [[71.6, 51.4, -1, -135]] },
    props: function (J) { return { b: pressFrame(J), n: sled(add(J.ankle[0], [0.707, -0.707], 3.6), 14.8, 8.5) }; } };
  EX['leg-press-single'] = { use: 'leg-press', a: { hip: [48, 92], t: 205, hands: [[46.4, 95.2, 1, 0.94, 0.94]], feet: [[61.3, 61.7, -1, -135], [72, AN, -1]] }, b: { hip: [48, 92], t: 205, hands: [[46.4, 95.2, 1, 0.94, 0.94]], feet: [[71.6, 51.4, -1, -135], [72, AN, -1]] } };
  /* only the ankles move: the balls of the feet push the sled */
  EX['leg-press-calf-raise'] = { v: 'side', hot: ['calves'], el: [-1], toe: -135,
    a: { hip: [48, 92], t: 205, hands: [[46.4, 95.2, 1, 0.94, 0.94]], feet: [[81.2, 58.8, -1, -154]] }, b: { hip: [48, 92], t: 205, hands: [[46.4, 95.2, 1, 0.94, 0.94]], feet: [[81.2, 58.8, -1, -104]] },
    props: function (J) { var x = dir(J.fd[0]), b = add(add(J.ankle[0], x, 6.9), [-x[1], x[0]], 3.3), k = ((b[0] - 78) * 0.707 - (b[1] - 53) * 0.707), p = add([78, 53], [0.707, -0.707], k + 0.6); return { b: pressFrame(J), n: sled(p, 9.4, 7) }; } };
  EX['leg-extension'] = { v: 'side', hot: ['quads'], el: [-1],
    a: { hip: [44, 77.6], t: 256, hands: [[43.4, 79.2, 1]], feet: [['fk', -2, 96, 10]] }, b: { hip: [44, 77.6], t: 256, hands: [[43.4, 79.2, 1]], feet: [['fk', -2, 3, -76]] },
    props: function (J) { var k = J.knee[0]; return { b: K.post(50, 90) + K.rail(34, 74) + K.tube(38, 60, 38, 88, 3) + K.pad(36, 86.2, 63, 86.2) + K.backPad(J, 0, 2) + K.tube(k[0], k[1] + 1.5, J.ankle[0][0], J.ankle[0][1], 1.8, 1) + K.pulley([k[0], k[1] + 1.5]), f: roller(J, 0, 1), hold: false }; } };
  EX['seated-leg-curl'] = { v: 'side', hot: ['hams'], el: [-1],
    a: { hip: [42, 73], t: -86, hands: [[59, 62.4, 1]], feet: [['fk', 1, 6, -74]] }, b: { hip: [42, 73], t: -86, hands: [[59, 62.4, 1]], feet: [['fk', 1, 112, 34]] },
    props: function (J) { return { b: K.post(44, 84) + K.rail(30, 72) + K.pad(32, 81.6, 58, 81.6) + K.backPad(J, 0, 2) + K.tube(J.knee[0][0], J.knee[0][1] + 1.5, J.ankle[0][0], J.ankle[0][1], 1.8, 1), f: roller(J, 0, -1) + K.pad(53, 65.6, 64, 65.8, 5), hold: true }; } };
  EX['lying-leg-curl'] = { v: 'side', face: -1, hot: ['hams'], el: [1],
    a: { hip: [60, 80], t: 182, hands: [[34, 95, -1, 0.8, 0.8]], feet: [['fk', 3, 2, 96]] }, b: { hip: [60, 80], t: 182, hands: [[34, 95, -1, 0.8, 0.8]], feet: [['fk', 3, -112, -22]] },
    props: function (J) { return { b: K.bench(18, 86, 89.6) + K.tube(34, 90, 34, 97, 2.4) + K.tube(J.knee[0][0], J.knee[0][1] + 1.5, J.ankle[0][0], J.ankle[0][1], 1.8, 1), f: roller(J, 0, -1), hold: false }; } };
  /* the back knee goes down to just above the floor, the front shin stays upright */
  EX['lunge'] = { v: 'side', hot: ['quads', 'glutes'], ecc: 1, still: 0.86, el: [-1],
    a: { hip: [52.4, 62.6], t: -88, hands: [['fk', 91, 88]], feet: [[70, AN, -1], [29, 100.8, -1, 66]] }, b: { hip: [49.4, 80.2], t: -87, hands: [['fk', 91, 88]], feet: [[70, AN, -1], [29, 100.8, -1, 74]] },
    props: function (J) { return db(J.hand[0]); } };
  /* one foot leaves the floor in an arc and lands: k 0 to 1, up says how high */
  function step(from, to, k, up) { var s = smooth(0, 1, k); return [mix(from[0], to[0], s), mix(from[1], to[1], s) - up * Math.sin(Math.PI * s)]; }
  EX['reverse-lunge'] = { v: 'side', hot: ['quads', 'glutes'], ecc: 1, still: 0.9, el: [-1],
    at: function (t) {
      var k = Math.min(1, t / 0.62), f = step([60, AN], [27, 100.8], k, 5), d = smooth(0.12, 1, t);
      return { hip: [mix(61, 48.4, smooth(0, 0.9, t)), mix(58.5, 80, d)], t: mix(-90, -85, d), hands: [['fk', 91, 88]], feet: [[63, AN, -1], [f[0], f[1], -1, mix(0, 73, smooth(0.1, 0.8, k))]] };
    }, props: function (J) { return db(J.hand[0]); } };
  EX['bulgarian-split-squat'] = { v: 'side', hot: ['quads', 'glutes'], ecc: 1, still: 0.86, el: [-1],
    a: { hip: [53, 61.4], t: -87, hands: [['fk', 91, 88]], feet: [[68, AN, -1], [25, 86.6, -1, 150]] }, b: { hip: [48.6, 80.6], t: -78, hands: [['fk', 91, 88]] },
    props: function (J) { var d = db(J.hand[0]); d.b = K.bench(6, 36, 93.4); return d; } };
  EX['step-up'] = { v: 'side', z: 0.86, hot: ['quads', 'glutes'], el: [-1],
    at: function (t) {
      return { hip: [D.rd([[0, 48.4], [0.35, 57], [1, 69.4]], t), D.rd([[0, 58.4], [0.35, 55.4], [1, 43.3]], t)], t: D.rd([[0, -84], [0.4, -74], [1, -90]], t), hands: [['fk', 91, 88]],
        feet: [[70, 90.6, -1], [D.rd([[0, 45], [0.3, 45.6], [0.62, 50], [0.86, 61], [1, 65.4]], t), D.rd([[0, AN], [0.3, 100.5], [0.62, 86.4], [0.86, 86.6], [1, 90.6]], t), -1, D.rd([[0, 0], [0.3, 40], [0.7, 24], [1, 0]], t)]] };
    }, props: function (J) { var d = db(J.hand[0]); d.b = K.box(58, 94, 42, 15.2); return d; } };
  /* the shoulders stay on the bench, the feet on the floor; at the top the shins stand upright and the body is level */
  EX['hip-thrust'] = { v: 'side', hot: ['glutes', 'hams'], still: 1, el: [-1],
    at: function (t) { var a = mix(33, 0, t), S = [32, 81.6], h = add(S, dir(a), 30.5), d1 = dir(a + 180), b = add(h, [-d1[1], d1[0]], 7.2); return { hip: h, t: 180 + a, head: 12 - a, hands: [[b[0] - 1, b[1], 1, 0.96, 0.96]], feet: [[86.6, AN, -1]] }; },
    props: function (J) { return { b: K.bench(8, 36, 90.4), f: K.plate(add(J.hip, J.f1, 7.2), 10) }; } };
  EX['hip-thrust-machine'] = { use: 'hip-thrust', props: function (J) { var c = add(J.hip, J.f1, 8.8), a = add(c, J.d1, 7), b = add(c, J.d1, -8); return { b: K.bench(8, 36, 90.4) + K.tube(104, 100, b[0], b[1], 2.9, -1) + K.rail(18, 110) + K.pulley([104, 100]), f: K.pad(a[0], a[1], b[0], b[1], 5.8, 1), hold: false }; } };
  EX['glute-bridge'] = { v: 'side', hot: ['glutes', 'hams'], still: 1, flat: [0], el: [-1],
    at: function (t) { var a = mix(0, 22.5, t), S = [29, 103]; return { hip: add(S, dir(-a), 30.5), t: 180 - a, head: a - 1, hands: [['fk', 3, 2]], feet: [[80, AN, -1]] }; } };
  /* the rope goes between the legs: the arms are behind the near leg until the hips come through */
  EX['pull-through'] = { v: 'side', hot: ['glutes', 'hams'], under: 1, el: [-1],
    at: function (t) { var p = H.hinge(1 - t, 17, 64), s = add(p.hip, dir(p.t), 30.5), h = [mix(46.6, 62.8, smooth(0.1, 0.95, t)), mix(76, 60.6, t)], v = sub(h, s), l = Math.hypot(v[0], v[1]); if (l > 33.2) h = add(s, v, 33.2 / l); p.hands = [[h[0], h[1], 1]]; return p; },
    props: function (J) { var h = J.hand[0]; return { b: K.stack(10) + K.pulley([16, 101]), n: K.cable([16, 101], h) + K.grip(h) }; } };
  /* the hips snap forward first, the arms and the bell float up after them */
  EX['kb-swing'] = { v: 'side', hot: ['glutes', 'hams'], under: 1, el: [-1], ms: [720, 60, 900, 60],
    at: function (t) { var p = H.hinge(1 - smooth(0, 0.78, t), 17, 63); p.hands = [['fk', mix(131, -4, t), mix(127, -7, t)]]; return p; },
    props: function (J) { return { n: K.bell(J.hand[0], lower(J) - 90) }; } };
  EX['glute-kickback'] = { v: 'side', hot: ['glutes'], el: [-1], flat: null,
    a: { hip: [50, 58.8], t: -72, hands: [[82, 44, 1]], feet: [['fk', 86, 96, 8], [51, AN, -1]] }, b: { hip: [50, 58.8], t: -66, hands: [[82, 44, 1]], feet: [['fk', 137, 140, 56], [51, AN, -1]] },
    props: function (J) { return { b: K.stack(102) + K.tube(100, 44, 80, 44, 3) + K.pulley([96, 102]) + K.cable([96, 102], J.ankle[0]) }; } };
  /* sitting, seen from the front: the knees open and close against the pads */
  function knees(w) { var s = Math.sin(w * RAD), c = Math.cos(w * RAD); return { hip: [60, 80], hands: [[46.4, 81.6, 1]], feet: [['z', 24 * s + 0.4, 24.4, 23.4 * c, s, -1, c]] }; }
  function kneePads(J, side) { return J.knee.map(function (k, i) { var s = (i ? 1 : -1) * side, x = k[0] + s * 6.6; return K.tube(60 + (i ? 7 : -7), 99, x, k[1] + 6, 2.6, i ? 1 : -1) + K.pad(x, k[1] - 5, x, k[1] + 5.6, 5, 1); }); }
  EX['hip-abduction'] = { v: 'front', mirror: true, seat: 1, armsLow: 1, hot: ['glutes'], at: function (t) { return knees(mix(4, 43, t)); },
    props: function (J) { return { b: SEAT.stool(89).concat([SEAT.rest(30, 74, 16)]), f: kneePads(J, 1), hold: false }; } };
  EX['hip-adduction'] = { v: 'front', mirror: true, seat: 1, armsLow: 1, still: 0.15, hot: ['adductors'], at: function (t) { return knees(mix(43, 9, t)); },
    props: function (J) { return { b: SEAT.stool(89).concat([SEAT.rest(30, 74, 16)]), f: kneePads(J, -1), hold: false }; } };
  /* the knees stay on the floor and the body leans forward in one line from knee to shoulder */
  EX['nordic'] = { v: 'side', hot: ['hams'], ecc: 1, el: [-1],
    at: function (t) { var a = mix(0, 58, t), k = [50, 104.8]; return { hip: add(k, dir(a - 90), 24), t: a - 90, hands: [['fkr', 158, 40, 0.92, 0.92]], feet: [['p', k[0], k[1], 26.6, 105, 180]] }; },
    props: function () { return { b: K.tube(28, 98, 22, G - 2, 3) + K.rail(12, 34), f: K.ball([29.4, 97.4], 3.8), hold: false }; } };
  /* on the balls of the feet: the heel drops under the edge, then rises as high as it goes; the knees stay straight */
  function calves(t, B, lo, hi) { var a = mix(lo, hi, t), x = dir(a), an = sub(sub(B, [x[0] * 6.9, x[1] * 6.9]), [-x[1] * 3, x[0] * 3]); return { an: an, a: a }; }
  EX['standing-calf-raise'] = { v: 'side', hot: ['calves'], still: 1, el: [-1], toe: 0,
    at: function (t) { var c = calves(t, [62, 101.4], -15, 44); return { hip: [c.an[0] + 0.4, c.an[1] - 47.5], t: -90, nk: 2.6, hands: [['fkr', 142, -2, 0.62, 0.62]], feet: [[c.an[0], c.an[1], -1, c.a]] }; },
    props: function (J) { var y = J.sh[1] - 5.9; return { b: K.mast(98, 6) + K.rail(48, 104) + K.tube(J.sh[0], y, 98, y, 2.8) + K.box(57.6, 101.8, 24, 7), t: K.pad(J.sh[0] - 5.2, y, J.sh[0] + 4.6, y, 4.8) }; } };
  EX['calf-raise-smith'] = { use: 'standing-calf-raise', el: [1], at: function (t) { var c = calves(t, [62, 101.4], -15, 44); return { hip: [c.an[0] + 1.4, c.an[1] - 47.5], t: -87, hands: [H.racked], feet: [[c.an[0], c.an[1], -1, c.a]] }; },
    props: function (J) { var c = H.onBack(J); return { b: K.tube(49.4, 0, 49.4, G - 2, 3.2) + K.rail(36, 84) + K.box(57.6, 101.8, 24, 7), f: K.plate(c, 9.6) }; } };
  EX['calf-raise-single'] = { v: 'side', z: 0.92, hot: ['calves'], still: 1, el: [-1, -1], toe: 0,
    at: function (t) { var c = calves(t, [62, 95.4], -15, 44); return { hip: [c.an[0] + 0.4, c.an[1] - 47.5], t: -90, hands: [['fk', 91, 88], [82.6, c.an[1] - 60, 1]], feet: [[c.an[0], c.an[1], -1, c.a], ['fk', 84, 158, 110]] }; },
    props: function (J) { return { b: K.box(57.6, 95.8, 26, 13.4) + K.tube(86, 26, 86, G - 2, 3.2), f: K.dbEnd(J.hand[0]) }; } };
  EX['seated-calf-raise'] = { v: 'side', hot: ['calves'], still: 1, el: [-1], toe: 0,
    at: function (t) { var c = calves(t, [72.6, 101.6], -13, 33), r = U.reach([40, 83], c.an, 24, 23.5, -1).j; return { hip: [40, 83], t: -88, hands: [[r[0] - 1.6, r[1] - 9.8, 1]], feet: [[c.an[0], c.an[1], -1, c.a]] }; },
    props: function (J) { var k = J.knee[0]; return { b: K.post(94, 60) + K.rail(28, 100) + K.post(40, 94) + K.pad(28, 91.6, 50, 91.6) + K.tube(k[0] + 3, k[1] - 7, 94, 72, 2.7) + K.box(68.6, 102, 18, 7), f: K.pad(k[0] - 7, k[1] - 7, k[0] + 4, k[1] - 7, 5.6), hold: true }; } };

  /* ================= CORE ================= */
  /* one straight line from the heels to the head, the elbows under the shoulders */
  EX['plank'] = { v: 'side', hot: ['abs'], el: [-1], a: { hip: [48.5, 93.7], t: -9.4, head: -4, hands: [['fk', 90, 1]], feet: [[1.8, 101.5, -1, 78]] } };
  /* on the edge of the lower foot and one forearm, facing us, the body one line */
  EX['side-plank'] = { v: 'front', hot: ['abs'], plus: ['obliques'], down: [[0.959, 0.284], [0.959, 0.284]],
    a: { hip: [61.2, 87.2], t: 196.5, pel: -73.5, hands: [['p', 29.2, 106, 36.4, 107], ['fk', -93, -91]], feet: [['fk', 16.5, 16.5], ['fk', 16.5, 16.5]] } };
  /* the arms crossed on the chest, so the neck stays free; the low back stays on the floor and the ribs come to the hips */
  var EARS = ['fkr', 152, 10, 0.86, 0.74];
  EX['crunch'] = { v: 'side', hot: ['abs'], still: 0.9, el: [-1],
    a: { hip: [61, 103], t: 180, curl: 0, bend: [9, 28], hands: [EARS], feet: [[92, AN, -1]] }, b: { hip: [61, 103], t: 182, curl: 40, bend: [9, 28], head: 6, hands: [EARS] } };
  EX['bicycle-crunch'] = { v: 'side', hot: ['abs'], plus: ['obliques'], period: 2600, still: 0.25, el: [-1],
    fn: function (t) { var s = Math.sin(t * 2 * Math.PI), k = 0.5 + 0.5 * s, e = 82 + 9 * s; return { hip: [60, 101.4], t: 188, curl: 38, bend: [9, 28], head: 4, hands: [['fkr', e, -64 + 7 * s, 0.76, 0.86]], feet: [['fk', mix(-14, -112, k), mix(-4, 26, k), mix(-84, -60, k)], ['fk', mix(-112, -14, k), mix(26, -4, k), mix(-60, -84, k)]] }; } };
  function rollUp(t, up) { return { t: up * smooth(0.2, 1, t), curl: 42 * smooth(0, 0.62, t) - 20 * smooth(0.55, 1, t), head: 8 * smooth(0, 0.4, t) }; }
  EX['sit-up'] = { v: 'side', hot: ['abs'], el: [-1], at: function (t) { var r = rollUp(t, 56); return { hip: [60, 103], t: 180 + r.t, curl: r.curl, head: r.head, hands: [EARS], feet: [[91, AN, -1]] }; } };
  EX['sit-up-decline'] = { v: 'side', hot: ['abs'], el: [-1],
    at: function (t) { var r = rollUp(t, 65); return { hip: [66, 76], t: 161 + r.t, curl: r.curl, head: r.head, hands: [EARS], feet: [['fk', -20, 74, 30]] }; },
    props: function (J) { var k = J.knee[0], a = J.ankle[0], d = dir(161), n = dir(71), p = add(add(J.hip, n, 9.4), d, -4), q = add(add(J.hip, n, 9.4), d, 46); return { b: K.post(34, 100) + K.post(78, 84) + K.rail(34, 102) + K.tube(98, 78, 98, G - 2, 3) + K.pad(p[0], p[1], q[0], q[1]) + K.ball([k[0] - 1, k[1] + 7.6], 3.6), f: K.ball([a[0] + 5.8, a[1] - 3], 3.6), hold: false }; } };
  EX['lying-leg-raise'] = { v: 'side', hot: ['abs'], still: 0.6, flat: [0], el: [-1],
    a: { hip: [50, 103], t: 180, hands: [['fk', 3, 2]], feet: [['fk', 2, 1, -84]] }, b: { hip: [50, 103], t: 180, hands: [['fk', 3, 2]], feet: [['fk', -86, -88, -172]] } };
  /* the knees stay bent and come over the chest until the hips leave the floor */
  EX['reverse-crunch'] = { v: 'side', hot: ['abs'], still: 1, flat: [0], el: [-1],
    at: function (t) { var k = smooth(0.35, 1, t), p = { t: 180 - 34 * k, curl: 34 * k, bend: [0, 20] }; p.hip = ILLO.hipFrom([27, 103], p); p.head = 0; p.hands = [['fk', 3, 2]]; p.feet = [['fk', mix(-64, -142, t), mix(22, -30, t), mix(-60, -112, t)]]; return p; } };
  /* hanging: the arms and the head stay, the straight legs come up to level */
  var BRACKET = function () { return K.tube(37, -6, 37, 119, 3.3) + K.tube(37, 7.4, 60, 7.4, 2.9) + K.tube(37, 20, 46, 7.4, 2.3); };
  EX['hanging-leg-raise'] = { v: 'side', z: 0.86, ground: false, hot: ['abs'], el: [-1],
    a: { hip: [60.6, 73.4], t: -89, curl: 0, head: 14, hands: [[60, 9, 1]], feet: [['fk', 90, 93, 20]] }, b: { hip: [62, 72], t: -101, curl: 14, head: 12, hands: [[60, 9, 1]], feet: [['fk', -6, -3, -86]] },
    props: function () { return { b: BRACKET(), f: K.grip([60, 8.2]) }; } };
  EX['toes-to-bar'] = { v: 'side', z: 0.86, ground: false, hot: ['abs'], el: [-1], still: 0.8,
    at: function (t) { var p = { t: mix(-89, -160, t), curl: mix(0, 40, t), hands: [[60, 9, 1]] }, a = mix(-2, 19.5, t) * RAD; p.head = mix(14, 14, t); p.hip = ILLO.hipFrom([60 - 33.2 * Math.sin(a), 9 + 33.2 * Math.cos(a)], p); p.feet = [['fk', mix(90, -103, t), mix(93, -100, t), mix(20, -136, t)]]; return p; },
    props: function () { return { b: BRACKET(), f: K.grip([60, 8.2]) }; } };
  /* on the forearm pads, back against the backrest, the knees come up past the hips */
  EX['knee-raise'] = { v: 'side', ground: true, z: 0.92, hot: ['abs'], el: [-1], still: 0.9,
    a: { hip: [50, 52], t: -90, curl: 0, hands: [['fk', 86, 4]], feet: [['fk', 90, 94, 24]] }, b: { hip: [51, 50.8], t: -100, curl: 12, hands: [['fk', 88, 4]], feet: [['fk', -12, 88, 34]] },
    props: function (J) { var e = J.el[0]; return { b: K.tube(36, 6, 36, G - 2, 4) + K.rail(24, 78) + K.pad(40.6, 18, 40.6, 48, 6.4), n: K.tube(36, e[1] + 6.4, e[0] - 3, e[1] + 6.4, 2.8) + K.pad(e[0] - 3, e[1] + 6, e[0] + 12, e[1] + 6, 5), f: K.bar(e[0] + 15.6, e[1] - 5, e[0] + 15.6, e[1] + 6, 2.8, 1), hold: true }; } };
  /* kneeling under the pulley: the hips stay, the back rounds and takes the elbows to the thighs */
  EX['cable-crunch'] = { v: 'side', hot: ['abs'], still: 0.8, el: [-1],
    a: { hip: [54, 81], t: -78, curl: 6, bend: [3, 28], head: 6, hands: [['fkr', 48, -72, 0.72, 0.62]], feet: [['p', 57.4, 104.8, 34, 105, 180]] }, b: { hip: [53, 81], t: -58, curl: 82, bend: [3, 28], head: 10, hands: [['fkr', 48, -72, 0.72, 0.62]], feet: [['p', 57.4, 104.8, 34, 105, 180]] },
    props: function (J) { return { b: K.stack(110) + K.pulley([97, 8]) + K.tube(97, 5, 106, 5, 3), f: K.cable([97, 8], J.hand[0]) + K.grip(J.hand[0]) }; } };
  EX['machine-crunch'] = { v: 'side', hot: ['abs'], still: 0.8, el: [-1],
    a: { hip: [44, 84], t: -94, curl: 2, bend: [3, 27], hands: [['fkr', 72, -40, 0.72, 0.72]], feet: [[70, 100.6, -1, 4]] }, b: { hip: [44, 84], t: -80, curl: 50, bend: [3, 27], head: 6, hands: [['fkr', 72, -40, 0.72, 0.72]] },
    props: function (J) { var h = J.hand[0], a = J.ankle[0]; return { b: K.tube(24, 14, 24, G - 2, 4) + K.rail(14, 84) + K.tube(24, 60, 32, 60, 2.8) + K.pad(34.6, 52, 35.6, 80, 6.2) + K.post(46, 94) + K.pad(34, 92.8, 58, 92.8) + K.tube(76, 88, 76, G - 2, 2.8) + K.tube(24, 20, h[0] - 1, h[1] - 3, 2.8, 1) + K.pulley([24, 20]), f: K.grip(h, 2.2) + K.ball([a[0] + 5.6, a[1] - 5.4], 3.6) }; } };
  /* the knees stay put and the arms stay straight: the wheel rolls out as the hips and the shoulders open */
  EX['ab-wheel-rollout'] = { v: 'side', hot: ['abs'], ecc: 1, still: 0.75, el: [-1],
    at: function (t) { var k = [34, 104.8], h = add(k, dir(mix(-98, -38, t)), 24), a = mix(-23, -3, t), s = add(h, dir(a), 30.5), y = 101 - s[1]; return { hip: h, t: a, curl: 0, head: mix(4, -10, t), hands: [[s[0] + Math.sqrt(33.1 * 33.1 - y * y), 101, 1]], feet: [['p', k[0], k[1], 10.6, 105, 180]] }; },
    props: function (J) { var h = J.hand[0]; return { n: K.plate([h[0], 101.4], 7), f: K.grip(h, 1.6) }; } };
  /* two hands on one thing in front of a figure seen from the front: at x, y in the picture and z in front of the body, each arm from its own shoulder */
  function both(p, x, y, z, gap, pole) {
    var a = p.t * RAD, q = (p.tw || 0) * RAD, s = [p.hip[0] + 30.5 * Math.cos(a) * (p.fs || 1), p.hip[1] + 30.5 * Math.sin(a) * (p.fs || 1)];
    p.hands = [-1, 1].map(function (k) { var ox = s[0] - Math.sin(a) * k * U.SW * Math.cos(q), oy = s[1] + Math.cos(a) * k * U.SW * Math.cos(q) + 1 - k * U.SW * Math.sin(q) * U.DEPTH, d = z + k * U.SW * Math.sin(q); return ['z', k * (x + k * gap - ox), y - oy - U.DEPTH * d, d, pole[0], pole[1], pole[2]]; });
    return p;
  }
  /* sitting on the floor and leaning back: the trunk turns and takes the weight from hip to hip */
  EX['russian-twist'] = { v: 'front', seat: 1, ms: [1150, 180, 1150, 180], hot: ['abs'], plus: ['obliques'], still: 0.92,
    at: function (t) {
      var w = mix(-1, 1, t);
      return both({ hip: [60, 100.6], t: -90, fs: 0.92, tw: 36 * w, tp: 0, feet: [['p', 47.6, 86, 51.4, 109.2], ['p', 72.4, 86, 68.6, 109.2]] }, 60 + 24.4 * Math.sin(w * 1.15), 82.6 + 7.4 * w * w, 22 - 17 * w * w, 2.6, [1, 0.8, -0.2]);
    }, props: function (J) { var a = J.hand[0], b = J.hand[1]; return { f: K.plate([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 7.2), hold: false }; } };
  /* from high on one side to the hip on the other: the arms stay long, the trunk turns with them */
  EX['woodchop'] = { v: 'front', hot: ['abs'], plus: ['obliques'], still: 0.8,
    at: function (t) {
      var u = 2 * t - 1;
      return both({ hip: [mix(59, 61, t), 58.8], t: mix(-93, -87, t), tw: mix(-38, 38, t), tp: mix(-12, 12, t), feet: [[49, AN, 1], [71, AN, -1]] }, 58.6 + 18.2 * u, 35.4 + 22.4 * u, 27 - 14 * u * u, 1.6, [1, 0.5, -0.2]);
    }, props: function (J) { var a = J.hand[0], b = J.hand[1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return { b: K.mast(8, 4) + K.pulley([11, 9]), f: K.cable([11, 9], m) + K.grip(m) }; } };

  /* ================= YOUR OWN EXERCISES: a standing figure with its muscle group marked ================= */
  function gen(v, hot) { return { v: v, mirror: true, hot: hot, a: { hip: [60, 58.3], hands: [['fk', 100, 95]], feet: [[52.5, AN, 1]] } }; }
  EX['m-chest'] = gen('front', ['chest']); EX['m-back'] = gen('back', ['back']); EX['m-shoulders'] = gen('front', ['delts']);
  EX['m-biceps'] = gen('front', ['biceps']); EX['m-triceps'] = gen('back', ['triceps']); EX['m-forearms'] = gen('front', ['forearms']);
  EX['m-quads'] = gen('front', ['quads']); EX['m-hamstrings'] = gen('back', ['hams']); EX['m-glutes'] = gen('back', ['glutes']);
  EX['m-calves'] = gen('back', ['calves']); EX['m-core'] = gen('front', ['abs']); EX['m-cardio'] = { use: 'run' };
})();
