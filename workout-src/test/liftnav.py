"""Progress, Lifts: moving through the pages and reading the graphs, with 24 weeks of an invented log.

What the pages say is checked in lifts.py. Here: the number in a row is the number of the page it opens, on every page and
in every range; each page has one way back, which leads to where you came from; the graph is read by touch, mouse and
keyboard; the line of a row turns into the line of the page it opens; the map; the search; the advice on Overview."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8801
PLAN = json.load(open(os.path.join(ROOT, '..', 'src', 'plan.json')))
exec('def seed' + open(os.path.join(ROOT, 'look.py')).read().split('def seed')[1].split('async def main')[0])
exec('SMALL' + open(os.path.join(ROOT, 'lifts.py')).read().split('\nSMALL')[1].split('\nTD =')[0])
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
UI = "JSON.parse(localStorage.getItem('workout-log-v1')).ui"
def log(**ui):
    st = seed(24); st['settings'] = {'setupDone': True, 'blockOff': True}; st['ui'] = dict({'tab': 'progress', 'prog': 'lifts', 'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}, **ui); return st
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(st, w=390, h=844, scheme='light', still=True, touch=True):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if touch else 1, has_touch=touch, is_mobile=touch, service_workers='block', color_scheme=scheme, locale='en-GB', reduced_motion='reduce' if still else 'no-preference')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 9999, later: 0 }))")
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(700); return c, pg
        def tools(pg, w):
            js = lambda sel, wait=60: (pg.evaluate("(function (s) { var e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); })(%s)" % json.dumps(sel)), pg.wait_for_timeout(wait))
            T = lambda sel: pg.evaluate("(function (s) { var e = document.querySelector(s); return e ? e.innerText.replace(/\\s+/g, ' ').trim() : null; })(%s)" % json.dumps(sel))
            A = lambda sel: pg.evaluate("[].map.call(document.querySelectorAll(%s), function (e) { return e.innerText.replace(/\\s+/g, ' ').trim(); })" % json.dumps(sel))
            name = lambda: (T('.lv-head h2') or '').lower()
            fine = lambda: (ok(not pg.evaluate(SMALL), 'every control takes a tap over 44 px: %s' % sorted(set(pg.evaluate(SMALL)))[:6]), ok(pg.evaluate("document.documentElement.scrollWidth") <= w, 'nothing sticks out sideways'))
            return js, T, A, name, fine
        Y = lambda pg: pg.evaluate("Math.round(window.scrollY)")

        # ---- every row against the page it opens, in every range
        print('--- numbers'); c, pg = page(log()); js, T, A, name, fine = tools(pg, 390)
        ok(A('.lf-pills button') == ['4 weeks', '3 months', 'All'] and T('.lf-pills [aria-pressed="true"]') == '3 months', 'five and a half months offer 4 weeks, 3 months and All, and open on 3 months')
        for rg in ('4w', '3m', 'all'):
            js('.lf-pills [data-v="%s"]' % rg); say = T('#lf-when'); bad = []; n = 0
            for g, v in pg.evaluate("[].map.call(document.querySelectorAll('.lf-row.m'), function (r) { return [r.dataset.v, r.querySelector('.lf-v').textContent]; })"):
                js('.lf-row.m[data-v="%s"]' % g, 0); n += 1
                if T('#lf-num') != v or not T('#lf-when').startswith('since') or T('.lf-pills [aria-pressed="true"]') != {'4w': '4 weeks', '3m': '3 months', 'all': 'All'}[rg]: bad.append([g, v, T('#lf-num')])
                for ex, x in pg.evaluate("[].map.call(document.querySelectorAll('.lf-row.x'), function (r) { return [r.dataset.ex, r.querySelector('.lf-v').textContent]; })"):
                    js('.lf-row.x[data-ex="%s"]' % ex, 0); n += 1
                    if T('#lf-num') != x or T('.lv-back').lower() != g.lower(): bad.append([g, ex, x, T('#lf-num'), T('.lv-back')])
                    js('[data-act="lift-up"]', 0)
                js('[data-act="lift-up"]', 0)
            js('[data-act="lift-all"]', 0); every = pg.evaluate("[].map.call(document.querySelectorAll('#lf-list .lf-row.x'), function (r) { return [r.dataset.ex, r.querySelector('.lf-v').textContent]; })")
            for ex, x in every:
                js('#lf-list .lf-row[data-ex="%s"]' % ex, 0); n += 1
                if T('#lf-num') != x or T('.lv-back') != 'All lifts': bad.append(['all', ex, x, T('#lf-num'), T('.lv-back')])
                js('[data-act="lift-up"]', 0)
            js('[data-act="lift-up"]', 0); ok(n > 50 and not bad and T('#lf-when') == say, '%s, %s: all %d rows of Lifts, the muscles and All lifts have the number of the page they open, and each way back says where it leads: %s' % (rg, say, n, bad[:3]))

        # ---- one place after another
        js('.lf-pills [data-v="3m"]'); rows = A('.lf-row.m .lf-n'); print('--- places')
        ok(not pg.evaluate("document.getElementById('bar').hidden") and pg.locator('[data-act="prog"]').count() == 4 and pg.locator('.lf-row.m').count() >= 9, 'Lifts home has the app header, the section switch and %d muscles' % len(rows)); fine()
        pg.evaluate("window.scrollTo(0, 420)"); pg.wait_for_timeout(150); y0 = Y(pg); js('.lf-row.m[data-k="3"]'); ok(name() == rows[3].lower() and Y(pg) == 0 and T('.lift-nav small') == '4 of %d' % len(rows), 'the fourth muscle opens at its top as 4 of %d' % len(rows)); fine()
        seen = [name()]
        for _ in rows[1:]: js('.lift-nav [data-step="1"]'); seen.append(name())
        ok(seen == [r.lower() for r in rows[3:] + rows[:3]] and pg.evaluate("document.activeElement.dataset.step") == '1', 'the right arrow goes through the muscles in the order of the list and round; it keeps the focus'); js('.lift-nav [data-step="-1"]'); ok(name() == rows[1].lower(), 'the left arrow goes the other way')
        js('.lift-nav [data-step="1"]'); js('.lift-nav [data-step="1"]'); lifts = A('.lf-row.x .lf-n'); js('.lf-row.x'); ok(name() == lifts[0].lower() and T('.lift-nav small') == '1 of %d' % len(lifts), 'its first lift is 1 of %d' % len(lifts)); fine()
        js('.lift-nav [data-step="-1"]'); ok(name() == lifts[-1].lower(), 'the left arrow goes round to the last lift: %s' % name())
        pg.reload(); pg.wait_for_timeout(600); ok(name() == lifts[-1].lower() and pg.evaluate("document.body.classList.contains('lv-deep')"), 'the place is remembered after a reload')
        js('[data-tab="exercises"]'); ok(not pg.evaluate("document.body.classList.contains('lv-deep')"), 'another tab has the app header again'); js('[data-tab="progress"]'); ok(name() == lifts[-1].lower(), 'coming back to Progress returns to the lift')
        js('[data-act="lift-up"]'); ok(name() == rows[3].lower(), 'back goes to its muscle, %s' % rows[3]); js('[data-act="lift-up"]'); ok(pg.locator('.lf-row.m').count() == len(rows), 'and back again to Lifts')
        pg.evaluate("window.scrollTo(0, 420)"); pg.wait_for_timeout(150); y0 = Y(pg); js('.lf-row.m[data-k="3"]'); js('[data-act="lift-up"]', 200); ok(abs(Y(pg) - y0) <= 2, 'back returns to the place on the page the row was tapped at (%d, %d)' % (Y(pg), y0))
        pg.evaluate("document.querySelector('.lf-todo').scrollLeft = 9999"); pg.wait_for_timeout(150); x0 = pg.evaluate("document.querySelector('.lf-todo').scrollLeft"); pg.locator('.lf-do').last.tap(); pg.wait_for_timeout(150); ex = name(); js('[data-act="lift-up"]', 200); x1 = pg.evaluate("document.querySelector('.lf-todo').scrollLeft")
        ok(ex and T('.lv-back') is None and x0 > 100 and abs(x1 - x0) <= 2, 'the last card of Do next (%s) leads back to Lifts, with the row where it was (%d, %d px)' % (ex, x0, x1))
        js('[data-act="lift-all"]'); js('.lf-row.x'); js('[data-tab="progress"]'); ok(pg.locator('.lf-row.m').count() == len(rows), 'a tap on Progress from inside Lifts returns to its first page')
        js('[data-act="lift-pb"]'); ok(pg.locator('.pbweeks').count() == 1 and T('.lv-back') == 'Lifts', 'Personal bests has its own page'); js('[data-act="lift-up"]')
        js('[data-act="lift-say"]'); ok(name() == 'what your log says' and pg.locator('.lf-card.les').count() >= 2, 'What your log says has its own page with %d patterns' % pg.locator('.lf-card.les').count()); fine(); js('[data-act="lift-up"]')

        # ---- the search on All lifts
        js('[data-act="lift-all"]'); total = pg.locator('#lf-list .lf-row').count(); pg.locator('#lift-q').tap(); pg.keyboard.type('curl', delay=15); pg.wait_for_timeout(100)
        found = A('#lf-list .lf-n'); ok(0 < len(found) < total and all('curl' in f.lower() for f in found) and pg.evaluate("document.activeElement.id") == 'lift-q', 'typing keeps the keyboard and leaves the curls: %s' % found)
        js('#lf-list .lf-row'); ok(name() == found[0].lower() and T('.lv-back') == 'All lifts', 'one of them opens'); js('[data-act="lift-up"]'); ok(A('#lf-list .lf-n') == found and pg.input_value('#lift-q') == 'curl', 'and the way back leads to the same search'); fine()
        js('[data-act="lift-up"]'); js('[data-act="lift-all"]'); ok(pg.input_value('#lift-q') == '' and pg.locator('#lf-list .lf-row').count() == total, 'opened anew it lists all %d lifts' % total); js('[data-act="lift-up"]')

        # ---- the map
        print('--- map'); bars = pg.evaluate("[].map.call(document.querySelectorAll('.lf-row.m'), function (r) { return [r.dataset.v, r.querySelector('.lf-v').textContent]; })"); js('.lf-sw [data-v="map"]')
        ok(pg.evaluate(UI + ".liftMus") == 'map' and pg.locator('.lf-row.m').count() == 0 and T('.lf-sw [aria-pressed="true"]') == 'Map' and pg.evaluate("document.activeElement.dataset.v") == 'map', 'the switch beside the heading shows the muscles as a map, and keeps the focus')
        M = pg.evaluate("""(function () { var box = document.querySelector('.lf-map'), R = box.getBoundingClientRect(), dots = [].map.call(box.querySelectorAll('button'), function (b) { return { g: b.dataset.v, x: +b.dataset.x, y: +b.dataset.y, t: b.getAttribute('aria-label') }; });
          var names = [].map.call(box.querySelectorAll('.lf-name'), function (t) { var r = t.getBoundingClientRect(); return { t: t.textContent, l: r.left - R.left, r: r.right - R.left, t0: r.top - R.top + 3, b: r.bottom - R.top - 3 }; }); return { dots: dots, names: names, w: R.width, zero: +box.querySelector('.lf-zero').getAttribute('y1'), ten: +box.querySelector('.lf-ten').getAttribute('x1') }; })()""")
        D = {d['g']: d for d in M['dots']}; ok(sorted(D) == sorted(g for g, v in bars) and all(D[g]['t'].startswith('%s, %s, ' % (g, v)) for g, v in bars), 'every muscle is a dot with the same change as its bar, and its sets')
        val = lambda t: float(t.replace('−', '-').replace('+', '').replace('%', '')); o = sorted(bars, key=lambda q: -val(q[1])); ok(all(D[a[0]]['y'] <= D[z[0]]['y'] + 0.1 for a, z in zip(o, o[1:])) and all((D[g]['y'] <= M['zero'] + 0.1) == (val(v) >= 0) for g, v in bars), 'higher is stronger, with the line at 0%')
        sets = {g: float(re.search(r'([\d.]+) sets', D[g]['t']).group(1)) for g in D}; o = sorted(D, key=lambda g: sets[g]); ok(all(D[a]['x'] <= D[z]['x'] + 0.1 or sets[a] == sets[z] for a, z in zip(o, o[1:])) and all((D[g]['x'] >= M['ten'] - 9) == (sets[g] >= 9.5) for g in D), 'further right is more sets, with the line at ten a week: %s' % sets)
        hits = [(a['t'], z['t']) for i, a in enumerate(M['names']) for z in M['names'][i + 1:] if a['l'] < z['r'] and a['r'] > z['l'] and a['t0'] < z['b'] and a['b'] > z['t0']]; on = [(a['t'], g) for a in M['names'] for g, d in D.items() if a['l'] < d['x'] + 6 and a['r'] > d['x'] - 6 and a['t0'] < d['y'] + 6 and a['b'] > d['y'] - 6]
        ok(not hits and not on and all(a['l'] >= -1 and a['r'] <= M['w'] + 21 for a in M['names']), 'no name lies on another one or on a dot: %s %s' % (hits, on)); fine()
        near = min(((abs(a['x'] - z['x']) ** 2 + abs(a['y'] - z['y']) ** 2) ** 0.5, a['g'], z['g']) for a in M['dots'] for z in M['dots'] if a['g'] < z['g']); wrong = []
        for g in D:
            pg.locator('.lf-map').scroll_into_view_if_needed(); q = pg.locator('.lf-map').bounding_box(); pg.touchscreen.tap(q['x'] + D[g]['x'] + 1.5, q['y'] + D[g]['y'] + 1.5); pg.wait_for_timeout(60)
            if name() != g.lower(): wrong.append([g, name()])
            if name(): js('[data-act="lift-up"]')
        ok(not wrong, 'a finger on a dot opens that muscle, also where two are %.0f px apart (%s, %s): %s' % (near[0], near[1], near[2], wrong))
        pg.locator('.lf-map button').first.focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(100); ok(name() == M['dots'][0]['g'].lower(), 'the keyboard opens a dot as well'); js('[data-act="lift-up"]'); ok(pg.locator('.lf-map').count() == 1, 'and back leads to the map'); pg.reload(); pg.wait_for_timeout(500); ok(pg.locator('.lf-map').count() == 1, 'which is kept')
        js('.lf-sw [data-v=""]'); ok(pg.locator('.lf-row.m').count() == len(rows), 'Bars brings the bars back'); c.close()

        # ---- reading the graph with a finger
        print('--- reading'); c, pg = page(log(liftRange='all'), still=False); js, T, A, name, fine = tools(pg, 390); cdp = c.new_cdp_session(pg)
        def touch(kind, x=None, y=None): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if x is None else [{'x': x, 'y': y, 'id': 1}]})
        whole = [T('#lf-num'), T('#lf-when'), A('.lf-row.m .lf-v')[:3]]; q = pg.locator('#lf-g').bounding_box(); y = q['y'] + 100
        touch('touchStart', q['x'] + 130, y); pg.wait_for_timeout(180); held = [T('#lf-num'), T('#lf-when'), A('.lf-row.m .lf-v')[:3]]; ok(held[0] != whole[0] and held[1].startswith('by ') and held[2] != whole[2], 'a finger that rests on the line reads that day, and the bars below follow: %s %s' % (held[0], held[1])); got = []
        for x in range(140, 340, 20): touch('touchMove', q['x'] + x, y); pg.wait_for_timeout(25); got.append(T('#lf-when'))
        ok(len(set(got)) >= 9 and [datetime.datetime.strptime(re.sub(r' \d\d$', '', g[3:]) + ' 2024', '%d %b %Y').month for g in got][0] != 0, 'moving it reads one day after the other: %s to %s' % (got[0], got[-1]))
        touch('touchEnd'); pg.wait_for_timeout(300); stay = T('#lf-when'); pg.wait_for_timeout(1700); ok(stay == got[-1] and [T('#lf-num'), T('#lf-when'), A('.lf-row.m .lf-v')[:3]] == whole, 'the reading stays for a moment after it lifts, then the whole range is back')
        touch('touchStart', q['x'] + 200, y + 60); seen = set()
        for d in range(0, 220, 12): touch('touchMove', q['x'] + 200, y + 60 - d); pg.wait_for_timeout(10); seen.add(T('#lf-when'))
        touch('touchEnd'); pg.wait_for_timeout(500); ok(Y(pg) > 80 and seen == {whole[1]}, 'a finger that moves up scrolls the page (%d px) and reads nothing' % Y(pg)); pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(200)

        # ---- the line of a row becomes the line of the page
        FR = """(function (sel) { window.F = []; var end = performance.now() + 900; (function f() { var p = document.querySelector('.lf-line'), n = document.getElementById('lf-num'), h = document.querySelector('.lv-head h2'); F.push([h ? h.textContent : '', n ? n.textContent : '', p ? p.getAttribute('d') : '']); if (performance.now() < end) requestAnimationFrame(f); })(); document.querySelector(sel).click(); })(%s)"""
        def path(sel): pg.evaluate(FR % json.dumps(sel)); pg.wait_for_timeout(1000); F = pg.evaluate("F"); return [f for i, f in enumerate(F) if i and f != F[i - 1]]
        v = A('.lf-row.m .lf-v')[2]; F = [f for f in path('.lf-row.m[data-k="2"]') if f[0]]; ds = [f[2] for f in F]; ok(len(set(ds)) > 4 and F[0][1] == v and F[-1][1] == v and len({f[1] for f in F}) == 1, 'the page of a muscle opens with the number of its row, while its line moves into place (%d steps)' % len(set(ds)))
        v = A('.lf-row.x .lf-v')[0]; old = T('#lf-num'); F = [f for f in path('.lf-row.x') if f[1] == v]; ok(len({f[2] for f in F}) > 4, 'the same for a lift'); F = path('.lift-nav [data-step="1"]'); ok(len({f[2] for f in F}) > 4, 'and from one lift to the next')
        F = path('.lf-pills [data-v="4w"]'); ok(len({f[2] for f in F}) > 4 and pg.evaluate(UI + ".liftRange") == '4w' and pg.evaluate("document.activeElement.dataset.v") == '4w', 'another range moves the line as well, and keeps the focus'); js('.lf-pills [data-v="all"]', 600)

        # ---- on a lift the graph reads its sessions
        X = lambda sel: pg.evaluate("document.querySelector(%s).textContent" % json.dumps(sel)); one = [name(), T('#lf-num'), T('#lf-say'), T('#lf-vh')]; q = pg.locator('#lf-g').bounding_box(); touch('touchStart', q['x'] + 60, q['y'] + 90); pg.wait_for_timeout(160); rd = [T('#lf-when'), T('#lf-say'), T('#lf-vh')]
        ok(re.fullmatch(r'on \d+ \w+( \d\d)?', rd[0]) and re.search(r'\d+ kg|reps', rd[1]) and rd[2].endswith(' ' + rd[0]) and rd[2] != one[3], 'a finger on the graph of a lift reads the nearest session, with its sets and its volume: %s | %s | %s' % tuple(rd)); touch('touchEnd'); pg.wait_for_timeout(1900); ok(T('#lf-vh') == one[3], 'then the last session is back: %s' % one[3])
        pg.locator('#lf-vg').scroll_into_view_if_needed(); pg.wait_for_timeout(200); q = pg.locator('#lf-vg').bounding_box(); touch('touchStart', q['x'] + 60, q['y'] + 60); pg.wait_for_timeout(160); ok(T('#lf-when') == rd[0], 'the graph of the volume reads the same session: %s' % T('#lf-when')); touch('touchEnd'); pg.wait_for_timeout(1900); pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(200)

        # ---- a swipe over the title steps to the next lift
        def swipe(x0, x1, dy=0):
            q = pg.locator('.lf-top[data-swipe]').bounding_box(); y = q['y'] + 40; touch('touchStart', x0, y)
            for i in range(1, 9): touch('touchMove', x0 + (x1 - x0) * i / 8, y + dy * i / 8); pg.wait_for_timeout(8)
            touch('touchEnd'); pg.wait_for_timeout(600)
        n0 = name(); swipe(300, 120); n1 = name(); ok(n1 != n0, 'a swipe to the left over the title goes to the next lift: %s, %s' % (n0, n1)); swipe(120, 300); ok(name() == n0, 'a swipe to the right goes back'); swipe(200, 225); ok(name() == n0, 'a short move does not switch'); fine(); c.close()

        # ---- a mouse reads as it passes, the keyboard steps, and reduced motion moves nothing
        c, pg = page(log(liftRange='all'), 640, 900, touch=False); js, T, A, name, fine = tools(pg, 640); q = pg.locator('#lf-g').bounding_box(); whole = [T('#lf-num'), T('#lf-when')]
        pg.mouse.move(q['x'] + 300, q['y'] + 80); pg.wait_for_timeout(80); a = T('#lf-when'); pg.mouse.move(q['x'] + 420, q['y'] + 80); pg.wait_for_timeout(80); z = T('#lf-when'); pg.mouse.move(q['x'] + 420, q['y'] - 60); pg.wait_for_timeout(80); ok(a != z and a.startswith('by ') and [T('#lf-num'), T('#lf-when')] == whole, 'a mouse reads as it passes (%s, %s) and leaves nothing behind' % (a, z))
        pg.focus('#lf-g'); [pg.keyboard.press('ArrowLeft') for _ in range(6)]; k = T('#lf-when'); ok(k.startswith('by ') and T('#lf-num') in pg.get_attribute('#lf-g', 'aria-valuetext') and int(pg.get_attribute('#lf-g', 'aria-valuenow')) == 54, 'the arrow keys step along the line, and a screen reader hears the number: %s' % pg.get_attribute('#lf-g', 'aria-valuetext'))
        pg.keyboard.press('Home'); ok(T('#lf-num') == '0%', 'Home goes to the first day'); pg.keyboard.press('Escape'); ok([T('#lf-num'), T('#lf-when')] == whole, 'Escape ends the reading')
        pg.evaluate(FR % json.dumps('.lf-row.m')); pg.wait_for_timeout(1000); ds = {f[2] for f in pg.evaluate("F") if f[0]}; ok(len(ds) == 1, 'with reduced motion the next page is simply there'); fine(); c.close()

        # ---- the advice on Overview is the advice of the lift
        print('--- Overview'); c, pg = page(log(prog='overview')); js, T, A, name, fine = tools(pg, 390); att = [t for t in A('.att-row') if ' is stuck ' in t]
        ok(att, 'the log has a stuck lift on Overview: %s' % att[:1])
        if att:
            lift, tip = att[0].split(' is stuck '); pg.evaluate("[].filter.call(document.querySelectorAll('.att-row'), function (r) { return / is stuck/.test(r.innerText); })[0].click()"); pg.wait_for_timeout(200); js('.att-more [data-act="lift"]'); card = ' '.join([T('.lf-nx .lf-h h3'), T('.lf-nx .lf-card')]); num = re.findall(r'[\d.]+', tip)
            ok(name() == lift.lower() and pg.evaluate(UI + ".prog") == 'lifts', 'See its chart opens the lift on Lifts: %s' % lift)
            ok(('More sets' in tip) == card.startswith('More sets first') and all(n in card for n in num if n != '2'), 'which says the same: "%s", "%s"' % (tip, card)); js('[data-act="lift-up"]'); ok(pg.locator('.lf-row.x').count() >= 1, 'its way back is its muscle')
        c.close()
        for scheme, w in (('dark', 390), ('light', 320)):
            print('--- %s-%d' % (scheme, w)); c, pg = page(log(), w, 844, scheme); js, T, A, name, fine = tools(pg, w); shot = lambda n: (pg.evaluate("window.scrollTo(0, 0)"), pg.wait_for_timeout(120), pg.screenshot(path=os.path.join(SH, 'LN-%s-%d-%s.png' % (scheme, w, n)), full_page=True))
            fine(); shot('home'); js('.lf-sw [data-v="map"]'); fine(); shot('map'); js('.lf-sw [data-v=""]'); js('.lf-row.m'); fine(); shot('muscle'); js('.lf-row.x'); fine(); shot('lift'); js('[data-act="lift-up"]'); js('[data-act="lift-up"]'); js('[data-act="lift-all"]'); fine(); shot('all'); js('[data-act="lift-up"]'); js('[data-act="lift-say"]'); fine(); shot('says'); c.close()
        ok(not errs, 'no script errors: %s' % errs[:2]); b.close()
finally:
    srv.terminate()
print('\n%d checks failed' % len(fails) if fails else '\nall lift navigation checks pass'); sys.exit(1 if fails else 0)
