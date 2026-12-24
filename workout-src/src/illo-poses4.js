/* Poses, 4 of 4: the warm-up moves and the stretches (the Mobility list). A warm-up move goes there and back; a stretch is one held pose. */
(function () {
  'use strict';
  var EX = ILLO.EX, U = ILLO._, K = ILLO.kit, D = ILLO.draw, H = ILLO.hold, dir = U.dir, add = U.add, smooth = U.smooth, G = U.G, RAD = U.RAD, AN = 105.8, KN = 104.8;
  function mix(a, b, t) { return a + (b - a) * t; }
  function wall(x) { return K.tube(x, 4, x, G - 1.4, 3.7); }
  function stand(x, y) { return K.post(x, y) + K.rail(x - 8, x + 8); }
  /* on all fours: thighs upright, straight arms under the shoulders, hands flat */
  function shins(kx) { return ['p', kx, KN, kx - 23.4, 105, 180]; }
  var HAND = 106.5, ARM = 31.1;
  /* the trunk between two places that do not move: a knee or an ankle, l from the hips, and the shoulders at S */
  function between(A, l, S, p) { var v = ILLO.hipFrom([0, 0], { t: 0, curl: p.curl || 0, bend: p.bend }), r = U.reach(A, S, l, Math.hypot(v[0], v[1]), -1); p.hip = r.j; p.t = (Math.atan2(S[1] - r.j[1], S[0] - r.j[0]) - Math.atan2(-v[1], -v[0])) / RAD; return p; }
  function allFours(kx, lean) { var hip = add([kx, KN], dir(-90 + (lean || 0)), 24); return hip; }

  /* ================= WARM-UP MOVES ================= */
  /* seen from the side: full circles, one arm half a turn after the other */
  EX['mob-arm-circles'] = { v: 'side', hot: ['delts'], period: 2600, still: 0.66, z: 0.86, el: [-1, -1],
    fn: function (t) { var a = 90 - 360 * t; return { hip: [58, 58.3], t: -90, hands: [['fk', a, a - 6], ['fk', a + 180, a + 174]], feet: [[58.6, AN, -1]] }; } };
  EX['mob-band-pull-apart'] = { v: 'back', mirror: true, under: 1, hot: ['rearDelts', 'back'],
    at: function (t) { var q = mix(88, 2, t), R = 32.8, c = Math.cos(q * RAD), s = Math.sin(q * RAD); return { hip: [60, 58.3], hands: [['z', R * c, 1.4, R * s, s, 0.3, -c]], feet: [[52.5, AN, 1]] }; },
    props: function (J) { var a = J.hand[0], b = J.hand[1]; return { b: K.bar(a[0], a[1], b[0], b[1], 1.8) }; } };
  EX['mob-wall-slide'] = { v: 'front', mirror: true, z: 0.86, hot: ['delts'], ground: true,
    a: { hip: [60, 58.3], hands: [['fk', 172, 268]], feet: [[52.5, AN, 1]] }, b: { hip: [60, 58.3], sy: -2.4, hands: [['fk', 246, 264]] },
    props: function () { return { b: '<rect class="il-gt" x="14" y="-9" width="92" height="118.2" rx="2.5"/>' }; } };
  /* the arms stay straight: only the chest sinks between the shoulders and is pushed up again */
  EX['mob-scap-push-up'] = { v: 'side', hot: ['chest', 'delts'], ecc: 1, still: 0, flat: [0], el: [-1],
    at: function (t) { var A = [7.5, 101.5], s = mix(1.9, -2.7, t), b = H.board(A, mix(74.4, 78.6, t)), S = add(b.sh, [Math.sin(b.a * RAD), Math.cos(b.a * RAD)], s); return { hip: b.hip, t: -b.a, head: -8, sx: s, hands: [[S[0] - 1 - (S[0] - 81.4), HAND, 1]], feet: [[A[0], A[1], -1, 78]] }; } };
  /* the arms stay straight here too: the shoulders come down from the ears and lift the body */
  EX['mob-scap-pull-up'] = { v: 'back', mirror: true, ground: false, hot: ['back'],
    at: function (t) { var sy = mix(-4.4, 2, t), y = 44.9 - 1 - sy + 30.5; return { hip: [60, y], sy: sy, hands: [[42.5, 12.4, -1]], feet: [[56, y + 33.2, 1, 0, 1, 0.42]] }; },
    props: function () { return { b: K.tube(30, 10, 30, 0, 3) + K.tube(90, 10, 90, 0, 3), f: K.bar(24, 11, 96, 11, 3.1) }; } };
  /* the near arm swings from the ceiling, past us, and through under the other one */
  EX['mob-thread-needle'] = { v: 'side', ms: [2100, 450, 2100, 450], hot: ['back'], still: 0, flat: [null, 0], el: [-1, -1],
    at: function (t) {
      var hip = allFours(40), a = mix(-11, 2, smooth(0.45, 1, t)), s = add(hip, dir(a), 30.5), p = [[0, [1.5, -33]], [0.28, [-8, -20]], [0.5, [-10.5, 4]], [0.76, [-5, 21]], [1, [-9, 25.4]]], x = D.rd(p.map(function (q) { return [q[0], q[1][0]]; }), t), y = D.rd(p.map(function (q) { return [q[0], q[1][1]]; }), t), L = Math.hypot(x, y), k = Math.min(1, L / 33.2);
      return { hip: hip, t: a, head: mix(-10, 20, smooth(0.3, 1, t)), hands: [[s[0] + x, s[1] + y, 1, k, k], [71.4, HAND, 1]], feet: [shins(40)] };
    } };
  EX['mob-cat-cow'] = { v: 'side', ms: [1900, 350, 1900, 350], hot: ['abs', 'lowback'], flat: [0], el: [-1],
    at: function (t) { var p = between([40, KN], 24, [70.4, HAND - 31], { curl: mix(62, -36, t), bend: [0, 30], head: mix(38, -26, t) }); p.hands = [[70, HAND, 1]]; p.feet = [shins(40)]; return p; } };
  EX['mob-leg-swing-fb'] = { v: 'side', ms: [1050, 30, 1050, 30], hot: ['hams', 'glutes'], el: [-1],
    at: function (t) { var a = mix(124, 20, t), k = 9 * Math.sin(Math.PI * t); return { hip: [54, 58.3], t: mix(-86, -94, t), hands: [[81, 44, 1]], feet: [['fk', a - k * 0.4, a + 3 + k, a - 78 + 14 * Math.sin(Math.PI * t)], [54, AN, -1]] }; },
    props: function () { return { b: stand(84, 38) }; } };
  EX['mob-leg-swing-side'] = { v: 'front', fore: 0, ms: [1050, 30, 1050, 30], hot: ['adductors', 'glutes'], only: [0],
    at: function (t) { var a = mix(71, 138, t), l = mix(1, -4, t); return { hip: [60 + l * 0.3, 58.3], t: -90 + l, hands: [['fk', 106, 98], ['fk', 28, 10]], feet: [['fk', a, a + 1], [66.4, AN, -1]] }; },
    props: function (J) { return { b: stand(J.hand[1][0] > 0 ? 101 : 101, 40) }; } };
  EX['mob-paused-squat'] = { v: 'side', hot: ['quads', 'glutes'], ecc: 1, still: 1, el: [-1],
    at: function (t) { var k = 33 * t, h = 99 * t, A = [56, AN], kn = [A[0] + 23.5 * Math.sin(k * RAD), A[1] - 23.5 * Math.cos(k * RAD)]; return { hip: [kn[0] - 24 * Math.sin(h * RAD), kn[1] - 24 * Math.cos(h * RAD)], t: mix(-89, -58, smooth(0, 0.8, t)), head: mix(0, -10, t), hands: [['fk', mix(82, 4, t), mix(74, 0, t)]], feet: [[A[0], A[1], -1]] }; } };
  /* both hands down inside the front foot, then the near arm opens to the ceiling and the trunk turns with it */
  EX['mob-lunge-rotation'] = { v: 'side', ms: [1900, 450, 1900, 450], hot: ['glutes', 'quads'], still: 1, flat: [null, 0], el: [-1, -1],
    at: function (t) {
      var s = [77, 75.2], p = [[0, [-4, 31]], [0.3, [-13, 19]], [0.55, [-12, -5]], [0.8, [-3, -25]], [1, [2, -33]]], x = D.rd(p.map(function (q) { return [q[0], q[1][0]]; }), t), y = D.rd(p.map(function (q) { return [q[0], q[1][1]]; }), t), k = Math.min(1, Math.hypot(x, y) / 33.2), a = -27;
      return { hip: add(s, dir(a), -30.5), t: a, head: mix(-6, -24, t), hands: [[s[0] + x, s[1] + y, 1, k, k], [81.4, HAND, 1]], feet: [[71, AN, -1], [4.4, 101.4, -1, 74]] };
    } };
  EX['mob-hip-hinge'] = { v: 'side', hot: ['hams', 'glutes'], ecc: 1, still: 1, el: [-1],
    at: function (t) { var p = H.hinge(t, 19.5, 70), f = dir(p.t + 90); var h = add(add(p.hip, dir(p.t), 6.4), f, 3.2); p.hands = [[h[0], h[1], 1, 0.84, 0.76]]; return p; } };
  EX['mob-reverse-lunge'] = { use: 'reverse-lunge', props: null };
  EX['mob-ankle-rock'] = { v: 'side', hot: ['calves'], still: 1, el: [-1], flat: [-90],
    a: { hip: [55, 59.9], t: -88, hands: [[86.4, 40, 1]], feet: [[70, AN, -1], [36, 104.6, -1, 10]] }, b: { hip: [65.6, 66.4], t: -86, hands: [[86.4, 40, 1]], feet: [[70, AN, -1], [38, 102.6, -1, 38]] },
    props: function () { return { b: wall(90.6) }; } };
  /* the heels stay wide on the floor while the knees go up and fall to the other side */
  EX['mob-hip-9090'] = { v: 'front', ms: [1700, 350, 1700, 350], hot: ['glutes'], flat: [0, 0], still: 0,
    at: function (t) {
      function k(T) { return [D.rd(T.map(function (q) { return [q[0], q[1]]; }), t), D.rd(T.map(function (q) { return [q[0], q[2]]; }), t)]; }
      var l = k([[0, 34, 100.4], [0.25, 35.5, 87], [0.5, 41, 80.4], [0.75, 50, 88], [1, 57, 101]]), r = k([[0, 63, 101], [0.25, 70, 88], [0.5, 79, 80.4], [0.75, 84.5, 87], [1, 86, 100.4]]);
      return { hip: [60, 96.4], pel: 0, t: mix(-93, -87, t), hands: [['p', 38.5, 84, 35.6, 102], ['p', 81.5, 84, 84.4, 102]], feet: [['p', l[0], l[1], 37 - 2 * Math.cos(Math.PI * t), 106], ['p', r[0], r[1], 83 - 2 * Math.cos(Math.PI * t), 106]] };
    } };
  /* the opposite arm and leg go down together, just above the floor, the low back stays on it */
  EX['mob-dead-bug'] = { v: 'side', z: 0.88, hot: ['abs'], period: 4600, still: 0.25, el: [-1, -1],
    fn: function (t) { var a = Math.max(0, Math.sin(t * 2 * Math.PI)), b = Math.max(0, -Math.sin(t * 2 * Math.PI)), k = smooth(0, 1, a), q = smooth(0, 1, b); return { hip: [70, 103], t: 180, hands: [['fk', mix(-92, -170, k), mix(-92, -174, k)], ['fk', mix(-86, -170, q), mix(-88, -174, q)]], feet: [['fk', mix(-90, -10, q), mix(0, -5, q), mix(-88, -84, q)], ['fk', mix(-86, -10, k), mix(3, -5, k), mix(-86, -84, k)]] }; } };
  EX['mob-wrist-rocks'] = { v: 'side', hot: ['forearms'], flat: [0], el: [-1], still: 1,
    at: function (t) { var l = mix(-9, 17, t), hip = allFours(42, l), s = [73 + mix(-6, 9, t), 0]; s[1] = HAND - Math.sqrt(ARM * ARM - (s[0] - 73) * (s[0] - 73)); var v = [s[0] - hip[0], s[1] - hip[1]], d = Math.hypot(v[0], v[1]); return { hip: add(s, v, -30.5 / d), t: Math.atan2(v[1], v[0]) / RAD, head: -8, hands: [[73, HAND, 1]], feet: [shins(42)] }; } };
  /* hands walk out from the feet to a plank, one after the other; legs and arms stay straight */
  EX['mob-inchworm'] = { v: 'side', ms: [4600, 500, 4600, 500], hot: ['hams', 'abs'], flat: [0, 0], still: 0.35, el: [-1, -1],
    at: function (t) {
      /* seven steps, the near hand first; every step passes the other hand, the last one brings them level */
      var N = 7, u = t * N, h, m, i = Math.min(N - 1, Math.floor(u)), f = smooth(0.06, 0.94, u - i), X = [46, 89.4], st = (X[1] - X[0]) / (N - 1);
      function hx(j) { var mov = i % 2 === j, q = i - (mov ? 2 : 1), a = X[0] + st * (q < 0 ? 0 : Math.min(N - 1, q + 1)); return mov ? [mix(a, X[0] + st * Math.min(N - 1, i + 1), f), HAND - 3.4 * Math.sin(Math.PI * f)] : [a, HAND]; }
      var heel = 78 * smooth(0.35, 1, t), ball = [15.4, 108.8], c = Math.cos(heel * RAD), s = Math.sin(heel * RAD), A = [ball[0] - 6.9 * c + 3 * s, ball[1] - 6.9 * s - 3 * c];
      h = [hx(0), hx(1)]; m = (h[1][0] - h[0][0]) / 2;                         /* the shoulders over the middle of the hands, as high as straight arms let them */
      return between(A, 47.4, [(h[0][0] + h[1][0]) / 2 - 1.5 * (1 - t), HAND - Math.sqrt(31 * 31 - m * m)], { head: mix(10, -6, t), hands: [h[0].concat([1]), h[1].concat([1])], feet: [[A[0], A[1], -1, heel]] });
    } };

  /* ================= STRETCHES ================= */
  EX['mob-doorway-chest'] = { v: 'front', hot: ['chest', 'frontDelts'], only: [0],
    a: { hip: [62, 58.3], tw: 16, hands: [['fk', 182, 268], ['fk', 80, 84]], feet: [[54.5, AN, 1], [69.5, AN, -1]] }, props: function (J) { return { b: wall(J.hand[0][0] - 4.4) }; } };
  EX['mob-bench-lat'] = { v: 'side', hot: ['back', 'triceps'], el: [-1],
    a: { hip: [41, 80.8], t: 1, head: 30, hands: [['fk', -9, -118]], feet: [shins(41)] }, props: function () { return { b: K.bench(84, 112, 79.4) }; } };
  EX['mob-cross-body'] = { v: 'front', hook: 1, hot: ['rearDelts', 'sideDelts'], only: [0],
    a: { hip: [60, 58.3], hands: [['fk', 6, 3], [66, 33.6, -1]], feet: [[52.5, AN, 1], [67.5, AN, -1]] } };
  EX['mob-neck-side'] = { v: 'front', hot: ['traps'], only: [0],
    a: { hip: [60, 58.3], head: 26, sy: 1.4, hands: [['fk', 106, 100], ['fk', 82, 86]], feet: [[52.5, AN, 1], [67.5, AN, -1]] } };
  EX['mob-biceps-wall'] = { v: 'front', hot: ['biceps', 'frontDelts'], only: [0],
    a: { hip: [62, 58.3], tw: 14, hands: [['fk', 181, 180], ['fk', 80, 84]], feet: [[54.5, AN, 1], [69.5, AN, -1]] }, props: function (J) { return { b: wall(J.hand[0][0] - 3.6) }; } };
  EX['mob-overhead-triceps'] = { v: 'back', hot: ['triceps'], only: [0], z: 0.94,
    a: { hip: [60, 58.3], sy: -1, hands: [['fk', 264, 64], ['fk', 250, 178, 0.92, 0.9]], feet: [[52.5, AN, 1], [67.5, AN, -1]] } };
  EX['mob-wrist-stretch'] = { v: 'side', hot: ['forearms'], el: [-1, -1],
    a: { hip: [46, 58.3], t: -90, hands: [['fk', 5, 1], [77.8, 24.2, 1]], wr: [-74, 0], feet: [[47, AN, -1]] } };
  EX['mob-standing-quad'] = { v: 'side', hot: ['quads'], el: [-1, -1],
    a: { hip: [52, 58.3], t: -90, hands: [[39.4, 60, -1], [80, 46, 1]], feet: [['fk', 98, 246, 160], [52, AN, -1]] }, props: function () { return { b: stand(83, 38) }; } };
  EX['mob-hamstring-bench'] = { v: 'side', hot: ['hams'], el: [-1],
    a: { hip: [42, 58.3], t: -46, head: -8, hands: [[73.4, 66, 1]], feet: [[84, 80.6, -1, -74], [42, AN, -1]] }, props: function () { return { b: K.bench(72, 104, 86.6) }; } };
  /* one ankle on the other knee: the near thigh points at us, the shin lies across */
  EX['mob-figure-four'] = { v: 'side', hot: ['glutes'], el: [-1],
    a: { hip: [42, 82], t: -50, head: -10, hands: [[68.6, 76.4, 1]], feet: [['p', 54, 85.6, 68, 77.6, 20], [67, AN, -1]] }, props: function () { return { b: K.bench(22, 58, 91.6) }; } };
  EX['mob-butterfly'] = { v: 'front', mirror: true, inner: 1, hot: ['adductors'],
    a: { hip: [60, 94], fs: 0.94, hands: [['p', 40.6, 82, 53.4, 99.4]], feet: [['p', 35.6, 100, 56.4, 105]] } };
  EX['mob-step-calf'] = { v: 'side', hot: ['calves'], el: [-1], toe: 0,
    a: { hip: [54.6, 56.6], t: -90, hands: [[78, 44, 1]], feet: [[55.2, 104, -1, -24]] }, props: function () { return { b: K.tube(82, 36, 82, G - 2, 3.2) + K.box(57.6, 101.8, 32, 7) }; } };
  EX['mob-cobra'] = { v: 'side', hot: ['abs'], flat: [0], el: [-1],
    a: { hip: [58, 103.4], t: -8, curl: -62, bend: [2, 24], head: -6, hands: [[81.6, HAND, 1]], feet: [['p', 34, 104.6, 10.6, 105.4, 176]] } };
  EX['mob-childs-pose'] = { v: 'side', hot: ['back', 'lowback'], flat: [0], el: [-1],
    a: { hip: [31, 90.6], t: 6, curl: 16, bend: [0, 26], head: 3, hands: [[91, HAND, 1]], feet: [['p', 51.6, 102.6, 28.4, 105.4, 180]] } };
  EX['mob-back-clasp'] = { v: 'side', hot: ['chest', 'frontDelts'], el: [-1, -1],
    a: { hip: [57, 58.3], t: -86, head: -8, sx: -1.6, hands: [['fk', 136, 133], ['fk', 132, 129]], feet: [[57, AN, -1]] } };
  EX['mob-down-dog'] = { v: 'side', hot: ['hams', 'calves', 'back'], flat: [0], el: [-1],
    a: { hip: [38.6, 64], t: 42, head: 8, hands: [[84.4, HAND, 1]], feet: [[16, AN, -1]] } };
  EX['mob-forward-fold'] = { v: 'side', hot: ['hams', 'lowback'], el: [-1],
    a: { hip: [34, 103], t: -48, curl: 34, bend: [0, 28], head: 10, hands: [[84, 95, 1]], feet: [['fk', 1, 0, -82]] } };
  /* the elbows press the knees apart, the heels stay down */
  EX['mob-deep-squat'] = { v: 'front', mirror: true, inner: 1, hot: ['adductors'],
    a: { hip: [60, 88], fs: 0.94, hands: [['p', 47.6, 78, 57.4, 71.6]], feet: [['p', 38.6, 82.4, 43.6, 106]] } };
  EX['mob-low-lunge'] = { v: 'side', hot: ['quads', 'abs'], el: [-1, -1],
    a: { hip: [50, 84.4], t: -92, head: 8, hands: [['fk', -88, -92], [71.4, 77, 1]], feet: [['p', 37.4, KN, 14, 105, 180], [77, AN, -1]] } };
  /* on the back, seen from above: the shoulders stay flat, the hips roll over, one knee crosses to the floor on the other side and a hand keeps it there;
     the arm on its own side lies out wide, the eyes after it */
  EX['mob-lying-twist'] = { v: 'front', ground: false, hot: ['glutes', 'lowback'], only: [0], over: 0, down: [[-1, 0]], el: [-1, 1],
    a: { hip: [57, 60], t: 0, pel: 90, tw: 0, tp: 62, head: -10, hands: [['fk', -94, -91], [62.6, 81.4, -1]], feet: [['p', 59.4, 81.9, 36.2, 84.8, 138], ['fk', 180, 180]] } };
})();
