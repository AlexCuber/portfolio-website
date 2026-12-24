// The warm-up and stretch pickers, checked without a browser: node test/prep_rules.js
// Prints "ok ..." or "FAIL ..." lines; test/prep.py runs it and reads them.
const path = require('path'), fs = require('fs'), SRC = path.join(__dirname, '..', 'src');
global.ILLO = require(path.join(SRC, 'illo-engine.js'));
['illo-body.js', 'illo-gear.js', 'illo-poses.js', 'illo-poses2.js', 'illo-poses3.js', 'illo-poses4.js'].forEach(f => require(path.join(SRC, f)));
const plan = JSON.parse(fs.readFileSync(path.join(SRC, 'plan.json'), 'utf8')), LIB = require(path.join(SRC, 'library.js')), PREP = require(path.join(SRC, 'prep.js'));
const list = LIB.build(JSON.parse(JSON.stringify(plan))), byId = {}; list.forEach(e => { byId[e.id] = e; });
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
const sess = (k) => plan.sessions[k].exercises.map(x => ({ e: byId[x.id], sets: x.sets }));
const mk = (ids) => ids.map(p => { if (!byId[p[0]]) throw new Error('no exercise ' + p[0]); return { e: byId[p[0]], sets: p[1] }; });
const names = (r) => r.steps.map(s => s.name);

// ---- the catalogue
ok(PREP.WARM.length === 20 && PREP.STRETCH.length === 21, 'the catalogue has 20 warm-up moves and 21 stretches (' + PREP.WARM.length + ', ' + PREP.STRETCH.length + ')');
const all = PREP.WARM.concat(PREP.STRETCH), ids = {}; let dup = [], noFig = [], noCue = [], empty = [];
all.forEach(m => { if (ids[m.id]) dup.push(m.id); ids[m.id] = 1; if (!ILLO.has(m.illo)) noFig.push(m.id); else if (ILLO.render(m.illo, 0).length < 400) empty.push(m.id); if (!m.cue || m.cue.length < 30 || !m.dose) noCue.push(m.id); });
ok(!dup.length, 'every move has its own id: ' + dup);
ok(!noFig.length && !empty.length, 'every move has a figure that draws: missing ' + noFig + ' empty ' + empty);
ok(!noCue.length, 'every move has a cue and a dose: ' + noCue);
ok(PREP.STRETCH.every(s => s.sec === (s.sides === 2 ? 135 : 75)), 'a stretch takes 2 x 30 s a side plus the change-over: 1:15 or 2:15');
const pats = {}; list.forEach(e => { const p = PREP.patOf(e); (pats[p] = pats[p] || []).push(e.name); });
ok(Object.keys(pats).length === 14 && list.length >= 139, 'all ' + list.length + ' library exercises fall into 13 lifting patterns and cardio: ' + Object.keys(pats).map(p => p + ' ' + pats[p].length).join(', '));
const patOf = (id) => PREP.patOf(byId[id]);
ok(patOf('pull-up') === 'pull-v' && patOf('hack-squat') === 'squat' && patOf('romanian-deadlift') === 'hinge' && patOf('incline-dumbbell-curl') === 'arm' && patOf('bulgarian-split-squat') === 'lunge' && patOf('decline-sit-up') === 'core' && patOf('close-grip-bench-press') === 'push-h' && patOf('leg-extension') === 'knee' && patOf('upright-row') === 'raise',
  'patterns read from the name: pull-up, hack squat, Romanian deadlift, incline curl, split squat, decline sit-up, close-grip bench, leg extension, upright row');
ok(PREP.patOf({ name: 'My cable thing', log: 'wr', muscles: { chest: 1, triceps: 0.5 }, group: 'Chest' }) === 'push-h' && PREP.patOf({ name: 'Sled drag', log: 'wr', muscles: { quads: 1 } }) === 'carry' && PREP.patOf({ name: 'Thing', log: 'wr', muscles: {}, group: 'Back' }) === 'pull-h',
  'an exercise you create is read from its name, else from its main muscle or its group');

// ---- the plan's sessions
const W = {}, S = {}; Object.keys(plan.sessions).forEach(k => { W[k] = PREP.warmFor(sess(k)); S[k] = PREP.stretchFor(sess(k)); });
ok(names(W.upperA)[0] === 'Easy cardio' && names(W.upperA)[1] === 'Arm circles' && names(W.upperA)[2] === 'Band pull-apart' && W.upperA.steps.length === 5 && W.upperA.ramp[0].n === 3 && W.upperA.ramp[0].ex === 'incline-dumbbell-press',
  'Upper A warm-up: ' + names(W.upperA).join(', ') + '; ' + W.upperA.ramp.map(r => r.n + ' ' + r.how + ' ' + r.name));
ok(names(W.lowerA).includes('Paused body-weight squat') && names(W.lowerA).includes('Hip hinge') && !names(W.lowerA).includes('Arm circles') && W.lowerA.ramp[0].ex === 'hack-squat',
  'Lower A warm-up is built for a squat and a hinge: ' + names(W.lowerA).join(', '));
ok(names(W.upperB)[2] === 'Scapular pull-up' && names(W.upperB).join() !== names(W.upperA).join(), 'Upper B opens with pull-ups, so its warm-up differs from Upper A: ' + names(W.upperB).join(', '));
ok(W.upperB.ramp[0].how === 'easy' && W.upperB.ramp[0].n === 2, 'a body-weight first lift gets two easy sets');
ok(W.lowerB.ramp.length === 2 && W.lowerB.ramp[0].how === 'light' && W.lowerB.ramp[1].ex === 'leg-press' && W.lowerB.ramp[1].n === 2, 'Lower B: one light set of leg curls, then two ramp-up sets on the leg press');
ok(names(W.day5)[0] !== 'Easy cardio' && W.day5.steps.length === 2 && !W.day5.ramp.length && W.day5.sec < 120, 'Day 5 opens with cardio: no easy cardio again, two drills, no ramp-up (' + PREP.mmss(W.day5.sec) + ')');
ok(!S.upperA.general && names(S.upperA).join() === 'Doorway chest stretch,Bench lat stretch,Biceps wall stretch,Overhead triceps stretch' && S.upperA.sec === 480, 'Upper A stretches fit as each muscle\'s own: ' + names(S.upperA).join(', ') + ' (' + PREP.mmss(S.upperA.sec) + ')');
ok(S.lowerA.general && S.lowerA.ownSec > 540 && S.lowerA.sec <= 540 && ['quads', 'hams', 'glutes', 'calves', 'abs'].every(m => S.lowerA.got[m] >= 0.75),
  'Lower A would need ' + PREP.mmss(S.lowerA.ownSec) + ' of own stretches, so general ones cover all five muscles in ' + PREP.mmss(S.lowerA.sec) + ': ' + names(S.lowerA).join(', '));
ok(S.day5.sec <= 240, 'Day 5 is light work: a short list (' + names(S.day5).join(', ') + ')');

// ---- other workouts
const push = mk([['barbell-bench-press', 4], ['seated-dumbbell-shoulder-press', 3], ['dip', 3], ['machine-lateral-raise', 3], ['triceps-pushdown', 3]]);
const full = mk([['back-squat', 3], ['barbell-bench-press', 3], ['barbell-row', 3], ['romanian-deadlift', 3], ['overhead-press', 3], ['lat-pulldown', 3], ['walking-lunge', 2], ['standing-calf-raise', 3], ['cable-crunch', 3], ['barbell-curl', 2], ['triceps-pushdown', 2]]);
const sp = PREP.stretchFor(push), sf = PREP.stretchFor(full), wf = PREP.warmFor(full);
ok(!sp.general && sp.steps.length === 2 && sp.sec === 270, 'a push day needs two stretches: ' + names(sp).join(', '));
const worked = Object.keys(sf.need).filter(m => sf.need[m] >= 3 && PREP.STRETCH.some(s => s.cover[m]));
ok(sf.general && sf.ownSec > 900 && sf.sec <= 540 && sf.steps.length <= 6 && worked.length >= 10 && worked.every(m => sf.got[m] >= 0.4) && sf.steps.filter(s => s.gen).length >= 3,
  'a full-body workout of eleven lifts: own stretches would take ' + PREP.mmss(sf.ownSec) + '; ' + sf.steps.length + ' stretches in ' + PREP.mmss(sf.sec) + ' reach all ' + worked.length + ' worked muscles: ' + names(sf).join(', '));
ok(names(wf).includes('Paused body-weight squat') && names(wf).includes('Arm circles') && wf.sec <= 600, 'its warm-up serves the squat first and the presses too: ' + names(wf).join(', '));
const run = PREP.stretchFor(mk([['treadmill-run', 1], ['plank', 3], ['hanging-leg-raise', 3]])), runW = PREP.warmFor(mk([['treadmill-run', 1], ['plank', 3], ['hanging-leg-raise', 3]]));
ok(run.need.calves === 2 && run.got.calves >= 0.75 && names(runW)[0] !== 'Easy cardio', 'a run counts a little for the legs, and no easy cardio is added in front of it');
ok(!PREP.warmFor(mk([['treadmill-run', 1]])).steps.length && !PREP.warmFor([]).steps.length && !PREP.stretchFor([]).steps.length, 'cardio alone or nothing at all: no warm-up card');
const none = PREP.stretchFor(mk([['back-squat', 0], ['barbell-bench-press', 3]]));
ok(!none.need.quads && none.got.chest === 1, 'the stretch list follows the sets that were done: a skipped squat brings no quad stretch');

// ---- 400 made-up workouts: the limits always hold
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
let over = [], gen = 0, wrongGen = [], maxMs = 0, maxW = 0, maxS = 0, unstable = 0;
for (let i = 0; i < 400; i++) {
  const n = 1 + Math.floor(rnd() * 12), its = []; for (let j = 0; j < n; j++) { const e = list[Math.floor(rnd() * list.length)]; its.push({ e, sets: 1 + Math.floor(rnd() * 5) }); }
  const t0 = Date.now(), w = PREP.warmFor(its), s = PREP.stretchFor(its), ms = Date.now() - t0; maxMs = Math.max(maxMs, ms); maxW = Math.max(maxW, w.sec); maxS = Math.max(maxS, s.sec);
  if (w.sec > 600 || s.sec > 540 || s.steps.length > 6 || w.steps.filter(x => x.id !== 'easy-cardio').length > 4) over.push(i);
  if (s.general) gen++;
  if (s.general ? !(s.ownSec > 540 || s.steps.length) : s.steps.some(x => x.gen)) wrongGen.push(i);
  if (JSON.stringify(names(PREP.stretchFor(its))) !== JSON.stringify(names(s))) unstable++;
}
ok(!over.length, '400 made-up workouts: no warm-up over 10:00 (longest ' + PREP.mmss(maxW) + '), no stretch list over 9:00 (longest ' + PREP.mmss(maxS) + '), at most 4 drills and 6 stretches');
ok(!wrongGen.length && gen > 40 && gen < 360, 'general stretches appear only when the own list runs long (' + gen + ' of 400 workouts)');
ok(maxMs < 250 && !unstable, 'the pickers answer at once (slowest ' + maxMs + ' ms) and the same every time');

// ---- moves that were swapped out (23 Dec 2026)
{
  let kept = [], lost = [], long = [], same = [], cardio = 0, n = 0;
  Object.keys(plan.sessions).forEach(k => {
    const its = sess(k), w0 = PREP.warmFor(its), s0 = PREP.stretchFor(its);
    w0.steps.concat(s0.steps).forEach(m => {
      if (m.id === 'easy-cardio') return; n++;
      const skip = { [m.id]: 1 }, w = PREP.warmFor(its, skip), s = PREP.stretchFor(its, skip), now = m.kind === 'warm' ? w : s, was = m.kind === 'warm' ? w0 : s0;
      if (now.steps.some(x => x.id === m.id)) kept.push(k + ':' + m.id);
      if (w.sec > 600 || s.sec > 540 || s.steps.length > 6) long.push(k + ':' + m.id);
      if (m.kind === 'warm' && w0.steps[0].id === 'easy-cardio' && w.steps[0].id !== 'easy-cardio') cardio++;
      if (JSON.stringify(names(m.kind === 'warm' ? s : w)) !== JSON.stringify(names(m.kind === 'warm' ? s0 : w0))) same.push(k + ':' + m.id);
      if (was.steps.length > 1 && !now.steps.length) lost.push(k + ':' + m.id);
    });
  });
  ok(n > 20 && !kept.length, 'a move that was swapped out is never picked again (' + n + ' swaps across the plan): ' + kept);
  ok(!long.length && !lost.length && !cardio, 'what takes its place still fits the time, the list is never emptied, and easy cardio stays first: ' + long + lost);
  ok(!same.length, 'swapping a drill leaves the stretches alone and the other way round: ' + same);
  const w1 = PREP.warmFor(sess('upperA'), { 'arm-circles': 1 });
  ok(names(w1).indexOf('Arm circles') < 0 && w1.steps.length === 5 && names(w1).indexOf('Scapular push-up') >= 0, 'Upper A without arm circles: ' + names(w1).join(', '));
  const allW = {}, allS = {}; PREP.WARM.forEach(m => { allW[m.id] = 1; }); PREP.STRETCH.forEach(m => { allS[m.id] = 1; });
  const w2 = PREP.warmFor(sess('upperA'), allW), s2 = PREP.stretchFor(sess('upperA'), allS);
  ok(names(w2).join() === 'Easy cardio' && w2.ramp.length === 1 && s2.steps.length === 0 && s2.sec === 0, 'with every move swapped out, the warm-up is easy cardio and the ramp-up sets, and there is no stretch list');
  ok(JSON.stringify(names(PREP.warmFor(sess('lowerA'), {}))) === JSON.stringify(names(W.lowerA)) && JSON.stringify(names(PREP.stretchFor(sess('lowerA'), undefined))) === JSON.stringify(names(S.lowerA)), 'nothing swapped out: the lists are as before');
}
console.log(bad ? 'SOME FAILED: ' + bad : 'rules: all passed');
process.exit(bad ? 1 : 0);
