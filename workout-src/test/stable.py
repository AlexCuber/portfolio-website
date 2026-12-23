"""Nothing jumps and nothing shifts (22 Dec 2026): the workout bar keeps every element in place whatever the clock and
the Rest/Go pill show; a sheet, a page and a row of chips stay where they were scrolled to when they are drawn again;
going back returns to where you were."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8822
PLAN = json.load(open(os.path.join(ROOT, '..', 'src', 'plan.json')))
exec('def seed' + open(os.path.join(ROOT, 'look.py')).read().split('def seed')[1].split('async def main')[0])
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
LS = "JSON.parse(localStorage.getItem('workout-log-v1'))"
HELP = """
window.q = function (s) { return document.querySelector(s); };
window.clk = function (s, i) { var e = document.querySelectorAll(s)[i || 0]; if (!e) throw new Error('no ' + s); e.click(); };
"""
BAR = "(function(){var o={};['.wbar-min','.wbar-main','#wbar-clock','#wbar-state'].forEach(function(s){var r=q(s).getBoundingClientRect();o[s]=[Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];});return o;})()"
CELLS = "(function(s){var a=[].map.call(document.querySelectorAll(s+' i'),function(i){return Math.round(i.getBoundingClientRect().width*10)/10;});return a;})"
Y = "Math.round(window.scrollY)"

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(st, w=390, h=844):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True, service_workers='block', color_scheme='light', locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            pg = c.new_page(); pg.add_init_script(HELP); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(500); return c, pg
        def js(pg, code, wait=260): pg.evaluate(code); pg.wait_for_timeout(wait)
        def fresh(): st = seed(); st['settings'] = {'setupDone': True}; return st
        def age(pg, secs):
            pg.evaluate("(function(){var s=%s;s.draft.startedAt=Date.now()-%d*1000;localStorage.setItem('workout-log-v1',JSON.stringify(s));})()" % (LS, secs)); pg.reload(); pg.wait_for_timeout(600)

        # ---- the workout bar: nothing moves
        for w in (390, 320):
            c, pg = page(fresh(), w)
            js(pg, "clk('[data-act=\"pre\"][data-key=\"upperA\"]')"); js(pg, "clk('#wbar-fin')", 500)
            go = pg.evaluate(BAR)
            js(pg, "clk('#view [data-act=\"tick\"]')", 500); rest = pg.evaluate(BAR)
            ok(pg.evaluate("q('#wbar-state').textContent") == 'Rest' and rest == go, '%d px: from Go to Rest the pill, the clock and the name stay exactly where they were: %s' % (w, {k: (go[k], rest[k]) for k in go if go[k] != rest[k]}))
            cs = pg.evaluate("(function(){var c=getComputedStyle(q('#wbar-state'));return [c.position,c.marginLeft,c.marginRight,c.paddingLeft];})()")
            ok(cs == ['static', '0px', '0px', '0px'], 'the Rest pill takes nothing from the countdown bar (no margin, not sticky): %s' % cs)
            js(pg, "clk('[data-act=\"rest-skip\"]')", 400); ok(pg.evaluate(BAR) == go, 'and back to Go')
            seen = {}
            for lab, secs in (('9:58', 598), ('11:11', 671), ('59:58', 3598), ('1:07:45', 4065), ('1:48:48', 6528)):
                age(pg, secs); m = pg.evaluate(BAR); seen[lab] = m
                cells = pg.evaluate(CELLS + "('#wbar-clock-t')"); t = pg.evaluate("q('#wbar-clock-t').textContent")
                ok(m == go, '%d px, clock at %s: nothing has moved: %s' % (w, t, {k: (go[k], m[k]) for k in go if go[k] != m[k]}))
                ok(len(set(cells)) == 1 and len(cells) == len(re.sub(r'\D', '', t)), 'every digit of %s has the same width (%s)' % (t, sorted(set(cells))))
                tr = pg.evaluate("(function(){var a=q('#wbar-clock').getBoundingClientRect(),b=q('#wbar-clock-t').getBoundingClientRect(),i=q('#wbar-clock svg').getBoundingClientRect();return [Math.round(i.left-a.left),Math.round(a.right-b.right)];})()")
                ok(tr[0] >= 3 and tr[1] >= 3, 'and the time with its pause mark fits inside its space (%s px left, %s px right)' % tuple(tr))
            js(pg, "clk('#wbar-clock')", 400); pa = pg.evaluate(BAR); ok(pg.evaluate("q('#wbar-state').textContent") == 'Paused' and pa == go, 'paused: the pill says so, and everything is still in place'); js(pg, "clk('#wbar-clock')", 300)
            js(pg, "clk('#view .set:not(.done) [data-act=\"tick\"]')", 700)
            rc = pg.evaluate(CELLS + "('#rest-t')"); ok(len(rc) >= 3 and len(set(rc)) == 1, 'the countdown has digits of one width too: %s' % rc)
            x1 = pg.evaluate("[q('#rest-step').getBoundingClientRect().left, q('[data-act=\"rest-skip\"]').getBoundingClientRect().left]"); pg.wait_for_timeout(1300)
            ok(pg.evaluate("[q('#rest-step').getBoundingClientRect().left, q('[data-act=\"rest-skip\"]').getBoundingClientRect().left]") == x1, 'its buttons do not move while it counts')
            # at the end of the page the countdown bar coming and going moves nothing
            js(pg, "clk('[data-act=\"rest-skip\"]')", 400); js(pg, "window.scrollTo(0, 99999)", 200); e0 = pg.evaluate("[document.documentElement.scrollHeight, Math.round(q('#finish-btn').getBoundingClientRect().top)]")
            js(pg, "clk('#view .set:not(.done) [data-act=\"tick\"]')", 900); js(pg, "window.scrollTo(0, 99999)", 250); e1 = pg.evaluate("[document.documentElement.scrollHeight, Math.round(q('#finish-btn').getBoundingClientRect().top)]"); gap = pg.evaluate("Math.round(q('#rest').getBoundingClientRect().top - q('#view').lastElementChild.getBoundingClientRect().bottom)")
            js(pg, "clk('[data-act=\"rest-skip\"]')", 400); e2 = pg.evaluate("[document.documentElement.scrollHeight, Math.round(q('#finish-btn').getBoundingClientRect().top)]")
            ok(e1 == e2 and gap >= 0, 'at the end of the workout the page is as long with the countdown as without, and the bar covers nothing (%s then %s, %d px clear)' % (e1, e2, gap))
            js(pg, "clk('[data-act=\"wmin\"]')", 400); mc = pg.evaluate(CELLS + "('#wmini-t')"); ok(len(mc) >= 3 and len(set(mc)) == 1, 'and so has the minimised bar: %s' % mc)
            if w == 390: pg.screenshot(path=os.path.join(SH, 'ST-bar.png'))
            c.close()

        # ---- a sheet stays where it was when it is drawn again
        c, pg = page(fresh())
        js(pg, "clk('[data-act=\"settings\"]')", 400)
        for sel, lab in (('#sheet [data-act="toggle"]', 'a switch'), ('#sheet [data-act="supp-on"]', 'Creatine'), ('#sheet [data-act="goal"]', 'sessions per week'), ('#sheet [data-act="theme"]', 'Appearance')):
            pg.evaluate("(function(){var s=q('#sheet'),all=document.querySelectorAll(%s),e=all[all.length-1];s.scrollTop+=e.getBoundingClientRect().top-s.getBoundingClientRect().top-300;})()" % json.dumps(sel))
            pg.wait_for_timeout(100); y0 = pg.evaluate("Math.round(q('#sheet').scrollTop)")
            js(pg, "(function(){var all=document.querySelectorAll(%s);all[all.length-1].click();})()" % json.dumps(sel), 350)
            y1 = pg.evaluate("Math.round(q('#sheet').scrollTop)"); ok(abs(y1 - y0) <= 2 and (y0 > 40 or lab == 'Appearance'), 'settings, after tapping %s: the sheet stays at %d (%d)' % (lab, y0, y1))
        js(pg, "clk('[data-act=\"sheet-x\"]')")
        js(pg, "clk('[data-act=\"settings\"]')", 300); ok(pg.evaluate("q('#sheet').scrollTop") == 0, 'opened afresh, a sheet starts at its top')
        js(pg, "clk('[data-act=\"sheet-x\"]')")
        # the chooser in the session editor: adding one exercise after another
        js(pg, "clk('[data-act=\"plan-open\"]')"); js(pg, "clk('[data-act=\"ed-open\"]')", 400); js(pg, "clk('#view [data-act=\"ed-add\"], #view .add-ex')", 400)
        ok(pg.locator('#sheet #pick-list').count() == 1, 'the chooser is open in the editor')
        js(pg, "q('#sheet').scrollTop = 1500", 150); n0 = pg.evaluate("document.querySelectorAll('#view .ed-item, #view [data-act=\"ed-del\"]').length")
        js(pg, "(function(){var s=q('#sheet').getBoundingClientRect(),all=[].filter.call(document.querySelectorAll('#sheet [data-act=\"pick\"]'),function(e){var r=e.getBoundingClientRect();return r.top>s.top+200&&r.bottom<s.bottom-60;});all[0].click();})()", 400)
        ys = pg.evaluate("Math.round(q('#sheet').scrollTop)"); ok(abs(ys - 1500) <= 2 and not pg.evaluate("q('#scrim').hidden"), 'after adding an exercise the list is still where it was (%d)' % ys)
        js(pg, "(function(){var r=q('#sheet .chips');r.scrollLeft=r.scrollWidth;})()", 100); x0 = pg.evaluate("Math.round(q('#sheet .chips').scrollLeft)")
        js(pg, "(function(){var k=document.querySelectorAll('#sheet .chips [data-act=\"pick-group\"]');k[k.length-1].click();})()", 350)
        ok(abs(pg.evaluate("Math.round(q('#sheet .chips').scrollLeft)") - x0) <= 2 and x0 > 100 and pg.evaluate("q('#sheet').scrollTop") == 0, 'another muscle group: the list starts at its top and the row of chips stays at %d' % x0)
        js(pg, "clk('[data-act=\"sheet-x\"]')"); js(pg, "clk('[data-act=\"ed-cancel\"]')")
        c.close()

        # ---- rows of chips keep their place, and the chosen chip is in sight
        c, pg = page(fresh())
        js(pg, "location.hash='exercises'", 400); js(pg, "clk('[data-act=\"lib3\"][data-v=\"exercises\"]')", 400)
        js(pg, "(function(){var r=q('#view .chips');r.scrollLeft=r.scrollWidth;})()", 100); x0 = pg.evaluate("Math.round(q('#view .chips').scrollLeft)")
        js(pg, "(function(){var k=document.querySelectorAll('#view .chips .chip');k[k.length-1].click();})()", 400)
        x1 = pg.evaluate("Math.round(q('#view .chips').scrollLeft)"); vis = pg.evaluate("(function(){var r=q('#view .chips').getBoundingClientRect(),o=q('#view .chips [aria-pressed=\"true\"]').getBoundingClientRect();return o.left>=r.left-1&&o.right<=r.right+1;})()")
        ok(x0 > 300 and abs(x1 - x0) <= 2 and vis, 'Exercises: after choosing the last chip the row is still at %d (%d) and the chip is in sight' % (x0, x1))
        js(pg, "location.hash='progress'", 400); js(pg, "clk('#view .seg [data-act=\"prog\"][data-v=\"lifts\"]')", 300); js(pg, "clk('[data-act=\"lift-pb\"]')", 400)
        js(pg, "(function(){var r=q('#view .chips');r.scrollLeft=r.scrollWidth;})()", 100); x0 = pg.evaluate("Math.round(q('#view .chips').scrollLeft)"); y0 = pg.evaluate(Y)
        js(pg, "(function(){var k=document.querySelectorAll('#view .chips .chip');k[k.length-1].click();})()", 400)
        ok(x0 > 100 and abs(pg.evaluate("Math.round(q('#view .chips').scrollLeft)") - x0) <= 2 and pg.evaluate(Y) == y0, 'Personal bests: the muscle chips stay at %d' % x0)
        # a chosen chip that would be out of sight on a page just opened is brought in
        js(pg, "location.hash='exercises'", 400); vis = pg.evaluate("(function(){var r=q('#view .chips').getBoundingClientRect(),o=q('#view .chips [aria-pressed=\"true\"]').getBoundingClientRect();return [o.left>=r.left-1&&o.right<=r.right+1, Math.round(q('#view .chips').scrollLeft)];})()")
        ok(vis[0] and vis[1] > 100, 'coming back to Exercises, the chosen chip at the end of the row is in sight (row at %d)' % vis[1])
        c.close()

        # ---- a page drawn again stays put; going back returns to where you were
        c, pg = page(fresh())
        js(pg, "location.hash='progress'", 500); js(pg, "window.scrollTo(0, 820)", 150); y0 = pg.evaluate(Y)
        js(pg, "clk('[data-act=\"mus-win\"][data-v=\"four\"]')", 400); ok(y0 > 600 and pg.evaluate(Y) == y0, 'Overview: switching the muscle card keeps the page at %d' % y0)
        lab = pg.evaluate("q('[data-act=\"mus-all\"]').textContent.trim()"); js(pg, "clk('[data-act=\"mus-all\"]')", 300); lab2 = pg.evaluate("q('[data-act=\"mus-all\"]').textContent.trim()")
        ok(re.match(r'^Show all \d+ muscles$', lab) is not None and lab2 == 'Show fewer', 'the list of muscles opens with "%s" and folds with "%s"' % (lab, lab2))
        # a sheet over a scrolled page leaves it there
        js(pg, "window.scrollTo(0, 700)", 150); y0 = pg.evaluate(Y); js(pg, "clk('[data-act=\"settings\"]')", 350); js(pg, "clk('#sheet [data-act=\"toggle\"]')", 300); js(pg, "clk('[data-act=\"sheet-x\"]')", 300)
        ok(pg.evaluate(Y) == y0 and y0 > 500, 'a sheet opened and closed over a scrolled page leaves the page at %d' % y0)
        # tabs
        js(pg, "clk('.tabs [data-tab=\"exercises\"]')", 400); ok(pg.evaluate(Y) == 0, 'a tab seen for the first time opens at its top')
        js(pg, "window.scrollTo(0, 500)", 150); js(pg, "clk('.tabs [data-tab=\"progress\"]')", 400)
        ok(pg.evaluate(Y) == y0, 'back on Progress the page is where it was left (%d)' % pg.evaluate(Y))
        js(pg, "clk('.tabs [data-tab=\"exercises\"]')", 400); ok(pg.evaluate(Y) == 500, 'and History too (%d)' % pg.evaluate(Y))
        js(pg, "clk('.tabs [data-tab=\"exercises\"]')", 400); ok(pg.evaluate(Y) == 0, 'tapping the tab you are on goes to the top')
        # Lifts: all lifts -> one lift -> back
        js(pg, "clk('.tabs [data-tab=\"progress\"]')", 300); js(pg, "clk('#view .seg [data-act=\"prog\"][data-v=\"lifts\"]')", 300); js(pg, "window.scrollTo(0, 450)", 150); yh = pg.evaluate(Y)
        js(pg, "clk('[data-act=\"lift-all\"]')", 400); ok(pg.evaluate(Y) == 0, 'All lifts opens at its top'); js(pg, "window.scrollTo(0, 640)", 150); ya = pg.evaluate(Y)
        js(pg, "(function(){var all=[].filter.call(document.querySelectorAll('#view [data-act=\"lift\"]'),function(e){var r=e.getBoundingClientRect();return r.top>200&&r.bottom<innerHeight-120;});all[0].click();})()", 450)
        ok(pg.evaluate(Y) == 0 and pg.locator('#view [data-act="lift-up"]').count() == 1, 'a lift opens at its top')
        js(pg, "window.scrollTo(0, 300)", 100); js(pg, "clk('[data-act=\"lift-up\"]')", 450); ok(ya > 300 and pg.evaluate(Y) == ya, 'Back returns to All lifts where it was (%d, now %d)' % (ya, pg.evaluate(Y)))
        js(pg, "clk('[data-act=\"lift-up\"]')", 450); ok(yh > 300 and pg.evaluate(Y) == yh, 'and Back again to Lifts where it was (%d, now %d)' % (yh, pg.evaluate(Y)))
        # Train -> plan -> a session -> back, back
        js(pg, "clk('.tabs [data-tab=\"log\"]')", 400); js(pg, "window.scrollTo(0, 380)", 150); yt = pg.evaluate(Y)
        js(pg, "clk('[data-act=\"plan-open\"]')", 400); ok(pg.evaluate(Y) == 0, 'the plan page opens at its top'); js(pg, "window.scrollTo(0, 900)", 150); yp = pg.evaluate(Y)
        js(pg, "(function(){var all=[].filter.call(document.querySelectorAll('#view [data-act=\"pre\"]'),function(e){var r=e.getBoundingClientRect();return r.top>150&&r.bottom<innerHeight-120;});all[0].click();})()", 450)
        ok(pg.evaluate(Y) == 0 and pg.locator('#wbar.pre').count() == 1, 'a session opens at its top'); js(pg, "clk('[data-act=\"pre-close\"]')", 450)
        ok(yp > 700 and pg.evaluate(Y) == yp, 'back from it, the plan page is where it was (%d, now %d)' % (yp, pg.evaluate(Y)))
        js(pg, "(function(){var all=[].filter.call(document.querySelectorAll('#view [data-act=\"ed-open\"]'),function(e){var r=e.getBoundingClientRect();return r.top>150&&r.bottom<innerHeight-120;});all[0].click();})()", 450)
        ok(pg.evaluate(Y) == 0 and pg.locator('#ed-core').get_attribute('role') == 'switch', 'the editor opens at its top, and "Counts toward my weekly goal" is a switch'); js(pg, "clk('[data-act=\"ed-cancel\"]')", 450)
        ok(pg.evaluate(Y) == yp, 'Cancel returns to the plan page where it was (%d)' % pg.evaluate(Y))
        js(pg, "clk('[data-act=\"plan-close\"]')", 450); ok(yt > 300 and pg.evaluate(Y) == yt, 'and Train is where it was (%d, now %d)' % (yt, pg.evaluate(Y)))
        # a workout: minimise and come back
        js(pg, "clk('[data-act=\"pre\"][data-key=\"upperA\"]')", 300); js(pg, "clk('#wbar-fin')", 500); ok(pg.evaluate(Y) == 0, 'a workout starts at its top')
        js(pg, "window.scrollTo(0, 520)", 150); yw = pg.evaluate(Y); js(pg, "clk('[data-act=\"wmin\"]')", 450); ok(pg.evaluate(Y) == yt, 'minimised: Train is where it was (%d)' % pg.evaluate(Y))
        js(pg, "clk('#wmini')", 450); ok(yw > 400 and pg.evaluate(Y) == yw, 'opened again, the workout is where it was (%d, now %d)' % (yw, pg.evaluate(Y)))
        js(pg, "clk('[data-act=\"wmin\"]')", 300); js(pg, "clk('.tabs [data-tab=\"progress\"]')", 300); js(pg, "clk('#wmini')", 450); ok(pg.evaluate(Y) == yw, 'and also when it is opened from another tab (%d)' % pg.evaluate(Y))
        # in the workout, an action lower down does not move the page
        js(pg, "window.scrollTo(0, 300)", 150); y0 = pg.evaluate(Y); js(pg, "clk('[data-act=\"prep-open\"]')", 300); js(pg, "clk('#sheet .switch', 1)", 300); js(pg, "clk('[data-act=\"sheet-x\"]')", 300)
        ok(abs(pg.evaluate(Y) - y0) <= 1, 'switching Stretch after on from its sheet leaves the workout at %d (%d)' % (y0, pg.evaluate(Y)))
        c.close()

        # ---- reopened in the middle of a workout, the app shows the exercise in hand
        c, pg = page(fresh()); js(pg, "clk('[data-act=\"pre\"][data-key=\"upperA\"]')"); js(pg, "clk('#wbar-fin')", 500)
        pg2 = c.new_page(); pg2.add_init_script(HELP); pg2.goto('http://127.0.0.1:%d/index.html' % PORT); pg2.wait_for_timeout(600)
        ok(pg2.evaluate(Y) == 0 and pg2.locator('#wbar-state').is_visible(), 'reopened before the first set, the workout is at its top'); pg2.close()
        for i in range(10):
            js(pg, "clk('#view .exc.cur .set:not(.done) [data-act=\"tick\"]')", 380); pg.evaluate("var k = q('[data-act=\"rest-skip\"]'); if (k && k.offsetParent) k.click()"); pg.wait_for_timeout(120)
        cur = pg.evaluate(LS + ".draft.items.filter(function (i) { return i.rows.some(function (r) { return !r.d; }); })[0].u")
        pg2 = c.new_page(); pg2.add_init_script(HELP); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.goto('http://127.0.0.1:%d/index.html' % PORT); pg2.wait_for_timeout(700)
        top = pg2.evaluate("Math.round(document.getElementById('x-%s').getBoundingClientRect().top)" % cur)
        ok(pg2.evaluate(Y) > 100 and 90 <= top <= 844 * 0.45 + 2, 'reopened after ten sets, the page is at the exercise in hand (it sits %d px from the top, page at %d)' % (top, pg2.evaluate(Y)))
        pg2.close(); c.close()

        # ---- Body: the usual entry is one line
        c, pg = page(fresh()); js(pg, "location.hash='progress'", 400); js(pg, "clk('#view .seg [data-act=\"prog\"][data-v=\"body\"]')", 500)
        rows = pg.evaluate("[].map.call(document.querySelectorAll('table.hist tr'), function (r) { return [Math.round(r.getBoundingClientRect().height), r.cells[1].textContent]; })")
        ok(rows and all(h <= 58 for h, t in rows) and all(re.match(r'^[\d.]+ kg · waist [\d.]+ cm$', t) for h, t in rows), 'an entry with weight and waist is one line: %s' % rows[:2])
        c.close(); b.close()
finally:
    srv.terminate()
ok(not errs, 'no page errors: %s' % errs[:3])
print('SOME FAILED: %d' % len(fails) if fails else 'stable: all passed')
sys.exit(1 if fails else 0)
