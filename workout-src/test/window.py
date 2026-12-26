"""Where a window opens (25 Dec 2026). His report: "when one of the milestones is clicked, the window opens all the way up, so
you can't even see it at first, because you need to scroll all the way up to see it".
A window (sheet) has to stand on the part of the page that is on the screen, on an iPhone whose browser fixes things to the page
instead of the screen, and in a frame as tall as its content, where the page around the app is what scrolls. The page under it
stays where it is. No iPhone here: the test makes the browser misbehave the way he described and looks where the window lands."""
import json, sys, os, subprocess, time, tempfile, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); PORT = 8871; OUT = 8872
exec('def seed' + open(os.path.join(ROOT, 'look.py')).read().split('def seed')[1].split('async def main')[0])
PLAN = json.load(open(os.path.join(ROOT, '..', 'src', 'plan.json')))
fails = []; errs = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
HELP = "window.q = function (s) { return document.querySelector(s); }; window.clk = function (s, i) { var e = document.querySelectorAll(s)[i || 0]; if (!e) throw new Error('no ' + s); e.click(); };"
IPHONE = "Object.defineProperty(navigator, 'standalone', { get: function () { return true; } });"
# what an iPhone was seen to do: the fixed window is placed against the top of the page
BROKEN = "addEventListener('DOMContentLoaded', function () { var s = document.createElement('style'); s.textContent = '.scrim { position: absolute; bottom: auto; height: 100% }'; document.head.appendChild(s); });"
SEEN = "(function () { var r = q('#sheet').getBoundingClientRect(), c = q('#scrim').getBoundingClientRect(), h = innerHeight; return { open: !q('#scrim').hidden, top: Math.round(r.top), bottom: Math.round(r.bottom), dim: [Math.round(c.top), Math.round(c.bottom)], h: h, y: Math.round(scrollY) }; })()"
def seen(r): return r['open'] and 0 <= r['top'] < r['h'] * 0.75 and abs(r['bottom'] - r['h']) <= 1 and r['dim'][0] <= 0 and r['dim'][1] >= r['h'] - 1

wrap = tempfile.mkdtemp(prefix='hitit-window-')
open(os.path.join(wrap, 'tall.html'), 'w').write('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}iframe{display:block;width:100%;height:2300px;border:0}p{height:300px;margin:0}</style><p>before</p><iframe id="f" src="http://localhost:' + str(PORT) + '/artifact/index.html"></iframe><p>after</p>')
srv = [subprocess.Popen([sys.executable, '-m', 'http.server', str(p), '--bind', '127.0.0.1'], cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for p, d in ((PORT, os.path.join(ROOT, '..', 'dist')), (OUT, wrap))]; time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(st, init='', w=390, h=844, url=None, mobile=True):
            c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile, service_workers='block', color_scheme='light', locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            pg = c.new_page(); pg.add_init_script(HELP + init); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(url or 'http://127.0.0.1:%d/pwa/index.html' % PORT); pg.wait_for_timeout(600); return c, pg
        def js(pg, code, wait=260): pg.evaluate(code); pg.wait_for_timeout(wait)
        def fresh(tab='progress', prog='overview', **ui): st = seed(); st['settings'] = {'setupDone': True}; st['ui'] = dict({'tab': tab, 'prog': prog}, **ui); return st
        def down(pg, sel, i=0): js(pg, "document.querySelectorAll('%s')[%d].scrollIntoView({ block: 'center' })" % (sel, i), 200)

        # ---- a milestone, from the bottom of Overview
        for name, init in (('any phone', ''), ('an iPhone', IPHONE), ('an iPhone that fixes the window to the page', IPHONE + BROKEN)):
            c, pg = page(fresh(), init); down(pg, '[data-act="ms-open"]', 4); y0 = pg.evaluate('Math.round(scrollY)')
            js(pg, "clk('[data-act=\"ms-open\"]', 4)", 500); r = pg.evaluate(SEEN)
            ok(y0 > 500 and seen(r) and r['y'] == y0, '%s: a milestone opens on the screen, and the page stays at %d (%s)' % (name, y0, r))
            js(pg, "clk('#sheet [data-act=\"sheet-x\"]')", 300); ok(pg.evaluate("q('#scrim').hidden") and pg.evaluate('Math.round(scrollY)') == y0 and pg.evaluate("q('#scrim').getAttribute('style') || ''") == '', 'closing it leaves the page where it was, and nothing behind')
            c.close()

        # ---- every other window that opens further down a page
        for what, st, sel, i in (('an exercise in the list', fresh('exercises', lib3='exercises'), '[data-act="open-ex"]', 30), ('a stretch in Mobility', fresh('exercises', lib3='mobility'), '[data-act="prep-move"]', 20), ('the goal in Body', fresh('progress', 'body'), '[data-act="goal-open"]', 0), ('the weight on Train', fresh('log'), '[data-act="weigh-open"]', 0)):
            c, pg = page(st, IPHONE + BROKEN); n = pg.evaluate("document.querySelectorAll('%s').length" % sel); i = min(i, n - 1)
            js(pg, "document.body.style.paddingTop = '700px'", 100); down(pg, sel, i); y0 = pg.evaluate('Math.round(scrollY)'); js(pg, "clk('%s', %d)" % (sel, i), 500); r = pg.evaluate(SEEN)
            ok(n > 0 and y0 > 100 and seen(r) and r['y'] == y0, '%s opens on the screen too, from %d (%s)' % (what, y0, r)); c.close()
        # in a running workout
        c, pg = page(fresh('log'), IPHONE + BROKEN); js(pg, "clk('[data-act=\"pre\"]')", 300); js(pg, "clk('#wbar-fin')", 500); js(pg, "window.scrollTo(0, 99999)", 200); y0 = pg.evaluate('Math.round(scrollY)')
        js(pg, "clk('#view [data-act=\"add-ex\"]')", 500); r = pg.evaluate(SEEN); ok(y0 > 300 and seen(r), 'and so does the list to add an exercise from, at the end of a workout (%s)' % r)

        # ---- a field in a window: the phone moves the page to show it, and afterwards the window is back in its place
        js(pg, "q('#sheet input').focus(); window.scrollBy(0, -140)", 200); a = pg.evaluate(SEEN)
        js(pg, "document.activeElement.blur()", 700); r = pg.evaluate(SEEN)
        ok(a['bottom'] != a['h'] and seen(r), 'while a field is typed in the window goes with the page, and is put right when the keyboard has gone (%s, %s)' % (a, r))
        js(pg, "clk('#sheet [data-act=\"sheet-x\"]')", 300); ok(pg.evaluate('Math.round(scrollY)') == y0, 'and the page is back at %d' % y0); c.close()

        # ---- a finger on a window does not move the page; what scrolls in the window still does
        c, pg = page(fresh(), IPHONE); cdp = c.new_cdp_session(pg); down(pg, '[data-act="ms-open"]', 4); y0 = pg.evaluate('Math.round(scrollY)')
        def drag(x, y1, y2):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y1}]})
            for k in range(1, 11): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y1 + (y2 - y1) * k / 10}]}); pg.wait_for_timeout(16)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(400)
        drag(195, 600, 700); free = pg.evaluate('Math.round(scrollY)'); down(pg, '[data-act="ms-open"]', 4); y0 = pg.evaluate('Math.round(scrollY)')
        js(pg, "clk('[data-act=\"ms-open\"]', 4)", 500); ok(pg.evaluate("document.documentElement.style.overflow") == '', 'on an iPhone the page is not told to stop scrolling: that is what moves the window there')
        drag(195, 60, 20); drag(195, 20, 90); y1 = pg.evaluate('Math.round(scrollY)'); drag(195, 500, 700); y2 = pg.evaluate('Math.round(scrollY)')
        ok(free < y0 and y1 == y0 and y2 == y0, 'a finger moves the page without a window (%d to %d), and not with one (%d, %d)' % (y0, free, y1, y2)); c.close()
        c, pg = page(fresh(), IPHONE, h=600); cdp = c.new_cdp_session(pg); down(pg, '[data-act="ms-open"]', 4); js(pg, "clk('[data-act=\"ms-open\"]', 4)", 500); y0 = pg.evaluate('Math.round(scrollY)'); drag(195, 480, 300)
        ok(pg.evaluate("q('#sheet').scrollTop") > 60 and pg.evaluate('Math.round(scrollY)') == y0, 'a list longer than the window scrolls inside it (%d px)' % pg.evaluate("q('#sheet').scrollTop")); c.close()

        # ---- a frame as tall as the page: the page around it scrolls
        def frame(st, w=390, h=780):
            c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': w, 'height': h}, has_touch=True, is_mobile=True, service_workers='block', locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            pg = c.new_page(); pg.add_init_script(HELP); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:%d/tall.html' % OUT); pg.wait_for_timeout(1200); return c, pg, pg.frames[1]
        ON = "(function (y, h) { var r = q('#sheet').getBoundingClientRect(); return { open: !q('#scrim').hidden && getComputedStyle(q('#scrim')).visibility === 'visible', top: Math.round(r.top + 300 - y), bottom: Math.round(r.bottom + 300 - y), h: h }; })"
        for sel, i, at in (('[data-act="ms-open"]', 4, 1300), ('[data-act="settings"]', 0, 200)):
            c, pg, f = frame(fresh()); js(pg, 'window.scrollTo(0, %d)' % at, 300); f.evaluate("clk('%s', %d)" % (sel, i)); pg.wait_for_timeout(600); y = pg.evaluate('scrollY'); r = f.evaluate(ON + '(%d, 780)' % y)
            ok(y == at and r['open'] and 0 <= r['top'] < 600 and r['bottom'] <= 781, 'in a frame as tall as the page the window stands in the part that is seen (page at %d: %s)' % (at, r)); c.close()
        c, pg, f = frame(fresh('progress', 'lifts')); js(pg, 'window.scrollTo(0, 1100)', 300); f.evaluate("clk('[data-act=\"lift-all\"]')"); pg.wait_for_timeout(500); y = pg.evaluate('scrollY')
        ok(250 <= y <= 320, 'and a page opened from further down shows its beginning (the page around it went from 1100 to %d)' % y); c.close()
        b.close()

        # ---- a computer with a scroll bar: the page does not shift when a window opens
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'], ignore_default_args=['--hide-scrollbars'])
        c, pg = page(fresh(), '', 900, 700, mobile=False); X = "[q('.app').getBoundingClientRect().left, q('.app').getBoundingClientRect().width, document.documentElement.scrollHeight]"
        down(pg, '[data-act="ms-open"]', 4); bar = pg.evaluate('innerWidth - document.documentElement.clientWidth'); x0 = pg.evaluate(X); y0 = pg.evaluate('Math.round(scrollY)'); js(pg, "clk('[data-act=\"ms-open\"]', 4)", 500); x1 = pg.evaluate(X); r = pg.evaluate(SEEN)
        ok(x0 == x1 and seen(r) and r['y'] == y0, 'a computer with a scroll bar of %d px: nothing shifts (%s, %s)' % (bar, x0, x1))
        js(pg, "clk('#sheet [data-act=\"sheet-x\"]')", 300); ok(pg.evaluate(X) == x0 and pg.evaluate("document.body.style.paddingRight") == '', 'nor when it closes'); c.close(); b.close()
finally:
    for s in srv: s.terminate()
ok(not errs, 'no script errors: %s' % errs)
print('\n%d failed' % len(fails) if fails else '\nAll passed'); sys.exit(1 if fails else 0)
