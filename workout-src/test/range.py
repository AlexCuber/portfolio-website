"""How far back: the consistency strip (smaller squares, slides back up to three years), and the range on the pages of
Lifts (4 weeks, 3 months, 1 year, All since 23 Dec 2026) with the breaks and easy weeks named under the graph."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8794
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
LS = "JSON.parse(localStorage.getItem('workout-log-v1'))"
T = datetime.date.today(); D = lambda n: (T - datetime.timedelta(days=n)).isoformat()
IP, LR = 'incline-dumbbell-press', 'cable-lateral-raise'
def log(days, **ui):
    ss = {}
    for i, n in enumerate(days):
        w = 20 + (max(days) - n) // 60
        ss['s%d' % i] = {'v': 2, 'id': 's%d' % i, 'key': 'upperA', 'name': 'Upper A', 'date': D(n), 'startedAt': 1, 'finishedAt': 2, 'dur': 3000, 'core': True, 'notes': '',
                         'entries': [{'n': '1', 'ex': IP, 'name': IP, 'note': '', 'sets': [{'w': w, 'r': 8}] * 3}, {'n': '2', 'ex': LR, 'name': LR, 'note': '', 'sets': [{'w': 5 + w / 10, 'r': 12}] * 3}]}
    u = {'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}; u.update(ui)
    return {'sessions': ss, 'body': {}, 'routines': {}, 'custom': {}, 'settings': {'setupDone': True, 'blockOff': True}, 'ui': u}
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(st, w=390):
            c = b.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 9999, later: 0 }))")
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(700); return c, pg
        js = lambda pg, sel: (pg.evaluate("document.querySelector('%s').click()" % sel.replace("'", "\\'")), pg.wait_for_timeout(350))
        CAL = "(function () { var s = document.getElementById('cal-scroll'), g = s.querySelector('.cal-grid'), i = g.querySelector('i').getBoundingClientRect(), n = g.querySelector('i.now').getBoundingClientRect(), r = s.getBoundingClientRect(); return { sq: i.width, sqh: i.height, weeks: g.children.length / 7, vis: Math.floor((r.width + 3) / 14), left: s.scrollLeft, max: s.scrollWidth - s.clientWidth, nowIn: n.left >= r.left && n.right <= r.right + 1, months: [].map.call(s.querySelectorAll('.cal-months span'), function (x) { return x.textContent; }).filter(Boolean), page: document.documentElement.scrollWidth <= window.innerWidth }; })()"

        # ---- four years of training: three are kept, and the strip slides
        c, pg = page(log(list(range(1, 1500, 5)), tab='progress', prog='overview')); k = pg.evaluate(CAL)
        ok(k['sq'] == 11 and k['sqh'] == 11, 'the squares are 11 px (they were about 14)')
        ok(k['vis'] >= 19, 'about %d weeks fit at once on a 390 px screen (16 before)' % k['vis'])
        ok(k['weeks'] == 157, 'the strip goes back three years and no further (%d weeks)' % k['weeks'])
        ok(k['max'] > 1500 and abs(k['left'] - k['max']) <= 2 and k['nowIn'], 'it opens at the right end, with today in view')
        ok(k['page'], 'the page itself does not get wider')
        yrs = [m for m in k['months'] if re.search(r' \d\d$', m)]; ok(len(yrs) == 3 and all(m.startswith('Jan') for m in yrs), 'each January carries its year: %s' % yrs)
        pg.screenshot(path=os.path.join(SH, 'RG-cal.png'))
        pg.evaluate("document.getElementById('cal-scroll').scrollLeft = 300"); pg.wait_for_timeout(250)
        first = pg.evaluate("(function () { var s = document.getElementById('cal-scroll').getBoundingClientRect(); return [].filter.call(document.querySelectorAll('.cal-grid i.on'), function (i) { var r = i.getBoundingClientRect(); return r.left >= s.left && r.right <= s.right; })[0].title; })()")
        yr = int(re.search(r'(\d{4})', first).group(1)) if re.search(r'\d{4}', first) else None
        ok(yr is not None and yr <= T.year - 2, 'slid to the left it shows workouts from two or more years ago (%s)' % first)
        pg.screenshot(path=os.path.join(SH, 'RG-cal-old.png'))
        js(pg, '[data-act="mus-all"]'); ok(abs(pg.evaluate("document.getElementById('cal-scroll').scrollLeft") - 300) <= 2, 'it stays where it was slid to when the page redraws')
        c.close()
        c, pg = page(log([1, 4, 8, 12, 20]), 320); pg.evaluate("document.querySelector('[data-tab=\"progress\"]').click()"); pg.wait_for_timeout(500); k = pg.evaluate(CAL)
        ok(k['weeks'] == 26 and k['nowIn'] and k['page'], 'a new log shows half a year, also on a 320 px screen'); c.close()

        # ---- how far back the pages of Lifts look: 4 weeks, 3 months, 1 year and All, as many as the log is long
        def lift(st, w=390):
            c, pg = page(st, w); T = lambda q: pg.evaluate("(function (s) { var e = document.querySelector(s); return e ? (e.innerText || e.textContent).replace(/\\s+/g, ' ').trim() : null; })(%s)" % json.dumps(q)); A = lambda q: pg.evaluate("[].map.call(document.querySelectorAll(%s), function (e) { return (e.innerText || e.textContent).trim(); })" % json.dumps(q))
            return c, pg, T, A, lambda: T('.lf-pills [aria-pressed="true"]'), lambda: pg.locator('#lf-vs .lf-stem').count()
        dm = lambda n: '%d %s' % (int(D(n)[8:]), 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()[int(D(n)[5:7]) - 1]) + (' ' + D(n)[2:4] if D(n)[:4] != str(T.year) else '')
        long = list(range(2, 800, 7)); inn = lambda n: sum(1 for d in long if d <= n)
        c, pg, X, A, on, stems = lift(log(long, tab='progress', prog='lifts', ex=IP, liftAt='one'))
        ok(A('.lf-pills button') == ['4 weeks', '3 months', '1 year', 'All'] and on() == '3 months', 'two years of an exercise offer 4 weeks, 3 months, 1 year and All, and open on 3 months: %s, %s' % (A('.lf-pills button'), on()))
        for k, name, n in (('4w', '4 weeks', 28), ('3m', '3 months', 91), ('1y', '1 year', 365), ('all', 'All', long[-1])):
            js(pg, '.lf-pills [data-v="%s"]' % k); ok(on() == name and X('#lf-when') == 'since ' + dm(n) and X('.lf-ax span') == dm(n) and stems() == inn(n) and pg.evaluate(LS + ".ui.liftRange") == k and pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), '%s: %s, %d sessions in the graph of the volume, and it is kept' % (name, X('#lf-when'), stems()))
        ok(pg.evaluate("[].every.call(document.querySelectorAll('.lf-strip span, .lf-strip b'), function (e) { return e.scrollWidth <= e.clientWidth + 1; })") and len([t for t in A('.lf-strip span') if t]) >= 3, 'the weights along the bottom fit their stretches: %s' % A('.lf-strip span')); pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(700); pg.screenshot(path=os.path.join(SH, 'RG-lifts.png'))
        js(pg, '[data-act="lift-up"]'); js(pg, '[data-act="lift-up"]'); ok(on() == 'All' and A('.lf-pills button') == ['4 weeks', '3 months', '1 year', 'All'], 'the pages above share the range'); c.close()
        c, pg, X, A, on, stems = lift(log(list(range(2, 150, 7)), tab='progress', prog='lifts', ex=IP, liftAt='one', liftRange='1y')); ok(A('.lf-pills button') == ['4 weeks', '3 months', 'All'] and on() == 'All', 'five months of history offer no year; a remembered one shows the next longer range: %s' % on()); c.close()
        c, pg, X, A, on, stems = lift(log([1, 8, 15, 22], tab='progress', prog='lifts', ex=IP, liftAt='one')); ok(A('.lf-pills button') == [] and pg.locator('#lf-svg .lf-line').count() == 1 and X('#lf-when') == 'since ' + dm(22), 'under five weeks there is no choice and the change counts from the first day: %s' % X('#lf-when')); c.close()
        c, pg, X, A, on, stems = lift(log([200, 207, 214, 221], tab='progress', prog='lifts', ex=IP, liftAt='one', liftRange='4w')); ok(A('.lf-pills button') == [] and X('#lf-say').startswith('Last trained ' + dm(200) + '.') and stems() == 4, 'a lift with nothing in the shorter ranges shows its whole history: %s' % X('#lf-say')); c.close()

        # ---- breaks and easy weeks are named under the graph
        MK = "(function () { var W = document.getElementById('lf-svg').viewBox.baseVal.width - 40; return [].map.call(document.querySelectorAll('.lf-mark'), function (m) { var q = /M([\\d.]+) [\\d.]+H([\\d.]+)/.exec(m.getAttribute('d')); return [(q[1] - 20) / W, (q[2] - 20) / W]; }); })()"
        ago = [d for d in range(122, 0, -7) if not 70 <= d <= 90]; st = log(ago, tab='progress', prog='lifts', liftRange='all'); easy = 31; [s.update(easy=True) for s in st['sessions'].values() if s['date'] == D(easy)]
        c, pg, X, A, on, stems = lift(st); g = [(ago[i], ago[i + 1]) for i in range(len(ago) - 1) if ago[i] - ago[i + 1] > 10]; m = pg.evaluate(MK); at = lambda n: (122 - n) / 122; e0 = easy + (T - datetime.timedelta(days=easy)).weekday()
        ok(len(g) == 1 and any(abs(a - at(g[0][0] - 1)) < 0.01 and abs(z - at(g[0][1] + 1)) < 0.01 for a, z in m), 'a stretch of %d days without a workout is marked on the line of zero' % (g[0][0] - g[0][1] - 1))
        ok(len(m) == 2 and any(abs(a - max(0, at(e0))) < 0.01 and abs(z - at(e0 - 6)) < 0.01 for a, z in m) and set(A('.lf-ax .m')) == {'%s weeks off' % {3: 'Three', 4: 'Four'}[round((g[0][0] - g[0][1] - 1) / 7)], 'Easy week'}, 'an easy week from Monday to Sunday, and both carry their name: %s' % A('.lf-ax .m'))
        ok(pg.evaluate("(function () { var r = [].map.call(document.querySelectorAll('.lf-ax span'), function (s) { return s.getBoundingClientRect(); }).sort(function (a, b) { return a.left - b.left; }); return r.every(function (q, i) { return !i || q.left >= r[i - 1].right + 2; }); })()"), 'the names stand clear of the dates'); c.close()
        ok(not errs, 'no script errors: %s' % errs[:2])
        b.close()
finally:
    srv.terminate()
print('\n%d checks failed' % len(fails) if fails else '\nall range checks pass'); sys.exit(1 if fails else 0)
