"""Progress, Lifts, as of 23 Dec 2026: what the pages say about a log whose answers can be worked out by hand.

The log is twelve weekly workouts. Seven lifts, one for each thing a lift can be doing:
  Pec deck             40 kg, 12 sets, one rep more every week (4 ... 15)   climbs, and every set hit the top of its range
  Lat pulldown         50 kg, 9 sets, the same reps                         climbs
  Chest-supported row  50 kg x 10, 10, 10 every week                        flat, in a muscle with enough work: go lighter
  Leg extension        60 kg x 14, then 12, 11, 10, 9 in the last four      down, in a muscle with little work: more sets first
  Seated leg curl      40 kg x 12 and 13 in turn                            stands still
  Cable lateral raise  only the last two workouts                           no line yet
  Standing calf raise  only the first eight workouts                        not trained in the last four weeks
Every number on the pages is also worked out a second time in _lifts.py. The workouts are 3, 10, 17 ... days ago, so a run
that passes midnight still has four of them in the last 28 days."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
from _lifts import E, pct, ranges, day
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8769
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
UI = "JSON.parse(localStorage.getItem('workout-log-v1')).ui"
# a control is too small when it is under 44 px and a tap 21 px from its middle lands on something else
SMALL = """[].filter.call(document.querySelectorAll(!document.getElementById('scrim').hidden ? '#sheet button' : '#view button, #view a, #view input, #view select, #bar button'), function (b) {
  var r = b.getBoundingClientRect(); if (!r.width || b.disabled || b.closest('[hidden]') || b.hidden) return false;
  b.scrollIntoView({ block: 'center' }); r = b.getBoundingClientRect(); var x = r.left + r.width / 2, y = r.top + r.height / 2;
  function hit(dx, dy) { var e = document.elementFromPoint(x + dx, y + dy); return !!e && (e === b || b.contains(e)); }
  return (r.height < 44 && !(hit(0, -21) && hit(0, 21))) || (r.width < 44 && !(hit(-21, 0) && hit(21, 0)));
}).map(function (b) { var r = b.getBoundingClientRect(); return (b.dataset.act || b.id || b.className || b.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); })"""
TD = datetime.date.today(); D = lambda n: TD - datetime.timedelta(days=n); T0 = TD.toordinal()
MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
def dm(n): d = D(n); return '%d %s' % (d.day, MON[d.month - 1]) + (' %02d' % (d.year % 100) if d.year != TD.year else '')
GROUP = {'pec-deck': 'Chest', 'lat-pulldown': 'Back', 'chest-supported-row': 'Back', 'leg-extension': 'Quads', 'seated-leg-curl': 'Hamstrings', 'cable-lateral-raise': 'Shoulders', 'standing-calf-raise': 'Calves'}
def craft():
    S = {}; L = {}
    for i in range(12):                                   # i = 0 is the oldest workout, 80 days ago; i = 11 was 3 days ago
        ago = 3 + 7 * (11 - i); d = D(ago); ents = []
        def add(ex, name, n, w, r):
            ents.append({'n': str(len(ents) + 1), 'ex': ex, 'name': name, 'note': '', 'sets': [{'w': w, 'r': r} for _ in range(n)]}); L.setdefault(ex, (GROUP[ex], []))[1].append((T0 - ago, E(w, r)))
        add('pec-deck', 'Pec deck', 12, 40, 4 + i); add('lat-pulldown', 'Lat pulldown', 9, 50, 4 + i); add('chest-supported-row', 'Chest-supported row', 3, 50, 10)
        add('leg-extension', 'Leg extension', 3, 60, 14 if i < 8 else 20 - i); add('seated-leg-curl', 'Seated leg curl', 3, 40, 12 + i % 2)
        if i >= 10: add('cable-lateral-raise', 'Cable lateral raise', 3, 10, 2 + i)
        if i <= 7: add('standing-calf-raise', 'Standing calf raise', 3, 80, 10)
        t = int(datetime.datetime(d.year, d.month, d.day, 17).timestamp()) * 1000
        S['c%02d' % i] = {'id': 'c%02d' % i, 'key': 'upperA', 'name': 'Upper A', 'date': d.isoformat(), 'startedAt': t, 'finishedAt': t + 3600000, 'dur': 3600, 'entries': ents, 'notes': '', 'updatedAt': t, 'v': 1}
    return {'sessions': S, 'body': {}, 'draft': None, 'draftAt': 0, 'dirty': {}, 'settings': {'setupDone': True, 'blockOff': True}, 'ui': {'tab': 'progress', 'prog': 'lifts', 'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}}, L
MON0 = T0 - TD.weekday(); WKS = len({(T0 - 3 - 7 * k - MON0) // 7 for k in range(12)} & set(range(-11, 1))); NOW = 1 if TD.weekday() >= 3 else 0   # calendar weeks in view with a workout, and whether this week has one
LOG, LIFTS = craft(); ALL = ranges(LIFTS, T0 - 80, T0, 0); W4 = ranges(LIFTS, T0 - 80, T0, 28)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(st, w=390, scheme='light'):
            c = b.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme=scheme, locale='en-GB', reduced_motion='reduce')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 9999, later: 0 }))")
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(600); return c, pg
        ok(abs(ALL['lift']['pec-deck'] - (E(40, 15) / E(40, 4) - 1) * 100) < 1e-6 and pct(ALL['lift']['pec-deck']) == '+32.4%', 'by hand: a lift that gains a rep a week has a straight line, so its change is last over first: 40 kg × 15 over 40 kg × 4 is +32.4%')
        for scheme, w in (('light', 390), ('dark', 390), ('light', 320)):
            c, pg = page(LOG, w, scheme)
            tag = '%s-%d' % (scheme, w); wide = lambda: pg.evaluate("document.documentElement.scrollWidth") <= w
            js = lambda sel, wait=120: (pg.evaluate("(function (s) { var e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); })(%s)" % json.dumps(sel)), pg.wait_for_timeout(wait))
            small = lambda: sorted(set(pg.evaluate(SMALL)))
            T = lambda sel: re.sub(r'\s+', ' ', pg.locator(sel).first.inner_text()).strip()
            X = lambda sel: pg.evaluate("document.querySelector(%s).textContent" % json.dumps(sel))          # words inside a graph
            A = lambda sel: [re.sub(r'\s+', ' ', t).strip() for t in pg.locator(sel).all_inner_texts()]
            H = lambda: [t for t in A('.lf-h h3')]
            shot = lambda n: (pg.evaluate("window.scrollTo(0, 0)"), pg.wait_for_timeout(150), pg.screenshot(path=os.path.join(SH, 'LF-%s-%s.png' % (tag, n)), full_page=True))
            fine = lambda: (ok(not small(), 'every control takes a tap over 44 px: %s' % small()[:6]), ok(wide(), 'nothing sticks out sideways'))
            print('--- ' + tag)

            # ---- Lifts home: one number, one sentence, one line
            ok(T('#lf-num') == pct(ALL['all']) and T('#lf-when') == 'since ' + dm(80), 'the page opens on one number: %s %s' % (T('#lf-num'), T('#lf-when')))
            r4 = W4['all']; ok(T('#lf-say') in ('Down %s in the last four weeks.' % pct(r4)[1:], 'Level for the last four weeks.') or T('#lf-say').endswith('with %s in the last four weeks.' % pct(r4)), 'one sentence says how it goes lately (%s in four weeks): %s' % (pct(r4), T('#lf-say')))
            ok(A('.lf-pills button') == ['4 weeks', 'All'] and T('.lf-pills [aria-pressed="true"]') == 'All', 'eleven weeks offer 4 weeks and All; three months is longer than the log')
            rows = [[a, v] for a, v in zip(A('.lf-row.m .lf-n'), A('.lf-row.m .lf-v'))]; want = sorted(([g, v] for g, v in ALL['grp'].items()), key=lambda x: -x[1])
            ok(rows == [[g, pct(v)] for g, v in want] and [r[0] for r in rows][:2] == ['Chest', 'Back'] and dict(rows)['Chest'] == '+32.4%', 'the muscles, best first, each with its change: %s' % rows)
            geo = pg.evaluate("""[].map.call(document.querySelectorAll('.lf-row.m'), function (r) { var t = r.querySelector('.lf-tr'), b = t.querySelector('b').getBoundingClientRect(), R = t.getBoundingClientRect(), i = t.querySelector('i').getBoundingClientRect(), z = parseFloat(getComputedStyle(t).getPropertyValue('--z'));
              return [r.dataset.v, (b.left + b.width / 2 - R.left) / R.width * 100, z, i.width / R.width * 100, t.classList.contains('flat')]; })""")
            hi = max(v for g, v in want); lo = min([v for g, v in want] + [-0.06 * hi]); at = lambda v: (v - lo) / (hi - lo) * 100
            ok(all(abs(x - at(ALL['grp'][g])) < 0.6 and abs(z - at(0)) < 0.1 and abs(ln - abs(at(ALL['grp'][g]) - at(0))) < 0.6 for g, x, z, ln, f in geo), 'as bars from one zero, as long as the number says: %s' % [(g, round(x)) for g, x, z, ln, f in geo])
            ok({g: f for g, x, z, ln, f in geo} == {g: v <= 0.95 for g, v in ALL['grp'].items()} and dict((g, f) for g, x, z, ln, f in geo)['Quads'], 'a hollow grey dot stands still or is down, a filled one is up')
            ok(T('.lf-off .lf-row') == 'Shoulders 2 of 3 sessions' and pg.locator('.lf-off .lf-row').count() == 1, 'a muscle whose only lift is new has no number yet: %s' % T('.lf-off .lf-row'))
            still = [g for g, v in want if abs(v) < 1.75]; ok(T('.lf-hr h3') == 'Chest leads. Quads are down.', 'the heading says what the bars show: %s' % T('.lf-hr h3'))
            do = [[T_ for T_ in t.split('\n') if T_] for t in pg.locator('.lf-do').all_inner_texts()]
            ok([x[:2] for x in do] == [['Every set hit 15', 'Pec deck'], ['Every set hit 12', 'Lat pulldown'], ['Flat for eleven sessions', 'Chest-supported row'], ['Little work, no change', 'Quads']], 'Do next: what goes up, then the flat lift, then the muscle with little work: %s' % [x[:2] for x in do])
            ok([''.join(x[2:]) for x in do] == ['4042.5kgnext time', '5052.5kgnext time', '5045kgfor two weeks, then build back', '310setsa week, for the next month'], 'each from what to what: %s' % [' '.join(x[2:]) for x in do])
            ok(A('.lf-links button') == ['All 7 lifts', 'Personal bests'], 'every lift and the records are one tap away')
            ok(pg.locator('.lf-card.say, .lf-card.wait').count() == 1, 'What your log says has its card'); fine(); shot('home')

            # ---- the same page over four weeks
            js('.lf-pills [data-v="4w"]')
            ok(pg.evaluate(UI + ".liftRange") == '4w' and T('#lf-num') == pct(W4['all']) and T('#lf-when') == 'since ' + dm(28), 'four weeks counts from 28 days ago and is kept: %s %s' % (T('#lf-num'), T('#lf-when')))
            rows = dict(zip(A('.lf-row.m .lf-n'), A('.lf-row.m .lf-v'))); ok(rows == {g: pct(v) for g, v in W4['grp'].items()} and rows['Chest'] == pct((E(40, 15) / E(40, 15 - 25 / 7) - 1) * 100), 'and the muscles are counted anew: chest %s, by hand 15 reps over 11.4' % rows['Chest'])
            ok(sorted(A('.lf-off .lf-row')) == ['Calves Last ' + dm(31), 'Shoulders 2 of 3 sessions'], 'a muscle not trained in the range says when it was: %s' % A('.lf-off .lf-row')); js('.lf-pills [data-v="all"]')

            # ---- one muscle
            js('.lf-row[data-v="Back"]')
            ok(pg.evaluate("document.getElementById('bar').hidden") and pg.evaluate("document.body.classList.contains('lv-deep')") and pg.locator('[data-act="prog"]').count() == 0, 'a muscle is its own page: no app header and no section switch')
            ok(T('.lv-back') == 'Lifts' and T('.lv-head h2').lower() == 'back' and T('.lift-nav small') == '2 of 6', 'its head: back to Lifts, where it stands among the muscles, the name')
            ok(T('#lf-num') == pct(ALL['grp']['Back']), 'the number is the one its row had: %s' % T('#lf-num'))
            ok(T('#lf-say') == 'Lat pulldown leads. Chest-supported row has been flat for eleven sessions.', 'the sentence names the lift that leads and the one that is flat: %s' % T('#lf-say'))
            ok(H()[0] == 'The two lifts behind it' and [[a, v] for a, v in zip(A('.lf-row.x .lf-n'), A('.lf-row.x .lf-v'))] == [['Lat pulldown', '+32.4%'], ['Chest-supported row', '0%']] and A('.lf-row.x .lf-c') == ['50 kg × 4 50 kg × 15', '50 kg × 10 50 kg × 10'], 'its lifts with their change and their first and last best set: %s' % A('.lf-row.x .lf-c'))
            dots = pg.evaluate("[].map.call(document.querySelectorAll('.lf-work svg path'), function (p) { return (p.getAttribute('d').match(/M/g) || []).length; })")
            ok(H()[1] == '12 hard sets a week' and 'average of the last four weeks' in T('.lf-work .lf-h p') and dots[1] + dots[2] == 12 * WKS and dots[2] == 12 * NOW and dots[0] == 10 * (12 - WKS), 'one dot is one set: 12 sets in each of the %d weeks in view with a workout (%d dots, %d open for this week)' % (WKS, dots[1] + dots[2], dots[0]))
            fine(); shot('muscle'); js('[data-act="lift-up"]'); js('.lf-row[data-v="Quads"]')
            ok(T('#lf-say') == 'Only 3 hard sets a week. More sets is the first thing to try.' and H()[1] == 'Only 3 hard sets a week', 'a muscle with little work and no gain says that first: %s' % T('#lf-say'))
            dots = pg.evaluate("[].map.call(document.querySelectorAll('.lf-work svg path'), function (p) { return (p.getAttribute('d').match(/M/g) || []).length; })"); ok(dots[1] + dots[2] == 3 * WKS and dots[0] == 7 * WKS + 10 * (12 - WKS), 'three dots a week are filled and seven are open: %s' % dots)
            js('[data-act="lift-up"]')

            # ---- one lift that is ready to go up
            js('.lf-row[data-v="Chest"]'); js('.lf-row[data-ex="pec-deck"]')
            ok(T('.lv-back') == 'Chest' and T('.lv-head h2').lower() == 'pec deck' and pg.locator('.lift-nav').count() == 0, 'the page of a lift leads back to its muscle; a muscle with one lift has no arrows')
            ok(T('#lf-num') == '+32.4%' and T('#lf-say') == 'From 40 kg × 4 to 40 kg × 15. Orange marks a record.', 'one number, and what it was made of: %s' % T('#lf-say'))
            n = pg.evaluate("['.lf-bead', '.lf-rec'].map(function (s) { var p = document.querySelector('#lf-svg ' + s); return p ? (p.getAttribute('d').match(/M/g) || []).length : 0; })"); ok(n == [1, 11], 'every session is a dot: the first is plain, the eleven after it each set a record: %s' % n)
            ok(A('.lf-strip span') == ['40 kg'], 'the weight runs along the bottom: %s' % A('.lf-strip span'))
            ok(H() == ['Next time: 42.5 kg', 'Volume: 7,200 kg last time', 'Still on the first weight', 'Last sessions', 'Records'] and T('.lf-nx .lf-h p') == 'Every set reached 15. Start again from 10 reps.', 'then what to do next, the volume, how long the weight took, the sessions and the records: %s' % H())
            ok(pg.locator('.lf-nx .lf-set').count() == 3 and pg.locator('.lf-nx .lf-dots i').count() == 45 and pg.locator('.lf-nx .lf-dots i.o').count() == 0 and A('.lf-nx .lf-set > b') == ['15'] * 3, 'the three planned sets as 15 dots each, none missing')
            stem = pg.evaluate("[].map.call(document.querySelectorAll('#lf-vs .lf-stem'), function (p) { var m = /V([\\d.]+)/.exec(p.getAttribute('d')), b = /M[\\d.]+ ([\\d.]+)/.exec(p.getAttribute('d')); return [b[1] - m[1], p.getAttribute('class')]; })"); vol = [40 * 12 * r for r in range(4, 16)]
            ok(len(stem) == 12 and all(abs(h / stem[-1][0] - v / vol[-1]) < 0.02 for (h, k), v in zip(stem, vol)) and stem[-1][1].endswith('top') and X('#lf-vs text') == '7,200 kg', 'the volume of every session is a line from zero, as long as weight × reps over its sets; the biggest is orange and carries its number: %s' % [round(h) for h, k in stem])
            ok(A('.lf-cl b') == ['42.5 kg', '40 kg'] and T('.lf-cl.cur small') == '12 sessions' and pg.locator('.lf-cl.cur i').count() == 12, 'twelve sessions at the first weight, the next one waits above it')
            ok(A('.lf-ses span')[0] == dm(3) and A('.lf-ses em') == ['+12 reps'] * 4 and T('[data-act="sess-all"]') == 'All 12 sessions', 'the last four sessions, each against the one before: %s' % A('.lf-ses em'))
            js('[data-act="sess-all"]'); ok(pg.locator('.lf-ses').count() == 12 and A('.lf-ses em')[-1] == 'First' and T('[data-act="sess-all"]') == 'Show fewer', 'all twelve on a tap'); js('[data-act="sess-all"]')
            ok(A('.lf-recs b') == ['40 kg', '40 × 15', '7,200 kg'] and A('.lf-recs span') == ['Heaviest', 'Best set', 'Biggest session'] and A('.lf-recs small') == [dm(80), dm(3), dm(3)], 'the three records with their dates: %s' % A('.lf-recs b'))
            fine(); shot('lift'); js('.lf-ses')
            ok(T('#sheet h2').lower() == (lambda d: '%s %d %s' % ('Mon Tue Wed Thu Fri Sat Sun'.split()[d.weekday()], d.day, MON[d.month - 1]))(D(3)).lower() and T('.lf-sh') == 'Twelve reps more than on %s.' % dm(10), 'a session opens as a sheet that says how it went: %s' % T('.lf-sh'))
            ok(pg.locator('#sheet .lf-set').count() == 12 and pg.locator('#sheet .lf-set').first.locator('i.p').count() == 14 and pg.locator('#sheet .lf-set').first.locator('i:not(.p):not(.o)').count() == 1 and T('.lf-key') == 'New since last time', 'each set as dots: 14 it had last time and one new')
            ok([t.split('\n') for t in pg.locator('.lf-facts > div').all_inner_texts()] == [['Workout', 'Upper A'], ['Started', '17:00'], ['Rest days before', '6']], 'with the workout, its start and the rest days before it'); fine()
            js('#sheet [data-act="open-session"]'); ok('Lat pulldown' in T('#sheet'), 'the whole workout is one tap further'); js('#sheet [data-act="sheet-x"]'); js('[data-act="lift-up"]'); js('[data-act="lift-up"]')

            # ---- a flat lift, from Do next
            js('.lf-do[data-ex="chest-supported-row"]')
            ok(T('.lv-back') == 'Lifts' and T('#lf-num') == '0%' and T('#lf-say') == 'No better set in the last eleven sessions.', 'a card of Do next opens the lift, and its way back is Lifts: %s' % T('#lf-say'))
            ok(H()[0] == 'Go lighter for two weeks' and re.sub(r'\s+', '', T('.lf-nx .lf-ft')) == '5045kg' and T('.lf-nx .s') == '12 reps a set, then build back up', 'it says to go lighter: 50 to 45 kg'); js('[data-act="lift-up"]'); ok(pg.locator('.lf-row.m').count() == 5, 'back returns to Lifts')
            js('.lf-row[data-v="Quads"]'); js('.lf-row[data-ex="leg-extension"]'); ok(H()[0] == 'More sets first' and re.sub(r'\s+', '', T('.lf-nx .lf-ft')) == '310sets' and T('.lf-nx .s') == 'a week for quads, for the next month', 'the lift of a muscle with little work gets the same advice as the muscle: %s' % T('.lf-nx .s'))
            js('[data-act="lift-up"]'); js('[data-act="lift-up"]')

            # ---- every lift, and a lift without a line
            js('[data-act="lift-all"]')
            order = sorted(ALL['lift'], key=lambda e: -ALL['lift'][e]); names = pg.evaluate("[].map.call(document.querySelectorAll('#lf-list .lf-row'), function (r) { return r.dataset.ex; })")
            ok(T('.lv-head h2').lower() == 'all 7 lifts' and [round(ALL['lift'].get(e, -99), 1) for e in names] == [round(ALL['lift'][e], 1) for e in order] + [-99] and names[-1] == 'cable-lateral-raise', 'All lifts runs from the biggest gain down, the new one last: %s' % names)
            ok(A('#lf-list .lf-v') == [pct(ALL['lift'][e]) for e in names[:-1]], 'with the same numbers: %s' % A('#lf-list .lf-v'))
            pg.fill('#lift-q', 'ro'); pg.wait_for_timeout(100); ok(A('#lf-list .lf-n') == ['Chest-supported row'], 'the search finds a lift by its name'); pg.fill('#lift-q', 'quads'); pg.wait_for_timeout(100); ok(A('#lf-list .lf-n') == ['Leg extension'] and pg.evaluate("document.activeElement.id") == 'lift-q', 'or by its muscle, and keeps the keyboard open')
            pg.fill('#lift-q', 'zzz'); pg.wait_for_timeout(100); ok(T('#lf-list') == 'No lift with that name.', 'and says when there is none'); pg.fill('#lift-q', ''); pg.wait_for_timeout(100); fine(); shot('all')
            js('#lf-list [data-ex="cable-lateral-raise"]')
            ok(T('.lv-back') == 'All lifts' and T('.lf-num b') == '10 kg × 13' and T('.lf-say') == 'The line starts after one more session.' and pg.locator('#lf-svg').count() == 0, 'a lift with two sessions shows its last best set and what it takes to get a line: %s' % T('.lf-say'))
            ok(H() == ['Six reps to go, then 12.5 kg', 'Last sessions'] and pg.locator('.lf-nx .lf-dots i.o').count() == 6, 'it already says what is missing: %s' % H()); fine(); js('.lf-ses'); ok(T('.lf-sh') == 'Three reps more than on %s.' % dm(10) and pg.locator('#sheet .lf-dots i:not(.p):not(.o)').count() == 3, 'and compares its two sessions set by set: %s' % T('.lf-sh')); js('#sheet [data-act="sheet-x"]')
            js('[data-act="lift-up"]'); ok(pg.locator('#lf-list').count() == 1, 'back returns to All lifts')
            js('#lf-list [data-ex="standing-calf-raise"]'); ok(T('#lf-say') == 'Last trained %s.' % dm(31) and H()[0].startswith('Next time: '), 'a lift not trained for a month says so, and what to start with: %s, %s' % (T('#lf-say'), H()[0])); js('[data-act="lift-up"]'); js('[data-act="lift-up"]')

            # ---- how it is worked out, and Personal bests
            js('[data-act="lift-info"]'); ok(A('#sheet dt') == ['A lift', 'A muscle', 'Overall', 'Zero'] and 'weight × (1 + reps ÷ 30)' in T('#sheet dl'), 'the i button says what the line shows, with the formula'); fine(); js('#sheet [data-act="sheet-x"]')
            js('[data-act="lift-pb"]'); ok(pg.locator('.pbweeks').count() == 1 and T('.lv-back') == 'Lifts', 'Personal bests has its own page');
            # the bars tell the truth: twice the records, twice the height (until 26 Dec everything above two thirds of the highest was cut to one height)
            hb = pg.evaluate("[].map.call(document.querySelectorAll('.pbw:not(.none)'), function (b) { return [+b.querySelector('b').textContent, b.querySelector('i').getBoundingClientRect().height]; })"); mx = max([x[0] for x in hb] or [1]); top = max([x[1] for x in hb] or [0])
            ok(len(hb) > 2 and all(abs(x[1] - max(0.12, x[0] / mx) * top) < 1 for x in hb), 'every bar of the weeks is as high as its number says: %s' % [(x[0], round(x[1])) for x in hb]); ok(wide(), 'nothing sticks out sideways'); js('[data-act="lift-up"]')

            # ---- Overview gives the same advice, and says which muscle groups are on target
            js('[data-act="prog"][data-v="overview"]'); att = [t.split('\n') for t in pg.locator('.att-row').all_inner_texts()]
            ok(['Chest-supported row is stuck', 'Try 45 kg × 12 for 2 weeks'] in att and ['Leg extension is stuck', 'More sets for quads first'] in att, 'Overview says the same about the two: %s' % att[:3])
            ok(A('[data-act="mus-win"]') == ['Last 7 days', '4-week average', 'On target'] and T('[data-act="mus-win"][aria-pressed="true"]') == 'Last 7 days', 'Hard sets per muscle has one switch of three; it opens on the sets')
            ok(pg.evaluate("[].every.call(document.querySelectorAll('[data-act=\"mus-win\"]'), function (b) { return b.scrollWidth <= b.clientWidth + 1; })"), 'the three names fit their buttons')
            js('[data-act="mus-win"][data-v="tgt"]')
            ok(pg.evaluate(UI + ".musWin") == 'tgt' and T('.tgt-h') == '2 of 10 muscle groups on target' and T('.tgt .cap') == 'Hard sets a week against your 10–20 target', 'On target counts the groups inside 10–20 sets a week: %s' % T('.tgt-h'))
            fig = pg.evaluate("document.querySelector('.mm.solo svg').innerHTML")
            ok('var(--bb-fill)' in fig and 'var(--st-under)' in fig and A('.tgt-key span') == ['In range', 'Under target', 'Not tracked'], 'the figure is coloured by in range and under target, with a key')
            names = A('.tgt-list .trow > b'); sets = dict(zip(names, A('.tgt-list .trow small')))
            ok(T('.tgt-list .bd-h') == 'Under target 8' and set(names) == {'Triceps', 'Glutes', 'Calves', 'Core', 'Biceps', 'Shoulders', 'Quads', 'Hamstrings'} and sets['Biceps'] == '6 sets' and sets['Quads'] == '3 sets' and sets['Calves'] == '0 sets', 'the groups under target with their sets; a set counts for a helping muscle by its share, so biceps have (9 + 3) × ½: %s' % sets)
            fine(); pg.evaluate("document.querySelector('.tgt').scrollIntoView({ block: 'start' })"); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(SH, 'LF-%s-target.png' % tag))
            js('.tgt-list button.trow[data-v="Quads"]'); ok(pg.evaluate(UI + ".prog") == 'lifts' and T('.lv-head h2').lower() == 'quads', 'a tap on Quads opens its page on Lifts')
            pg.reload(); pg.wait_for_timeout(600); ok(T('.lv-head h2').lower() == 'quads', 'the place is remembered after a reload')
            js('[data-act="lift-up"]'); js('[data-act="prog"][data-v="overview"]'); ok(pg.locator('.tgt').count() == 1, 'and so is On target'); c.close()

        # ---- other kinds of lift: a pull-up with added weight (body weight 80 kg), a hold, and a move logged without weight
        print('--- other kinds'); S = {}
        for i in range(4):
            d = D(3 + 7 * (3 - i)).isoformat()
            S['k%d' % i] = {'id': 'k%d' % i, 'key': 'upperB', 'name': 'Upper B', 'date': d, 'startedAt': 1, 'finishedAt': 2, 'dur': 1800, 'notes': '', 'updatedAt': 1, 'v': 1, 'entries': [
                {'n': '1', 'ex': 'pull-up', 'name': 'Pull-up', 'note': '', 'sets': [{'w': 10, 'r': 6 + i} for _ in range(3)]}, {'n': '2', 'ex': 'plank', 'name': 'Plank', 'note': '', 'sets': [{'w': 0, 'r': 30 + 5 * i} for _ in range(2)]}, {'n': '3', 'ex': 'gone-1', 'name': 'Old band move', 'note': '', 'sets': [{'w': 0, 'r': 10 + i} for _ in range(2)]}]}
        wd = D(5).isoformat()
        c, pg = page({'sessions': S, 'body': {wd: {'date': wd, 'weight': 80}}, 'draft': None, 'draftAt': 0, 'dirty': {}, 'settings': {'setupDone': True, 'blockOff': True}, 'ui': {'tab': 'progress', 'prog': 'lifts', 'liftAt': 'one', 'ex': 'pull-up', 'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}})
        T = lambda sel: re.sub(r'\s+', ' ', pg.locator(sel).first.inner_text()).strip(); A = lambda sel: [re.sub(r'\s+', ' ', t).strip() for t in pg.locator(sel).all_inner_texts()]
        js = lambda sel: (pg.evaluate("document.querySelector(%s).click()" % json.dumps(sel)), pg.wait_for_timeout(150))
        ok(T('#lf-num') == pct((E(10, 9, 80) / E(10, 6, 80) - 1) * 100) == '+8.3%' and T('#lf-say').startswith('From +10 kg × 6 to +10 kg × 9.'), 'a pull-up with +10 kg at 80 kg: 90 × (1 + 9 ÷ 30) over 90 × (1 + 6 ÷ 30) is +8.3%%: %s' % T('#lf-say'))
        ok(A('.lf-recs b') == ['+10 kg', '+10 × 9', '27 reps'] and T('#lf-vh') == 'Volume: 27 reps last time' and A('.lf-strip span') == ['+10 kg'], 'its records and volume: %s, %s' % (A('.lf-recs b'), T('#lf-vh')))
        js('[data-act="lift-up"]'); js('[data-act="lift-up"]'); js('.lf-row[data-v="Core"]'); js('.lf-row[data-ex="plank"]')
        ok(T('#lf-num') == pct(((1 + 45 / 120) / (1 + 30 / 120) - 1) * 100) == '+10.0%' and T('#lf-say').startswith('From 30 s to 45 s.') and T('#lf-vh') == 'Volume: 90 s last time', 'a hold from 30 to 45 seconds, four seconds as one rep, is +10.0%%: %s' % T('#lf-say'))
        ok('seconds to go' in T('.lf-nx h3') and 'One dot is five' in T('.lf-nx .lf-h p') and A('.lf-recs span') == ['Longest hold', 'Most in a session'], 'its next step counts in seconds: %s' % T('.lf-nx h3'))
        js('[data-act="lift-up"]'); js('[data-act="lift-up"]'); js('.lf-row[data-v="Other"]')
        ok(T('.lv-head h2').lower() == 'other lifts' and T('#lf-say') == 'From 10 reps to 13 reps.' and pg.locator('.lf-work').count() == 0, 'an exercise that was deleted is kept under Other lifts, and one logged without weight counts its reps: %s' % T('#lf-say'))
        js('[data-act="lift-up"]'); js('[data-act="lift-info"]'); ok('four seconds count as one rep' in T('#sheet dl') and 'Your body weight counts' in T('#sheet dl'), 'the i button explains holds and body weight when the log has them'); c.close()

        # ---- four lifts, each on its own day of the week and each gaining a rep a week: their average goes on as it did.
        #      Without the stretch at its end every line bends a week before today, because most lifts wait for their day
        S = {}; four = (('pec-deck', 1), ('lat-pulldown', 3), ('leg-extension', 5), ('seated-leg-curl', 6)); L4 = {ex: (GROUP[ex], [(T0 - off - 7 * (7 - k), E(40, 6 + k)) for k in range(8)]) for ex, off in four}
        for ex, off in four:
            for k in range(8): S['%s%d' % (ex, k)] = {'id': '%s%d' % (ex, k), 'key': 'free', 'name': 'Workout', 'date': D(off + 7 * (7 - k)).isoformat(), 'startedAt': 1, 'finishedAt': 2, 'dur': 1800, 'notes': '', 'updatedAt': 1, 'v': 1, 'entries': [{'n': '1', 'ex': ex, 'name': ex, 'note': '', 'sets': [{'w': 40, 'r': 6 + k}] * 3}]}
        c, pg = page({'sessions': S, 'body': {}, 'draft': None, 'draftAt': 0, 'dirty': {}, 'settings': {'setupDone': True, 'blockOff': True}, 'ui': {'tab': 'progress', 'prog': 'lifts', 'liftRange': 'all', 'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}})
        P = [float(q.split()[1]) for q in re.split('[ML]', pg.evaluate("document.querySelector('.lf-line').getAttribute('d')"))[1:]]; y = lambda n: (lambda i: P[int(i)] + (P[min(60, int(i) + 1)] - P[int(i)]) * (i % 1))(60 * (1 - n / 55)); last, before = y(7) - y(0), y(14) - y(7)
        ok(len(P) == 61 and before > 5 and 0.93 < last / before < 1.07, 'four lifts on four days of the week, each gaining steadily: the overall line rises as much in the last week as in the one before (%.1f and %.1f px)' % (last, before))
        ok(pg.locator('#lf-num').inner_text() == pct(ranges(L4, T0 - 55, T0, 0)['all']), 'and its number is the average of the four: %s' % pg.locator('#lf-num').inner_text()); c.close()

        # ---- sets that get heavier within a session: each row is called by its weight, and its dots stop before the number
        ROW = "[].map.call(document.querySelectorAll('%s .lf-set'), function (q) { var d = q.querySelectorAll('.lf-dots i'), n = q.querySelector('b').getBoundingClientRect(), t = q.querySelector('span'); return [t.textContent, d.length, Math.round(n.left - d[d.length - 1].getBoundingClientRect().right), t.scrollWidth <= t.clientWidth + 1]; })"
        S = {'r%d' % i: {'id': 'r%d' % i, 'key': 'lowerA', 'name': 'Lower A', 'date': D(3 + 7 * (3 - i)).isoformat(), 'startedAt': 1, 'finishedAt': 2, 'dur': 1800, 'notes': '', 'updatedAt': 1, 'v': 1, 'entries': [
            {'n': '1', 'ex': 'leg-press', 'name': 'Leg press', 'note': '', 'sets': [{'w': 102.5, 'r': 19 + i}, {'w': 120, 'r': 9 + (i > 1)}, {'w': 120, 'r': 8 + (i > 2)}]}, {'n': '2', 'ex': 'pull-up', 'name': 'Pull-up', 'note': '', 'sets': [{'w': 0, 'r': 12}, {'w': 5, 'r': 7 + i}, {'w': 7.5, 'r': 6}]}]} for i in range(4)}
        for w in (390, 320):
            print('--- sets at different weights, %d' % w); c, pg = page({'sessions': S, 'body': {}, 'draft': None, 'draftAt': 0, 'dirty': {}, 'settings': {'setupDone': True, 'blockOff': True}, 'ui': {'tab': 'progress', 'prog': 'lifts', 'liftAt': 'one', 'ex': 'leg-press', 'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}}, w)
            T = lambda sel: re.sub(r'\s+', ' ', pg.locator(sel).first.inner_text()).strip(); js = lambda sel: (pg.evaluate("document.querySelector(%s).click()" % json.dumps(sel)), pg.wait_for_timeout(200))
            r = pg.evaluate(ROW % '#view'); ok([q[0] for q in r] == ['102.5 kg', '120 kg', '120 kg'] and r[0][1] == 22 and all(q[2] >= 4 and q[3] for q in r), 'leg press at 102.5, 120 and 120 kg: %s' % r)
            ok(T('.lf-ses b') == '102.5 kg × 22 · 120 kg × 10, 9' and pg.evaluate("[].every.call(document.querySelectorAll('.lf-ses b span'), function (s) { return s.getClientRects().length === 1; })") and pg.evaluate("document.documentElement.scrollWidth") <= w, 'the list of sessions breaks between two weights, not inside one: %s' % T('.lf-ses b'))
            js('.lf-ses'); r = pg.evaluate(ROW % '#sheet'); ok([q[0] for q in r] == ['102.5 kg', '120 kg', '120 kg'] and all(q[2] >= 4 and q[3] for q in r) and pg.locator('#sheet .lf-dots i:not(.p):not(.o)').count() == 2 and T('.lf-sh').startswith('Two reps more than on '), 'the session compares each weight with the same one of last time: %s, %s' % (T('.lf-sh'), r)); js('#sheet [data-act="sheet-x"]')
            js('[data-act="lift-up"]'); js('[data-act="lift-up"]'); js('[data-act="lift-all"]'); js('#lf-list [data-ex="pull-up"]'); r = pg.evaluate(ROW % '#view'); ok([q[0] for q in r] == ['Body', '+5 kg', '+7.5 kg'] and all(q[2] >= 4 and q[3] for q in r), 'pull-ups, the first set without extra weight: %s' % r); c.close()
        ok(not errs, 'no script errors: %s' % errs[:2]); b.close()
finally:
    srv.terminate()
print('\n%d checks failed' % len(fails) if fails else '\nall lift checks pass'); sys.exit(1 if fails else 0)
