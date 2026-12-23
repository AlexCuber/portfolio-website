"""Progress, Lifts, "What your log says": each pattern on a log built so that its answer is known beforehand.
Four library exercises: two big ones (usual rest two minutes and more) and two small ones. Workouts are 3, 10, 17 ... days
ago unless a check needs other gaps."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
from _lifts import E, pct, trend
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8803
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
TD = datetime.date.today(); T0 = TD.toordinal(); D = lambda n: TD - datetime.timedelta(days=n)
SQ, PD, CU, EX = 'pendulum-squat', 'neutral-grip-lat-pulldown', 'machine-preacher-curl', 'cross-body-cable-extension'
MONTHS = 'January February March April May June July August September October November December'.split()
def log(ws, at='say', **ui):
    """ws: [(days ago, {exercise: (sets, kg, reps)}, easy week?)], oldest first"""
    S = {}
    for i, w in enumerate(ws):
        t = int(time.mktime(D(w[0]).timetuple())) * 1000 + 17 * 3600000
        S['w%03d' % i] = {'v': 2, 'id': 'w%03d' % i, 'key': 'upperA', 'name': 'Upper A', 'date': D(w[0]).isoformat(), 'startedAt': t, 'finishedAt': t + 3600000, 'dur': 3600, 'core': True, 'notes': '', 'entries': [{'n': '1', 'ex': ex, 'name': ex, 'note': '', 'sets': [{'w': kg, 'r': r} for _ in range(n)]} for ex, (n, kg, r) in w[1].items()]}
        if len(w) > 2 and w[2]: S['w%03d' % i]['easy'] = True
    return {'sessions': S, 'body': {}, 'routines': {}, 'custom': {}, 'settings': {'setupDone': True, 'blockOff': True}, 'ui': dict({'tab': 'progress', 'prog': 'lifts', 'liftAt': at, 'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}, **ui)}
weekly = lambda n: [3 + 7 * (n - 1 - i) for i in range(n)]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        class Page:
            def __init__(s, st, w=390, scheme='light'):
                s.c = b.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme=scheme, locale='en-GB', reduced_motion='reduce'); s.w = w
                s.c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st))); s.c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 9999, later: 0 }))")
                s.p = s.c.new_page(); s.p.on('pageerror', lambda e: errs.append(str(e))); s.p.goto('http://127.0.0.1:%d/index.html' % PORT); s.p.wait_for_timeout(450)
            def A(s, sel): return s.p.evaluate("[].map.call(document.querySelectorAll(%s), function (e) { return (e.innerText || e.textContent).replace(/\\s+/g, ' ').trim(); })" % json.dumps(sel))
            def T(s, sel): return (s.A(sel) or [None])[0]
            def js(s, sel): s.p.evaluate("(function (q) { var e = document.querySelector(q); if (!e) throw new Error('no ' + q); e.click(); })(%s)" % json.dumps(sel)); s.p.wait_for_timeout(120)
            def les(s, k): return s.T('.les[data-k="%s"] h3' % k), s.T('.les[data-k="%s"] > p' % k)
            def wide(s): return s.p.evaluate("document.documentElement.scrollWidth") <= s.w
            def __enter__(s): return s
            def __exit__(s, *a): s.c.close()

        # ---- nothing before eight full weeks
        print('--- when')
        base = {SQ: (3, 100, 10), PD: (3, 80, 10), CU: (3, 30, 10), EX: (3, 20, 10)}; up = lambda i, n=3: {SQ: (n, 100, 6 + i), PD: (n, 80, 6 + i), CU: (3, 30, 10), EX: (3, 20, 10)}
        with Page(log([(d, up(i)) for i, d in enumerate([50, 43, 36, 29, 22, 15, 8, 1])], '')) as g: ok(g.T('.lf-card.wait strong') == 'The first patterns come after eight weeks' and g.p.locator('.lf-card.wait i:not(.o)').count() == 7 and g.p.locator('.lf-card.wait i.o').count() == 1 and g.p.locator('.lf-card.say').count() == 0, 'after seven weeks the card says when the first ones come: seven dots of eight')
        with Page(log([(d, up(i)) for i, d in enumerate([50, 43, 36, 29, 22, 15, 8, 1])], 'say')) as g: ok(g.p.locator('.les').count() == 0 and g.p.locator('.lf-row.m').count() == 4, 'the page itself does not open before')
        with Page(log([(d, up(i)) for i, d in enumerate([57, 50, 43, 36, 29, 22, 15, 8, 1])], '')) as g: n = g.p.locator('.lf-card.say').count(); g.js('.lf-card.say'); ok(n == 1 and g.T('.lv-head h2').lower() == 'what your log says' and g.T('.lf-cap') == 'Found in your 9 workouts. Patterns, not proof.', 'after eight weeks it opens: %s' % g.T('.lf-cap'))
        with Page(log([(d, {SQ: (3, 100, 10)}) for d in weekly(10)], '')) as g: ok(g.p.locator('.lf-card.say, .lf-card.wait').count() == 0 and 'What your log says' not in g.A('.lf-h h3'), 'a log with nothing to tell has no card')

        # ---- what a break cost
        print('--- a break'); ago = [3 + 7 * k for k in range(16, -1, -1) if k != 8]            # weekly, one week left out: 13 days without a workout
        def brk(after, now=0): return [(d - now, {SQ: (3, 100 * f, 10), PD: (3, 80 * f, 10), CU: (3, 30 * f, 10)}) for d, f in zip([a for a in ago if a >= now], [1] * 8 + after)]
        mon = MONTHS[D(3 + 7 * 9 - 1).month - 1]
        with Page(log(brk([0.94, 0.97, 1, 1.01, 1.02, 1.03, 1.03, 1.03]))) as g:
            t, cap = g.les('break'); ok(t == 'Two weeks off cost 6.0%, back after two weeks' and cap == 'Strength week by week, against the last sessions before it. A break is nothing to worry about.', '6%% less in the first week back, 3%% in the second, level in the third: %s' % t)
            ok(g.A('.les[data-k="break"] .lf-name') == ['−6.0%', '+3.0%'] and g.p.evaluate("(document.querySelector('.les .lf-node').getAttribute('d').match(/M/g) || []).length") == 10 and 'Two weeks off' in g.A('.les[data-k="break"] text'), 'the graph has a dot for each of the four weeks before and six after, and names the first and the last: %s' % g.A('.les[data-k="break"] .lf-name'))
            ok([x.get_attribute('data-k') for x in g.p.locator('.les').all()][0] == 'break' and g.wide(), 'a break comes first'); g.p.screenshot(path=os.path.join(SH, 'LS-break.png'), full_page=True)
            g.js('[data-act="lift-up"]'); ok(g.T('.lf-card.say strong') == t, 'and is the one on Lifts home'); g.js('.lf-pills [data-v="all"]'); ok(g.T('#lf-say') == 'Two weeks off in %s cost 6.0%%. You had it back in the third week.' % mon, 'where the whole log is summed up by it: %s' % g.T('#lf-say'))
        with Page(log(brk([0.998, 1, 1, 1, 1, 1, 1, 1]))) as g: ok(g.les('break')[0] == 'Two weeks off cost you nothing', 'a break that cost less than half a percent cost nothing')
        with Page(log(brk([0.95, 1.01, 1.01, 1.02, 1.02, 1.02, 1.02, 1.02]))) as g: ok(g.les('break')[0] == 'Two weeks off cost 5.0%, and only for a week', 'back in the second week: %s' % g.les('break')[0])
        with Page(log(brk([0.9, 0.92, 0.92, 0.93, 0.93, 0.94, 0.94, 0.94]))) as g: ok(g.les('break') == ('Two weeks off cost 10.0%, with a slow way back', 'Strength week by week, against the last sessions before it. It usually takes a few weeks.'), 'not back within six weeks: %s' % g.les('break')[0])
        with Page(log(brk([0.94, 0.96], 35))) as g: ok(g.les('break')[0] == 'Two weeks off cost 6.0%, and you are still coming back', 'two weeks after it: %s' % g.les('break')[0])
        with Page(log(brk([], 49))) as g: ok(g.les('break')[0] is None, 'a break that has not ended is not judged')

        # ---- sets against gain
        print('--- sets, weights, rest'); gain = lambda i: 4 + i; G = round((E(1, 15) / E(1, 4) - 1) * 100)
        with Page(log([(d, {SQ: (12, 100, gain(i)), PD: (12, 80, gain(i)), CU: (3, 30, 10), EX: (3, 20, 10)}) for i, d in enumerate(weekly(12))])) as g:
            t, cap = g.les('work'); ok(t == 'Muscles with ten or more sets a week gained %d%%, the others 0%%' % G and cap.endswith('Give the ones on the left more sets first.'), 'quads and back with 12 sets and a rep more each week, biceps and triceps with 3 sets and the same reps: %s' % t)
            ok(sorted(x for x in g.A('.les[data-k="work"] .lf-name')) == ['Back', 'Biceps', 'Quads', 'Triceps'] and g.wide(), 'one dot a muscle, each with its name')
        with Page(log([(d, {SQ: (12, 100, gain(i)), PD: (12, 80, 10), CU: (3, 30, 10), EX: (3, 20, gain(i))}) for i, d in enumerate(weekly(12))])) as g: ok(g.les('work')[1].endswith('Here the number of sets does not decide it.'), 'when both gained the same it says so: %s' % g.les('work')[0])
        with Page(log([(d, {SQ: (12, 100, gain(i)), PD: (12, 80, gain(i)), CU: (3, 30, 5 + i), EX: (3, 20, 5 + i)}) for i, d in enumerate(weekly(12))])) as g: ok(g.les('work')[0].endswith('gained 32%, the others 31%') and g.les('work')[1].endswith('Here the number of sets does not decide it.'), 'and one point between them is no reason to do more: %s' % g.les('work')[0])
        with Page(log([(d, up(i)) for i, d in enumerate(weekly(12))])) as g: ok(g.les('work')[0] == 'No muscle had ten sets a week', 'and when there is nothing to compare: %s' % g.les('work')[0])

        # ---- how long a weight takes
        with Page(log([(d, {SQ: (3, 100 + 5 * (i // 3), 8), PD: (3, 80 + 5 * (i // 3), 8), CU: (3, 30 + 2.5 * (i // 5), 8), EX: (3, 20 + 2.5 * (i // 5), 8)}) for i, d in enumerate(weekly(16))])) as g:
            t, cap = g.les('pace'); ok(t == 'Big lifts move up every three sessions, small ones every five' and 'give it time' in cap and [len(x) for x in [g.p.locator('.lf-pace > div').nth(k).locator('i').all() for k in (0, 1)]] == [3, 5], 'weights that go up after three and after five sessions: %s' % t); ok(g.wide(), 'nothing sticks out sideways')
        with Page(log([(d, {SQ: (3, 100 + 5 * (i // 4), 8), PD: (3, 80 + 5 * (i // 4), 8), CU: (3, 30 + 2.5 * (i // 4), 8), EX: (3, 20 + 2.5 * (i // 4), 8)}) for i, d in enumerate(weekly(16))])) as g: ok(g.les('pace')[0] == 'Lifts move up every four sessions, big or small', 'and when they do not differ: %s' % g.les('pace')[0])

        # ---- rest days: two workouts on two days running, then two days off
        days = sorted([3 + 4 * k for k in range(16)] + [4 + 4 * k for k in range(16)], reverse=True)                 # first of a pair: after two rest days
        def rests(f, easy=None): return [(d, {SQ: (3, 100, f(i, d)), CU: (3, 30, f(i, d))}, i == easy) for i, d in enumerate(days)]
        def form(ws):
            s = {ex: [(T0 - w[0], E(1, w[1][ex][2])) for w in ws] for ex in (SQ, CU)}; out = {0: [], 2: []}
            for i, w in enumerate(ws):
                if i and not w[2]: out[ws[i - 1][0] - w[0] - 1].append(sum((s[ex][i][1] / trend(s[ex], T0 - w[0]) - 1) * 100 for ex in s) / 2)
            return out
        ws = rests(lambda i, d: (12 if i % 2 == 0 else 10) + (i // 2) % 2); F = form(ws); d = sum(F[2]) / len(F[2]) - sum(F[0]) / len(F[0])
        with Page(log(ws)) as g:
            t, cap = g.les('rest'); ok(t == 'You lift %s more after two rest days' % pct(d)[1:] and cap.startswith('After two rest days you lifted %s more than the day after a workout. That is about two reps' % pct(d)[1:]), 'two reps more after two days off: %s' % t)
            ok(g.A('.lf-rest b') == ['Day after', '2 or more'] and g.A('.lf-rest small') == ['16 workouts', '15 workouts'] and g.p.evaluate("[].map.call(document.querySelectorAll('.lf-rest .lf-past'), function (p) { return (p.getAttribute('d').match(/M/g) || []).length; })") == [16, 15], 'every workout but the first is a dot in its row: %s' % g.A('.lf-rest small')); ok(g.wide(), 'nothing sticks out sideways')
        with Page(log(rests(lambda i, d: 10 + (i // 2 + i % 2) % 3))) as g: ok(g.les('rest')[0] == 'Rest days make no real difference', 'reps that go up and down without a pattern: %s' % (g.les('rest'),))
        ws = rests(lambda i, d: 2 if i == 9 else (12 if i % 2 == 0 else 10) + (i // 2) % 2, 9)
        with Page(log(ws)) as g: ok(g.A('.lf-rest small') == ['15 workouts', '15 workouts'], 'an easy week is left out: %s' % g.A('.lf-rest small'))
        for w, scheme in ((320, 'light'), (390, 'dark')):
            with Page(log(brk([0.94, 0.97, 1, 1.01, 1.02, 1.03, 1.03, 1.03])), w, scheme) as g: ok(g.wide() and not g.p.evaluate("[].some.call(document.querySelectorAll('.les svg'), function (s) { return s.getBoundingClientRect().right > s.closest('.les').getBoundingClientRect().right - 8; })"), 'the graphs stay inside their cards, %d px %s' % (w, scheme))
        ok(not errs, 'no script errors: %s' % errs[:2]); b.close()
finally:
    srv.terminate()
print('\n%d checks failed' % len(fails) if fails else '\nall lesson checks pass'); sys.exit(1 if fails else 0)
