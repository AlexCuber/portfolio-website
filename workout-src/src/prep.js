/* Warm-up and stretching: the catalogue and the two pickers. Guidance only: nothing here is logged.
   A warm-up is easy cardio, up to four moving drills chosen for the session's lifts (the first lift counts most)
   and ramp-up sets on the first big lift. Stretching afterwards is the set of held stretches that covers the most
   of the work done inside nine minutes: a muscle's own stretch where there is time, a general one where there is not. */
var PREP = (function () {
  'use strict';

  /* ---------- movement pattern of an exercise: from its name first, then from its main muscle ---------- */
  var PAT_RE = [
    ['raise', /upright row|lateral raise|front raise|shrug|y-raise/],
    ['carry', /carry|farmer|sled/],
    ['core', /crunch|leg raise|knee raise|rollout|plank|sit-?up|twist|woodchop|pallof|dead bug|bird dog|hollow|\bab\b|l-sit|vacuum|toes-to-bar|mountain climber/],
    ['pull-v', /pull-?up|chin-?up|pull-?down|pullover|dead hang/],
    ['pull-h', /\brow\b|face pull|reverse (pec deck|fly)|rear.delt/],
    ['push-v', /overhead press|shoulder press|military|arnold|push press|landmine press|handstand|pike push/],
    ['knee', /leg extension|leg curl|nordic|sissy/],
    ['push-h', /bench press|push-?up|\bdips?\b/],
    ['hinge', /deadlift|good morning|back extension|hip thrust|glute bridge|pull-through|swing|hyperextension|glute kickback|hip abduction|hip adduction|reverse hyper/],
    ['lunge', /split squat|lunge|step-?up|pistol/],
    ['squat', /squat|leg press/],
    ['calf', /calf|tibialis/],
    ['arm', /curl|triceps|push-?down|skull|kickback|wrist/],
    ['push-h', /bench|chest press|incline|decline|floor press|\bfly\b|pec deck|crossover|machine press/]
  ];
  var PAT_MUS = { chest: 'push-h', back: 'pull-h', frontDelts: 'push-v', sideDelts: 'raise', rearDelts: 'pull-h', traps: 'raise', biceps: 'arm', triceps: 'arm', forearms: 'arm',
    quads: 'squat', hams: 'hinge', glutes: 'hinge', adductors: 'hinge', calves: 'calf', abs: 'core', lowerBack: 'hinge' };
  var GROUP_MUS = { Chest: 'chest', Back: 'back', Shoulders: 'sideDelts', Biceps: 'biceps', Triceps: 'triceps', Forearms: 'forearms', Quads: 'quads', Hamstrings: 'hams', Glutes: 'glutes', Calves: 'calves', Core: 'abs' };
  var PAT_NAME = { 'push-h': 'Presses', 'push-v': 'Overhead presses', 'pull-v': 'Pull-ups and pulldowns', 'pull-h': 'Rows', squat: 'Squats', hinge: 'Hinges', lunge: 'Lunges',
    knee: 'Leg curls and extensions', calf: 'Calf raises', raise: 'Raises', arm: 'Arm work', core: 'Core work', carry: 'Carries' };
  var BIG = { 'push-h': 1, 'push-v': 1, 'pull-v': 1, 'pull-h': 1, squat: 1, hinge: 1, lunge: 1 };
  function patOf(e) {
    if (!e || e.log === 'cardio') return 'cardio';
    var n = String(e.name || '').toLowerCase(), i, best = null, bv = 0;
    for (i = 0; i < PAT_RE.length; i++) if (PAT_RE[i][1].test(n)) return PAT_RE[i][0];
    if (e.log === 'time') return 'core';
    Object.keys(e.muscles || {}).forEach(function (m) { if (e.muscles[m] > bv) { bv = e.muscles[m]; best = m; } });
    return PAT_MUS[best] || PAT_MUS[GROUP_MUS[e.group]] || 'core';
  }
  function isLift(e) { return !!e && (e.log === 'wr' || e.log === 'bw'); }
  /* a big lift: a compound pattern whose rep range tops out at 12 or lower */
  function big(e) { return isLift(e) && !!BIG[patOf(e)] && (e.hi || 12) <= 12; }

  /* ---------- warm-up moves: name, dose, seconds, cue, the patterns each prepares (1 = made for it) ---------- */
  var WARM = [
    { id: 'easy-cardio', name: 'Easy cardio', dose: '3 min', sec: 180, illo: 'bike', hot: [], fit: {}, cue: 'Bike or incline walk before legs, rower or elliptical before upper body. Easy enough to talk.' },
    { id: 'arm-circles', name: 'Arm circles', dose: '10 each way', sec: 40, fit: { 'push-h': 1, 'push-v': 1, 'pull-v': 1, 'pull-h': 0.55, raise: 1, arm: 1, carry: 1 }, cue: 'Start small and let the circles grow until your arms brush your ears.' },
    { id: 'band-pull-apart', name: 'Band pull-apart', dose: '15 reps', sec: 40, fit: { 'push-h': 0.85, 'pull-h': 1, 'pull-v': 0.3, raise: 0.3 }, cue: 'Arms straight, pull the band to your chest by squeezing the shoulder blades. No band: bend over and raise empty hands out to the sides.' },
    { id: 'wall-slide', name: 'Wall slide', dose: '10 reps', sec: 45, fit: { 'push-v': 0.85, 'pull-v': 0.7, raise: 0.85, 'push-h': 0.3 }, cue: 'Back and forearms on the wall. Slide your arms overhead without letting the ribs flare.' },
    { id: 'scap-push-up', name: 'Scapular push-up', dose: '10 reps', sec: 40, fit: { 'push-h': 0.7, 'push-v': 0.55 }, cue: 'Arms stay straight. Let the chest sink between the shoulders, then push the floor away.' },
    { id: 'scap-pull-up', name: 'Scapular pull-up', dose: '8 reps', sec: 40, fit: { 'pull-v': 0.85 }, cue: 'Hang with straight arms and pull the shoulders down away from the ears. Lower slowly.' },
    { id: 'thread-needle', name: 'Thread the needle', dose: '6 each side', sec: 60, fit: { 'push-h': 0.55, 'push-v': 0.7, 'pull-v': 0.55, 'pull-h': 0.85 }, cue: 'On all fours, reach one arm under the other, then open it to the ceiling and follow it with your eyes.' },
    { id: 'cat-cow', name: 'Cat-cow', dose: '8 reps', sec: 40, fit: { 'pull-h': 0.7, hinge: 0.55, core: 1, carry: 0.85, squat: 0.3 }, cue: 'On all fours, round the whole spine up, then let it sink and lift the chest. Slow, with the breath.' },
    { id: 'leg-swing-fb', name: 'Leg swing, front to back', dose: '10 each leg', sec: 50, fit: { hinge: 0.85, lunge: 0.85, knee: 1, squat: 0.3 }, cue: 'Hold on to something. Swing one straight leg forward and back, a little higher each time.' },
    { id: 'leg-swing-side', name: 'Leg swing, side to side', dose: '10 each leg', sec: 50, fit: { squat: 0.7, lunge: 0.4 }, cue: 'Face a support. Swing one leg across the body and out to the side.' },
    { id: 'paused-squat', name: 'Paused body-weight squat', dose: '8 reps', sec: 45, fit: { squat: 1, knee: 0.85, lunge: 0.4 }, cue: 'Sit as deep as you can with the heels down. Stay two seconds, push the knees out, stand up.' },
    { id: 'lunge-rotation', name: 'Lunge with rotation', dose: '5 each side', sec: 60, fit: { squat: 0.55, lunge: 0.7, hinge: 0.45, 'push-h': 0.3, 'push-v': 0.3, 'pull-h': 0.3, 'pull-v': 0.3 }, cue: 'Long step forward, back knee low. Put the inside hand down and turn the other arm to the ceiling.' },
    { id: 'hip-hinge', name: 'Hip hinge', dose: '10 reps', sec: 40, fit: { hinge: 1 }, cue: 'Hands on hips, soft knees. Push the hips back until the hamstrings pull, back flat, then stand tall.' },
    { id: 'glute-bridge', name: 'Glute bridge', dose: '12 reps', sec: 40, illo: 'glute-bridge', fit: { hinge: 0.7, lunge: 0.4, squat: 0.3 }, cue: 'On your back, feet flat. Lift the hips until knees, hips and shoulders line up. Squeeze, lower.' },
    { id: 'reverse-lunge', name: 'Reverse lunge', dose: '6 each leg', sec: 50, fit: { lunge: 1, squat: 0.3 }, cue: 'Step back, lower the back knee to just above the floor, push through the front foot.' },
    { id: 'ankle-rock', name: 'Ankle rock', dose: '10 each side', sec: 50, fit: { squat: 0.85, lunge: 0.55, calf: 1 }, cue: 'One foot a hand from the wall. Drive the knee over the toes to touch the wall, heel down.' },
    { id: 'hip-9090', name: '90/90 hip switch', dose: '6 each side', sec: 50, fit: { squat: 0.4, hinge: 0.3 }, cue: 'Sit with both knees bent to one side. Lift the knees and drop them to the other side, chest tall.' },
    { id: 'dead-bug', name: 'Dead bug', dose: '6 each side', sec: 50, fit: { core: 0.85, carry: 0.4 }, cue: 'On your back, arms and knees up. Lower one arm and the opposite leg, low back pressed down.' },
    { id: 'wrist-rocks', name: 'Wrist rocks', dose: '10 reps', sec: 30, fit: { 'push-h': 0.4, arm: 0.85 }, cue: 'On all fours, fingers forward. Rock the shoulders over the hands and back, then turn the fingers toward you.' },
    { id: 'inchworm', name: 'Inchworm', dose: '5 reps', sec: 50, fit: { hinge: 0.5, 'push-h': 0.45, 'push-v': 0.35, core: 0.5 }, cue: 'Fold forward, walk the hands out to a plank, then walk the feet up to the hands with legs as straight as they go.' }
  ];
  /* ---------- stretches: each side or both at once, and how much of each muscle one covers ---------- */
  var STRETCH = [
    { id: 'doorway-chest', name: 'Doorway chest stretch', sides: 2, cover: { chest: 1, frontDelts: 1, biceps: 0.3 }, cue: 'Forearm on a post, elbow at shoulder height. Step through and turn the chest away.' },
    { id: 'bench-lat', name: 'Bench lat stretch', sides: 1, cover: { back: 1, triceps: 0.4 }, cue: 'Kneel, elbows on a bench, hands behind the head. Sink the chest toward the floor.' },
    { id: 'cross-body', name: 'Cross-body stretch', sides: 2, cover: { rearDelts: 1 }, cue: 'Pull one straight arm across the chest with the other. Keep the shoulder down.' },
    { id: 'neck-side', name: 'Neck side stretch', sides: 2, cover: { traps: 1 }, cue: 'Ear toward the shoulder, the other hand reaching for the floor. Do not pull on the head.' },
    { id: 'biceps-wall', name: 'Biceps wall stretch', sides: 2, cover: { biceps: 1, frontDelts: 0.5, forearms: 0.4 }, cue: 'Palm on a wall behind you at shoulder height, arm straight. Turn the body away.' },
    { id: 'overhead-triceps', name: 'Overhead triceps stretch', sides: 2, cover: { triceps: 1, back: 0.3 }, cue: 'Hand between the shoulder blades, elbow to the ceiling. Ease the elbow back with the other hand.' },
    { id: 'wrist-stretch', name: 'Wrist stretch', sides: 2, cover: { forearms: 1 }, cue: 'Arm straight in front. Pull the fingers back for one hold, then down for the next.' },
    { id: 'standing-quad', name: 'Standing quad stretch', sides: 2, cover: { quads: 1 }, cue: 'Hold on to something, heel to the buttock, knees together. Push the hip forward.' },
    { id: 'hamstring-bench', name: 'Hamstring stretch', sides: 2, cover: { hams: 1, calves: 0.3 }, cue: 'Heel on a bench, leg straight. Hinge forward from the hips with a flat back.' },
    { id: 'figure-four', name: 'Figure-four stretch', sides: 2, cover: { glutes: 1 }, cue: 'Sit on a bench, one ankle on the other knee. Lean the chest forward with a flat back.' },
    { id: 'butterfly', name: 'Butterfly stretch', sides: 1, cover: { adductors: 1 }, cue: 'Sit with the soles together, heels close. Let the knees fall and lean forward a little.' },
    { id: 'step-calf', name: 'Calf stretch on a step', sides: 1, cover: { calves: 1 }, cue: 'Balls of the feet on a step, heels hanging. Knees straight for one hold, slightly bent for the next.' },
    { id: 'cobra', name: 'Cobra', sides: 1, cover: { abs: 1 }, cue: 'Lie face down and press the chest up, hips on the floor, shoulders away from the ears.' },
    { id: 'childs-pose', name: "Child's pose", sides: 1, cover: { lowerBack: 1, back: 0.5, glutes: 0.3 }, cue: 'Kneel, sit back on the heels and walk the hands far forward. Breathe into the back.' },
    { id: 'back-clasp', name: 'Behind-the-back clasp', sides: 1, gen: 1, cover: { chest: 0.75, frontDelts: 0.75, biceps: 0.5 }, cue: 'Clasp the hands behind you, straighten the arms and lift them away from the back. Chest up.' },
    { id: 'down-dog', name: 'Downward dog', sides: 1, gen: 1, cover: { calves: 0.75, hams: 0.75, back: 0.5 }, cue: 'From all fours, lift the hips high. Push the chest toward the thighs and the heels toward the floor.' },
    { id: 'forward-fold', name: 'Seated forward fold', sides: 1, gen: 1, cover: { hams: 0.75, lowerBack: 0.75, calves: 0.4, glutes: 0.3 }, cue: 'Sit with straight legs and reach for the feet. Lead with the chest, not the head.' },
    { id: 'deep-squat', name: 'Deep squat hold', sides: 1, gen: 1, cover: { glutes: 0.75, adductors: 0.75, calves: 0.4, lowerBack: 0.4 }, cue: 'Sit in the bottom of a squat, heels down, elbows pushing the knees apart. Hold on to something if you tip.' },
    { id: 'low-lunge', name: 'Low lunge with reach', sides: 2, gen: 1, cover: { quads: 0.75, glutes: 0.5, adductors: 0.4, abs: 0.4 }, cue: 'Back knee on the floor, hips sinking forward. Reach the arm of the back leg overhead.' },
    { id: 'dead-hang', name: 'Dead hang', sides: 1, gen: 1, illo: 'dead-hang', cover: { back: 0.75, forearms: 0.75, abs: 0.4, biceps: 0.3 }, cue: 'Hang from a bar with a relaxed grip and let the body grow long.' },
    { id: 'lying-twist', name: 'Lying twist', sides: 2, gen: 1, cover: { glutes: 0.75, lowerBack: 0.75, chest: 0.4 }, cue: 'On your back, one knee across the body to the floor, the arm on that side out wide, eyes following it.' }
  ];
  var HOLD = 30, HOLDS = 2, SWAP = 15, WARM_MAX = 600, STRETCH_MAX = 540, MAX_DRILLS = 4, MAX_STRETCH = 6, COST = 0.016;
  var MUS_NAME = { chest: 'Chest', back: 'Back', frontDelts: 'Front delts', sideDelts: 'Side delts', rearDelts: 'Rear delts', traps: 'Traps', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms',
    quads: 'Quads', hams: 'Hamstrings', glutes: 'Glutes', adductors: 'Adductors', calves: 'Calves', abs: 'Abs', lowerBack: 'Lower back' };
  var byId = {};
  WARM.forEach(function (w) { w.kind = 'warm'; if (!w.illo) w.illo = 'mob-' + w.id; byId[w.id] = w; });
  STRETCH.forEach(function (s) { s.kind = 'stretch'; if (!s.illo) s.illo = 'mob-' + s.id; s.sec = HOLD * HOLDS * s.sides + SWAP; s.dose = HOLDS + ' × ' + HOLD + ' s' + (s.sides === 2 ? ' each side' : ''); byId[s.id] = s; });

  /* ---------- warm-up ---------- */
  /* items: [{ e: exercise, sets: n }] in the order of the workout */
  function rampFor(e) {
    if (!isLift(e)) return null;
    if (big(e)) return e.log === 'bw' ? { n: 2, how: 'easy' } : { n: (e.hi || 12) <= 10 ? 3 : 2, how: 'ramp' };
    return e.log === 'wr' ? { n: 1, how: 'light' } : null;
  }
  /* skip: { id: 1 } for the moves swapped out in the app; they are never picked. Easy cardio cannot be swapped out. */
  function warmFor(items, skip) {
    skip = skip || {};
    var lifts = (items || []).filter(function (it) { return isLift(it.e); }), out = { steps: [], ramp: [], sec: 0 }, i, x, r;
    if (!lifts.length) return out;
    var anyBig = lifts.some(function (it) { return big(it.e); }), cardioFirst = items[0].e && items[0].e.log === 'cardio';
    if (!cardioFirst) { out.steps.push(byId['easy-cardio']); out.sec += 180; }
    /* ramp-up: the first big lift among the first three; a weighted small lift that opens the session gets one light set */
    for (i = 0; i < Math.min(3, lifts.length); i++) {
      x = lifts[i].e; r = rampFor(x);
      if (big(x)) { out.ramp.push({ ex: x.id, name: x.name, n: r.n, how: r.how, sec: r.n * 60 }); out.sec += r.n * 60; break; }
      if (i === 0 && r) { out.ramp.push({ ex: x.id, name: x.name, n: 1, how: 'light', sec: 60 }); out.sec += 60; }
      if (!anyBig) break;
    }
    /* drills: the first lift gets its two best drills. The rest are chosen for every lift, the earlier ones counting more:
       a drill scores for each pattern it prepares, and a pattern that is already served counts half as much the next time. */
    var want = {}, served = {}, k = 0, picked = {}, n = 0, max = anyBig ? MAX_DRILLS : 2, p0 = patOf(lifts[0].e);
    function take(d) { picked[d.id] = 1; n++; out.steps.push(d); out.sec += d.sec; Object.keys(d.fit).forEach(function (p) { if (d.fit[p] >= 0.5) served[p] = (served[p] || 0) + 1; }); }
    lifts.forEach(function (it) { var p = patOf(it.e), w = Math.pow(0.6, k++) * (big(it.e) ? 1 : 0.5); want[p] = (want[p] || 0) + w; });
    WARM.filter(function (d) { return d.fit[p0] && !skip[d.id]; }).sort(function (a, b) { return b.fit[p0] - a.fit[p0]; }).slice(0, max >= MAX_DRILLS ? 2 : 1).forEach(function (d) { if (out.sec + d.sec <= WARM_MAX) take(d); });
    while (n < max) {
      var best = null, bs = 0.06;
      WARM.forEach(function (d) {
        if (picked[d.id] || skip[d.id] || d.id === 'easy-cardio' || out.sec + d.sec > WARM_MAX) return;
        var s = 0; Object.keys(d.fit).forEach(function (p) { if (want[p]) s += want[p] * d.fit[p] * Math.pow(0.5, served[p] || 0); });
        if (s > bs + 1e-9) { bs = s; best = d; }
      });
      if (!best) break;
      take(best);
    }
    return out;
  }

  /* ---------- stretch after ---------- */
  /* how much each muscle did: sets times the muscle's share; long cardio counts a little for the legs */
  function needOf(items) {
    var need = {}, order = [];
    function add(m, v) { if (!(m in need)) { need[m] = 0; order.push(m); } need[m] += v; }
    (items || []).forEach(function (it) {
      var e = it.e; if (!e || it.sets === 0) return;
      if (e.log === 'cardio') { if ((it.min != null ? it.min : e.lo || 0) >= 20) ['quads', 'hams', 'calves'].forEach(function (m) { add(m, 2); }); return; }
      Object.keys(e.muscles || {}).forEach(function (m) { if (it.sets > 0) add(m, it.sets * e.muscles[m]); });
    });
    return { need: need, order: order };
  }
  /* Scores every subset of the candidates that fits the limit and returns the best. A muscle counts once however many
     stretches reach it, and each second costs a little, so a stretch has to earn its time and short lists win ties. */
  function bestSet(cands, need, limit, maxN) {
    var bestScore = 0, best = [], cov = {}, set = [];
    function score(sec) { var v = 0; Object.keys(cov).forEach(function (m) { v += (need[m] || 0) * Math.min(1, cov[m]); }); return v - COST * sec; }
    function walk(i, sec) {
      var sc = score(sec);
      if (sc > bestScore + 1e-9) { bestScore = sc; best = set.slice(); }
      if (set.length >= maxN) return;
      for (var j = i; j < cands.length; j++) {
        var s = cands[j]; if (sec + s.sec > limit) continue;
        var ms = Object.keys(s.cover), q;
        for (q = 0; q < ms.length; q++) cov[ms[q]] = (cov[ms[q]] || 0) + s.cover[ms[q]];
        set.push(s); walk(j + 1, sec + s.sec); set.pop();
        for (q = 0; q < ms.length; q++) cov[ms[q]] -= s.cover[ms[q]];
      }
    }
    walk(0, 0);
    return best;
  }
  function secOf(set) { var t = 0; set.forEach(function (s) { t += s.sec; }); return t; }
  /* First every worked muscle gets its own stretch. When that list would run past the limit, the general stretches come in:
     the best mix of own and general stretches that fits. */
  function stretchFor(items, skip) {
    skip = skip || {};
    var nd = needOf(items), need = nd.need, cands = STRETCH.filter(function (s) { return !skip[s.id] && Object.keys(s.cover).some(function (m) { return need[m] > 0; }); });
    var own = bestSet(cands.filter(function (s) { return !s.gen; }), need, Infinity, 99), general = false, set = own;
    if (secOf(own) > STRETCH_MAX || own.length > MAX_STRETCH) { set = bestSet(cands, need, STRETCH_MAX, MAX_STRETCH); general = true; }
    /* the hardest-worked muscle's stretch first */
    function top(s) { var v = 0; Object.keys(s.cover).forEach(function (m) { v = Math.max(v, (need[m] || 0) * s.cover[m]); }); return v; }
    set.sort(function (a, b) { return top(b) - top(a) || STRETCH.indexOf(a) - STRETCH.indexOf(b); });
    var got = {}; set.forEach(function (s) { Object.keys(s.cover).forEach(function (m) { got[m] = Math.min(1, (got[m] || 0) + s.cover[m]); }); });
    return { steps: set, sec: secOf(set), need: need, got: got, general: general, ownSec: secOf(own) };
  }

  function mmss(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function mins(s) { return Math.max(1, Math.round(s / 60)); }
  /* what a move is for, in words */
  function forText(m) {
    if (m.kind === 'stretch') return Object.keys(m.cover).filter(function (k) { return m.cover[k] >= 0.5; }).map(function (k) { return MUS_NAME[k]; }).join(', ');
    var all = Object.keys(m.fit), ps = all.filter(function (p) { return m.fit[p] >= 0.5; });
    if (!ps.length) ps = all;
    return ps.length ? ps.map(function (p) { return PAT_NAME[p]; }).join(', ') : 'Every session';
  }
  return { WARM: WARM, STRETCH: STRETCH, byId: byId, patOf: patOf, big: big, isLift: isLift, rampFor: rampFor, warmFor: warmFor, stretchFor: stretchFor, needOf: needOf,
    mmss: mmss, mins: mins, forText: forText, HOLD: HOLD, HOLDS: HOLDS, WARM_MAX: WARM_MAX, STRETCH_MAX: STRETCH_MAX, MUS_NAME: MUS_NAME, PAT_NAME: PAT_NAME };
})();
if (typeof module !== 'undefined') module.exports = PREP;
