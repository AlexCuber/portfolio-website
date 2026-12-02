"""The consistency strip (smaller squares, slides back up to three years) and the time range on the graph of one
exercise (3M, 1Y, All since December 2026; 6M went with the old Lifts pages)."""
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

        # ---- the time range on the graph of one exercise
        c, pg = page(log(list(range(1, 800, 7)), tab='progress', prog='lifts', ex=IP, liftAt='one'))
        pills = lambda: pg.locator('[data-act="lift-range"]').all_inner_texts(); on = lambda: pg.locator('[data-act="lift-range"][aria-pressed="true"]').inner_text()
        pts = lambda: pg.evaluate("document.querySelector('[data-chart=\"exc\"] svg').innerHTML.length"); dl = lambda: pg.locator('.lens-d').inner_text().strip()
        ok(pills() == ['3M', '1Y', 'All'] and on() == '3M', 'two years of an exercise offer 3M, 1Y and All, and the graph opens on the last three months: %s, %s' % (pills(), on()))
        n3 = pts(); ok(re.fullmatch(r'[+−][\d.]+% in 3 months', dl()), 'the change under the number is counted over the range: %s' % dl())
        hit = pg.evaluate("""[].every.call(document.querySelectorAll('.rseg .opt'), function (b) { b.scrollIntoView({ block: 'center' }); var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
          function at(dy) { var e = document.elementFromPoint(x, y + dy); return e === b || b.contains(e); } return r.width >= 44 && at(-21) && at(21); })""")
        ok(hit, 'each range takes a tap 44 px high')
        js(pg, '[data-act="lift-range"][data-v="1y"]'); n1 = pts()
        ok(on() == '1Y' and n1 > n3 * 1.5 and dl().endswith(' in a year') and pg.evaluate(LS + ".ui.liftRange") == '1y', '1Y draws the last year and is kept (the drawing is %d characters, %d for 3M): %s' % (n1, n3, dl()))
        js(pg, '[data-act="lift-range"][data-v="all"]'); nall = pts()
        ok(on() == 'All' and nall > n1 * 1.3 and re.search(r' since \d+ \w+ \d\d$', dl()), 'All draws the whole history and counts from its first day, with the year: %s' % dl())
        ok(pg.locator('[data-chart="exc"] line.wtick').count() >= 10, 'on Strength each weight increase is a tick under the line (%d of them)' % pg.locator('[data-chart="exc"] line.wtick').count())
        pg.locator('[data-chart="exc"]').scroll_into_view_if_needed(); pg.wait_for_timeout(1200); pg.screenshot(path=os.path.join(SH, 'RG-lifts.png'))
        js(pg, '[data-act="lift-lens"][data-v="wt"]')
        d = pg.evaluate("[].map.call(document.querySelectorAll('[data-chart=\"exc\"] svg path'), function (p) { return p.getAttribute('d'); }).join(' ')")
        ok(on() == 'All' and ' H' in d.replace('H', ' H') and 'V' in d and pg.locator('[data-chart="exc"] line.wtick').count() == 0, 'Weight is drawn as steps, in the same range')
        js(pg, '[data-act="lift-lens"][data-v="vol"]'); nb = pg.locator('[data-chart="exc"] rect.bar').count(); js(pg, '[data-act="lift-range"][data-v="3m"]')
        ok(nb == 115 and 12 <= pg.locator('[data-chart="exc"] rect.bar').count() <= 14, 'Volume has a bar for each of the 115 sessions, and thirteen or so in three months')
        c.close()
        c, pg = page(log(list(range(1, 150, 7)), tab='progress', prog='lifts', ex=IP, liftAt='one', liftRange='1y'))
        ok(pills() == ['3M', 'All'] and on() == '3M', 'five months of history offer only 3M and All; a remembered 1Y falls back to 3M'); c.close()
        c, pg = page(log([1, 8, 15, 22], tab='progress', prog='lifts', ex=IP, liftAt='one'))
        ok(pills() == [] and pg.locator('[data-chart="exc"] svg').count() == 1 and re.search(r' since \d+ \w+$', dl()), 'under three months there is no range switch and the change counts from the first day: %s' % dl()); c.close()
        c, pg = page(log([200, 207, 214, 221], tab='progress', prog='lifts', ex=IP, liftAt='one', liftRange='3m'))
        ok(pg.locator('[data-chart="exc"] svg').count() == 1 and pg.locator('.xh-st .stc').inner_text().strip() == 'Resting' and not errs, 'an exercise with nothing in the range still shows its last two sessions, and reads Resting'); c.close()
        ok(not errs, 'no script errors: %s' % errs[:2])
        b.close()
finally:
    srv.terminate()
print('\n%d checks failed' % len(fails) if fails else '\nall range checks pass'); sys.exit(1 if fails else 0)
