"""Progress, Lifts: finding your way. Lifts home, a muscle group, an exercise, every lift on one board and Personal
bests are five places; each has one way back, and that way back leads to where you came from. What the pages say
is checked in lifts.py; this file is about moving between them with the eleven weeks of the look.py log."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8801
PLAN = json.load(open(os.path.join(ROOT, '..', 'src', 'plan.json')))
exec('def seed' + open(os.path.join(ROOT, 'look.py')).read().split('def seed')[1].split('async def main')[0])
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
UI = "JSON.parse(localStorage.getItem('workout-log-v1')).ui"
ORDER = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'quads', 'hamstrings', 'glutes', 'calves', 'core']
# a control is too small when it is under 44 px and a tap 21 px from its middle lands on something else
SMALL = """[].filter.call(document.querySelectorAll('#view button, #view a, #view input, #view select, #bar button'), function (b) {
  var r = b.getBoundingClientRect(); if (!r.width || b.disabled || b.closest('[hidden]') || b.hidden) return false;
  b.scrollIntoView({ block: 'center' }); r = b.getBoundingClientRect(); var x = r.left + r.width / 2, y = r.top + r.height / 2;
  function hit(dx, dy) { var e = document.elementFromPoint(x + dx, y + dy); return !!e && (e === b || b.contains(e)); }
  return (r.height < 44 && !(hit(0, -21) && hit(0, 21))) || (r.width < 44 && !(hit(-21, 0) && hit(21, 0)));
}).map(function (b) { var r = b.getBoundingClientRect(); return (b.dataset.act || b.id || b.className || b.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); })"""
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        for scheme, w in (('light', 390), ('dark', 390), ('light', 320)):
            st = seed(); st['settings'] = {'setupDone': True}; st['ui'] = dict(st.get('ui') or {}, tips={'t': 1, 's': 1, 'b': 1}, recapSeen='2099-01-01')
            total = len({e['ex'] for s in st['sessions'].values() for e in s['entries']})
            c = b.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme=scheme, locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 9999, later: 0 }))")
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('http://127.0.0.1:%d/index.html#progress' % PORT); pg.wait_for_timeout(700)
            tag = '%s-%d' % (scheme, w); wide = lambda: pg.evaluate("document.documentElement.scrollWidth") <= w
            js = lambda sel: (pg.evaluate("document.querySelector('%s').click()" % sel.replace("'", "\\'")), pg.wait_for_timeout(400))
            small = lambda: sorted(x for x in set(pg.evaluate(SMALL)) if not x.startswith('pb-week '))
            T = lambda sel: re.sub(r'\s+', ' ', pg.locator(sel).first.inner_text()).strip()
            A = lambda sel: [re.sub(r'\s+', ' ', t).strip() for t in pg.locator(sel).all_inner_texts()]
            bar = lambda: not pg.evaluate("document.getElementById('bar').hidden")
            deep = lambda: pg.evaluate("document.body.classList.contains('lv-deep')")
            name = lambda: T('.lv-head h2').lower()
            print('--- ' + tag)

            # ---- Lifts home
            ok(pg.locator('#bar .mbtn').count() == 0, 'on Overview the header has no period')
            js('[data-act="prog"][data-v="lifts"]')
            ok(pg.locator('.lsum').count() == 1 and bar() and not deep() and pg.locator('[data-act="prog"]').count() == 4 and pg.locator('#bar .mbtn').count() == 1, 'Lifts opens on its summary, with the app header, the section switch and the period in the header')
            hx = pg.evaluate("(function () { var m = document.querySelector('#bar .mbtn').getBoundingClientRect(), t = document.getElementById('bar-title').getBoundingClientRect(), s = document.querySelector('#bar [data-act=\"settings\"]').getBoundingClientRect(); return [t.right <= m.left, m.right <= s.left + 1, Math.abs((m.top + m.bottom) / 2 - (s.top + s.bottom) / 2) <= 3]; })()")
            ok(all(hx), 'the period sits between the title and the settings button, on their line: %s' % hx)
            groups = [g.lower() for g in A('.mrow .mr-a > b')]; ok(len(groups) >= 6 and groups == [g for g in ORDER if g in groups], 'the muscle groups are in the library\'s order: %s' % groups)
            head = T('.lsum h2'); leg = A('.lsum-leg span'); n = int(re.search(r'of (\d+) lifts', head).group(1))
            ok(sum(int(x.split()[0]) for x in leg) == n and T('[data-act="lift-all"]') == 'All %d lifts' % total and n <= total, 'the split adds up to the lifts in the headline (%s: %s), and the button counts every lift ever logged (%d)' % (head, leg, total))
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways')
            pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1300); pg.screenshot(path=os.path.join(SH, 'LN-%s-home.png' % tag))

            # ---- a muscle group, then its lifts with the arrows
            js('.mrow[data-v="Chest"]')
            ok(name() == 'chest' and deep() and not bar() and pg.evaluate("window.scrollY") == 0 and T('.lv-back') == 'Lifts', 'a muscle group opens at its top, without the app header, with one way back')
            lifts = A('.xrow .txt > b'); ok(len(lifts) == 4 and re.fullmatch(r'4 lifts · [\d.]+ hard sets a week', T('.lv-top > .cap')), 'Chest has its four lifts: %s' % lifts)
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways')
            pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1300); pg.screenshot(path=os.path.join(SH, 'LN-%s-muscle.png' % tag))
            pg.evaluate("window.scrollTo(0, 400)"); js('.xrow')
            ok(name() == lifts[0].lower() and T('.lift-nav small') == '1 of 4' and T('.lv-back') == 'Chest' and pg.evaluate("window.scrollY") == 0, 'the first lift opens at its top; the arrows say 1 of 4 and the way back says Chest')
            js('.lift-nav [data-step="1"]'); ok(name() == lifts[1].lower() and T('.lift-nav small') == '2 of 4', 'the right arrow goes to the next lift of the group: %s' % name())
            ok(pg.evaluate("document.activeElement && document.activeElement.dataset.step") == '1', 'and the arrow keeps the focus, so it can be pressed again')
            js('.lift-nav [data-step="-1"]'); js('.lift-nav [data-step="-1"]'); ok(name() == lifts[3].lower() and T('.lift-nav small') == '4 of 4', 'the left arrow goes round to the last one: %s' % name())
            js('.lift-nav [data-step="1"]'); ok(name() == lifts[0].lower(), 'and the right arrow round to the first')
            # a swipe on the graph does the same
            pg.locator('.chart[data-chart="exc"]').scroll_into_view_if_needed(); pg.wait_for_timeout(200); box = pg.locator('.chart[data-chart="exc"]').bounding_box()
            def swipe(x1, x2, dy=0):
                y = box['y'] + box['height'] / 2; pg.mouse.move(x1, y); pg.mouse.down(); pg.mouse.move((x1 + x2) / 2, y + dy / 2, steps=4); pg.mouse.move(x2, y + dy, steps=4); pg.mouse.up(); pg.wait_for_timeout(450)
            swipe(box['x'] + box['width'] - 30, box['x'] + 40); ok(name() == lifts[1].lower(), 'a swipe to the left on the graph goes to the next lift: %s' % name())
            swipe(box['x'] + 40, box['x'] + box['width'] - 30); ok(name() == lifts[0].lower(), 'a swipe to the right goes back')
            swipe(box['x'] + 100, box['x'] + 120); ok(name() == lifts[0].lower(), 'a tap or a short drag does not switch')
            swipe(box['x'] + 200, box['x'] + 130, 160); ok(name() == lifts[0].lower(), 'a mostly vertical drag does not switch')
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways')
            pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1300); pg.screenshot(path=os.path.join(SH, 'LN-%s-one.png' % tag))
            # the place is kept
            pg.reload(); pg.wait_for_timeout(700); ok(name() == lifts[0].lower() and deep() and not bar(), 'the place is remembered after a reload')
            js('[data-tab="exercises"]'); ok(not deep() and bar(), 'another tab has the app header again')
            js('[data-tab="progress"]'); ok(name() == lifts[0].lower() and deep(), 'coming back to Progress returns to the lift')
            js('[data-act="lift-up"]'); ok(name() == 'chest' and pg.evaluate("window.scrollY") == 0, 'back goes to Chest')
            # the period can be changed on a deeper page too
            js('.lv-bar [data-act="lift-menu"]'); js('.mlist [data-v="12"]'); ok(T('.lv-bar .mbtn') == '12 weeks' and A('.sec-h span')[-1] == 'change over 12 weeks' and pg.locator('[data-chart="gix"] text.shade-t').count() <= 1, 'the period is on the muscle page as well: 12 weeks')
            js('[data-act="lift-up"]'); ok(pg.locator('.lsum').count() == 1 and bar() and not deep() and T('#bar .mbtn') == '12 weeks' and T('.lsum .cap').startswith('Last 12 weeks'), 'back goes to Lifts home, which shows the same period')
            js('#bar [data-act="lift-menu"]'); js('.mlist [data-v="4"]')

            # ---- every lift, and the search
            js('[data-act="lift-all"]'); ok(name() == 'all lifts' and deep() and pg.locator('.lv-r [data-act="pick-lift"]').count() == 1, 'All lifts has a search beside the period')
            while pg.locator('[data-act="board-more"][aria-expanded="false"]').count(): js('[data-act="board-more"][aria-expanded="false"]')
            ok(pg.locator('.brow').count() == total and pg.locator('[data-act="board-more"]').count() >= 1 and set(A('[data-act="board-more"]')) == {'Show fewer'}, 'with its long groups opened it lists all %d lifts' % total)
            js('[data-act="board-more"]'); ok(pg.locator('.brow').count() < total, 'a long group closes to its first four again')
            js('.lv-r [data-act="pick-lift"]'); ok(pg.locator('#sheet [data-act="pick"]').count() >= total and pg.locator('#sheet #pick-q').count() == 1, 'the search opens the list of logged exercises')
            last = pg.locator('#sheet [data-act="pick"]').last; ln = last.locator('b').inner_text().lower(); last.click(); pg.wait_for_timeout(500)
            ok(name() == ln and T('.lv-back') == 'All lifts', 'choosing one opens it, and its way back says All lifts: %s' % ln)
            js('[data-act="lift-up"]'); ok(name() == 'all lifts', 'which is where back goes')
            js('[data-tab="progress"]'); ok(pg.locator('.lsum').count() == 1 and pg.evaluate(UI + ".liftAt") in (None, ''), 'tapping the Progress tab again returns to Lifts home')

            # ---- from Overview
            js('[data-act="prog"][data-v="overview"]'); att = [t[:-len(' is stuck')].lower() for t in A('.att-row b') if t.endswith(' is stuck')]
            if att:
                over = A('.att-row small')[0] if pg.locator('.att-row small').count() else A('.att-row')[0].split(' is stuck ')[-1]
                pg.locator('.att-row').first.tap(); pg.wait_for_timeout(300); js('.att-more [data-act="lift"]')
                grp = T('.lv-back'); ok(name() == att[0] and pg.evaluate(UI + ".prog") == 'lifts' and grp.lower() in ORDER, 'See its chart on Overview opens the lift on Lifts; its way back is its muscle group: %s' % grp)
                ok(T('.xh-st .stc') in ('Stuck', 'Slipping') and re.search(r'Try \+?[\d.]+ kg × \d+ for 2 weeks', T('.nextp p')) and re.search(r'Try \+?[\d.]+ kg × \d+ for 2 weeks', T('.nextp p')).group(0) == over, 'where it reads %s and gives the advice Overview gave (%s): %s' % (T('.xh-st .stc'), over, T('.nextp p')))
                js('[data-act="lift-up"]'); ok(name() == grp.lower(), 'back goes to that group'); js('[data-act="lift-up"]')
            else: ok(scheme == 'never', 'the look.py log has a stuck lift on Overview')
            c.close()
        ok(not errs, 'no script errors: %s' % errs[:2])
        b.close()
finally:
    srv.terminate()
print('\n%d checks failed' % len(fails) if fails else '\nall lift navigation checks pass'); sys.exit(1 if fails else 0)
