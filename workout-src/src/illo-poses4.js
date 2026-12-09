/* Figures for the warm-up moves and stretches (the Mobility list). Same engine and conventions as the other pose files:
   a 120 x 120 box, ground at y = 109. A warm-up move swings between a and b; a stretch is one held pose. */
(function () {
  'use strict';
  var EX = ILLO.EX, U = ILLO._, n1 = U.n1, G = U.G, AN = 105.8;
  function L(x1, y1, x2, y2, w, cls) { return '<line x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '" stroke-width="' + w + '" class="' + (cls || 'e') + '"/>'; }
  function pad(x1, y1, x2, y2) { return L(x1, y1, x2, y2, 5.5, 'ep'); }
  function post(x1, y1, x2, y2) { return L(x1, y1, x2, y2, 3, 'e'); }
  function base(x1, x2) { return L(x1, G - 1, x2, G - 1, 3, 'e'); }
  function bench(x1, x2, y) { return [post(x1 + 9, y + 2, x1 + 9, G - 1), post(x2 - 9, y + 2, x2 - 9, G - 1), pad(x1, y, x2, y)]; }
  function wall(x) { return L(x, 4, x, G - 1, 3.5, 'e'); }
  var ALL4 = ['fk', 90, 180, 180];

  /* ================= WARM-UP MOVES ================= */
  EX['mob-arm-circles'] = { v: 'front', mirror: true, z: 0.86, hot: ['delts'],
    a: { hip: [60, 58.3], hands: [['fk', 100, 96]], feet: [[52.5, AN, 1]] },
    b: { hip: [60, 58.3], hands: [['fk', 256, 262]] } };
  EX['mob-band-pull-apart'] = { v: 'back', mirror: true, hot: ['back', 'delts'],
    a: { hip: [60, 58.3], hands: [[56, 38, 1, 0.5, 0.5]], feet: [[52.5, AN, 1]] },
    b: { hip: [60, 58.3], hands: [[18, 29, 1, 1, 1]] },
    props: function (J) { return { b: [L(J.hand[0][0], J.hand[0][1], J.hand[1][0], J.hand[1][1], 1.8, 'w')] }; } };
  EX['mob-wall-slide'] = { v: 'front', mirror: true, z: 0.86, hot: ['delts'],
    a: { hip: [60, 58.3], hands: [['fk', 170, 268]], feet: [[52.5, AN, 1]] },
    b: { hip: [60, 58.3], hands: [['fk', 238, 262]] } };
  EX['mob-scap-push-up'] = { v: 'side', hot: ['chest', 'delts'],
    a: { hip: [51.5, 82.6], t: -22, head: -8, hands: [[79, 105.2, 1, 0.94, 1]], feet: [[7, 100.5, 1, 95]] },
    b: { hip: [51.5, 83.7], t: -21.2, head: -10, hands: [[79, 105.2, 1, 0.94, 1]] } };
  EX['mob-scap-pull-up'] = { v: 'back', mirror: true, ground: false, hot: ['back'],
    a: { hip: [60, 76], hands: [[45, 12.5, -1]], feet: [[56, 109.2, 1, 0, 1, 0.42]] },
    b: { hip: [60, 72.4], hands: [[45, 12.5, -1]], feet: [[56, 105.6, 1, 0, 1, 0.42]] },
    props: function () { return { b: [post(30, 11, 30, 2), post(90, 11, 90, 2)], f: [L(24, 11, 96, 11, 3.6, 'w')] }; } };
  EX['mob-thread-needle'] = { v: 'side', hot: ['back'],
    a: { hip: [40, 78], t: -8, head: -12, hands: [[76, 41, 1], [71, 105.5, 1]], feet: [ALL4] },
    b: { hip: [40, 78], t: -4, head: 10, hands: [[52, 100, -1], [71, 105.5, 1]] } };
  EX['mob-cat-cow'] = { v: 'side', hot: ['abs', 'lowback'],
    a: { hip: [40, 78], t: -30, curl: 50, head: 35, hands: [[70, 105.5, 1]], feet: [ALL4] },
    b: { hip: [40, 78], t: 12, curl: -30, head: -40, hands: [[70, 105.5, 1]] } };
  EX['mob-leg-swing-fb'] = { v: 'side', hot: ['hams', 'glutes'],
    a: { hip: [54, 58], t: -90, hands: [[80, 46, 1]], feet: [['fk', 118, 124], [54, AN, -1]] },
    b: { hip: [54, 58], t: -92, hands: [[80, 46, 1]], feet: [['fk', 28, 32], [54, AN, -1]] },
    props: function () { return { b: [post(84, 38, 84, G - 1), base(76, 92)] }; } };
  EX['mob-leg-swing-side'] = { v: 'front', hot: ['adductors', 'glutes'],
    a: { hip: [60, 58.3], hands: [['fk', 115, 105], ['fk', 65, 75]], feet: [[72, 99, 1], [67.5, AN, -1]] },
    b: { hip: [60, 58.3], hands: [['fk', 125, 110], ['fk', 60, 72]], feet: [[24, 86, 1], [67.5, AN, -1]] } };
  EX['mob-paused-squat'] = { v: 'side', hot: ['quads', 'glutes'],
    a: { hip: [54, 58], t: -88, hands: [['fk', 60, 40]], feet: [[57, AN, -1]] },
    b: { hip: [42, 88], t: -62, hands: [['fk', 8, -4]] } };
  EX['mob-lunge-rotation'] = { v: 'side', hot: ['glutes', 'quads'],
    a: { hip: [48, 86], t: -20, head: -10, hands: [[78, 105.5, 1], [72, 105.5, 1]], feet: [[72, AN, -1], [6, 102, -1, 80]] },
    b: { hip: [48, 86], t: -24, head: -30, hands: [[84, 42, 1], [72, 105.5, 1]] } };
  EX['mob-hip-hinge'] = { v: 'side', hot: ['hams', 'glutes'],
    a: { hip: [54, 58], t: -88, head: 0, hands: [[57, 55, -1, 0.85, 0.75]], feet: [[55, AN, -1]] },
    b: { hip: [45, 61], t: -18, head: -26, hands: [[49, 59, -1, 0.85, 0.75]] } };
  EX['mob-reverse-lunge'] = { use: 'lunge', props: null };
  EX['mob-ankle-rock'] = { v: 'side', hot: ['calves'],
    a: { hip: [56, 59], t: -88, hands: [[85, 40, 1]], feet: [[70, AN, -1], [38, AN, -1]] },
    b: { hip: [65, 67], t: -84, hands: [[85, 44, 1]], feet: [[70, AN, -1], [38, AN, -1, 20]] },
    props: function () { return { b: [wall(89)] }; } };
  EX['mob-hip-9090'] = { v: 'front', hot: ['glutes'],
    a: { hip: [60, 95], hands: [['fk', 118, 100], ['fk', 62, 80]], feet: [['fk', 168, 250, null, 0.95, 0.3], ['fk', 80, 172, null, 0.35, 0.95]] },
    b: { hip: [60, 95], hands: [['fk', 118, 100], ['fk', 62, 80]], feet: [['fk', 100, 8, null, 0.35, 0.95], ['fk', 12, -70, null, 0.95, 0.3]] } };
  EX['mob-dead-bug'] = { v: 'side', z: 0.88, hot: ['abs'],
    a: { hip: [70, 101], t: 180, hands: [['fk', -90, -92], ['fk', -84, -88]], feet: [['fk', -90, 0], ['fk', -84, 4]] },
    b: { hip: [70, 101], t: 180, hands: [['fk', -172, -176], ['fk', -84, -88]], feet: [['fk', -90, 0], ['fk', -14, -8]] } };
  EX['mob-wrist-rocks'] = { v: 'side', hot: ['forearms'],
    a: { hip: [38, 78], t: -8, head: -8, hands: [[70, 105.5, 1]], feet: [ALL4] },
    b: { hip: [47, 79.2], t: -3, head: -8, hands: [[70, 105.5, 1]], feet: [['fk', 110, 180, 180]] } };
  EX['mob-inchworm'] = { v: 'side', hot: ['hams', 'abs'],
    a: { hip: [32, 62], t: 52, head: 8, hands: [[74, 105.5, 1]], feet: [[12, AN, -1]] },
    b: { hip: [52, 80.5], t: -18, head: -8, hands: [[81.5, 105.5, 1]], feet: [[9, 101, 1, 95]] } };

  /* ================= STRETCHES ================= */
  EX['mob-doorway-chest'] = { v: 'front', hot: ['chest', 'delts'],
    a: { hip: [60, 58.3], hands: [['fk', 184, 268], ['fk', 80, 84]], feet: [[52.5, AN, 1], [67.5, AN, -1]] },
    props: function (J) { return { b: [wall(J.hand[0][0] - 4)] }; } };
  EX['mob-bench-lat'] = { v: 'side', hot: ['back', 'triceps'],
    a: { hip: [40, 79], t: 0, head: 35, hands: [['fk', -12, -118]], feet: [['fk', 95, 180, 180]] },
    props: function () { return { b: bench(84, 112, 78.5) }; } };
  EX['mob-cross-body'] = { v: 'front', hot: ['delts'],
    a: { hip: [60, 58.3], hands: [['fk', 6, 4], [64, 35, -1]], feet: [[52.5, AN, 1], [67.5, AN, -1]] } };
  EX['mob-neck-side'] = { v: 'front', hot: ['traps'],
    a: { hip: [60, 58.3], head: 36, hands: [['fk', 114, 106], ['fk', 80, 85]], feet: [[52.5, AN, 1], [67.5, AN, -1]] } };
  EX['mob-biceps-wall'] = { v: 'front', hot: ['biceps', 'delts'],
    a: { hip: [60, 58.3], hands: [['fk', 182, 180], ['fk', 80, 84]], feet: [[52.5, AN, 1], [67.5, AN, -1]] },
    props: function (J) { return { b: [wall(J.hand[0][0] - 3.5)] }; } };
  EX['mob-overhead-triceps'] = { v: 'front', hot: ['triceps'],
    a: { hip: [60, 58.3], hands: [['fk', 276, 82], [55, 11, 1]], feet: [[52.5, AN, 1], [67.5, AN, -1]] } };
  EX['mob-wrist-stretch'] = { v: 'side', hot: ['forearms'],
    a: { hip: [44, 58], t: -90, hands: [['fk', 3, 0], [75, 31, 1]], feet: [[45, AN, -1]] } };
  EX['mob-standing-quad'] = { v: 'side', hot: ['quads'],
    a: { hip: [52, 58], t: -90, hands: [[39, 60, -1], [79, 46, 1]], feet: [['fk', 100, 246, 160], [52, AN, -1]] },
    props: function () { return { b: [post(83, 38, 83, G - 1), base(75, 91)] }; } };
  EX['mob-hamstring-bench'] = { v: 'side', hot: ['hams'],
    a: { hip: [42, 58], t: -42, head: -8, hands: [[79, 66, 1]], feet: [[84, 80.5, -1, -75], [42, AN, -1]] },
    props: function () { return { b: bench(72, 104, 86.5) }; } };
  EX['mob-figure-four'] = { v: 'side', hot: ['glutes'],
    a: { hip: [44, 80], t: -58, head: -6, hands: [[67, 74, 1]], feet: [['fk', -10, 62, 10, 0.9, 0.5], [68, AN, -1]] },
    props: function () { return { b: [post(40, 94, 40, G - 1), base(30, 50), pad(28, 91.6, 52, 91.6)] }; } };
  EX['mob-butterfly'] = { v: 'front', mirror: true, hot: ['adductors'],
    a: { hip: [60, 91], hands: [[36, 91, 1]], feet: [[57.5, 104, 1]] } };
  EX['mob-step-calf'] = { v: 'side', hot: ['calves'],
    a: { hip: [52, 56], t: -90, hands: [[77, 46, 1]], feet: [[52, 103, -1, -24]] },
    props: function () { return { b: [post(82, 36, 82, G - 1), L(58, 104, 90, 104, 8, 'ep')] }; } };
  EX['mob-cobra'] = { v: 'side', hot: ['abs'],
    a: { hip: [58, 102.5], t: -22, curl: -38, head: -8, hands: [[84, 105.5, 1]], feet: [[11, 104.5, 1, 180]] } };
  EX['mob-childs-pose'] = { v: 'side', hot: ['back', 'lowback'],
    a: { hip: [33, 91], t: 12, curl: 8, head: 0, hands: [[98, 105.5, -1]], feet: [[29, 104.5, -1, 180]] } };
  EX['mob-back-clasp'] = { v: 'side', hot: ['chest', 'delts'],
    a: { hip: [56, 58], t: -84, head: -6, hands: [['fk', 130, 136], ['fk', 126, 131]], feet: [[57, AN, -1]] } };
  EX['mob-down-dog'] = { v: 'side', hot: ['hams', 'calves', 'back'],
    a: { hip: [38, 63.5], t: 41, head: 6, hands: [[86.3, 105.5, 1]], feet: [[16, AN, -1]] } };
  EX['mob-forward-fold'] = { v: 'side', hot: ['hams', 'lowback'],
    a: { hip: [34, 101.5], t: -35, curl: 15, head: 12, hands: [[83, 95, 1]], feet: [['fk', 0, 0, -82]] } };
  EX['mob-deep-squat'] = { v: 'side', hot: ['glutes', 'calves'],
    a: { hip: [43, 90], t: -72, head: -4, hands: [[63, 77, 1, 0.9, 0.9]], feet: [[58, AN, -1]] } };
  EX['mob-low-lunge'] = { v: 'side', hot: ['quads', 'abs'],
    a: { hip: [50, 84], t: -96, head: 0, hands: [['fk', -84, -88], [72, 78, 1]], feet: [['fk', 125, 180, 180], [78, AN, -1]] } };
  EX['mob-lying-twist'] = { v: 'front', rot: 90, ground: false, hot: ['glutes', 'lowback'],
    a: { hip: [12, 108], head: -25, hands: [['fk', 182, 180], [2, 118, 1]], feet: [[8, 155.5, 1], [-14, 128, 1]] } };
})();
