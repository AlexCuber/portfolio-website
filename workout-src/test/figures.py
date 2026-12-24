"""The exercise figures (24 Dec 2026): their own checks (node test/figures.js), then in the app: every picture in a long list gets drawn, small ones stay
light, the muscle an exercise is for can be seen in its still picture, a figure on screen moves without being built anew, goes on where it was when the page is drawn again, and stands still for who prefers that."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8823
PLAN = json.load(open(os.path.join(ROOT, '..', 'src', 'plan.json')))
exec('def seed' + open(os.path.join(ROOT, 'look.py')).read().split('def seed')[1].split('async def main')[0])
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
r = subprocess.run(['node', os.path.join(ROOT, 'figures.js')], capture_output=True, text=True)
print(r.stdout.rstrip()); ok(r.returncode == 0 and 'figures: all passed' in r.stdout, 'the figures pass their own checks (%d lines)' % r.stdout.count('  ok ')); print(r.stderr[-400:])

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(scheme='light', rm='no-preference', palette=None):
            st = seed(); st['settings'] = {'setupDone': True}
            if palette: st['settings']['palette'] = palette
            c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme=scheme, reduced_motion=rm, locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 999, later: 0 }))")
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(600)
            return c, pg
        def go(pg, sel, wait=300): pg.evaluate("function (s) { document.querySelector(s).click(); }", sel); pg.wait_for_timeout(wait)
        EMPTY = "[].filter.call(document.querySelectorAll('.thumb svg, .illo svg, .fold-th svg'), function (s) { return s.innerHTML.length < 400; }).length"
        c, pg = page()
        ok(pg.locator('.strip svg[data-illo]').count() >= 4 and pg.evaluate(EMPTY) == 0, 'Train: the pictures of the next session are drawn (%d)' % pg.locator('.strip svg').count())
        a = pg.evaluate("function () { var s = document.querySelector('.strip svg'), n = [].slice.call(s.querySelectorAll('*')); window.__n = n; return s.innerHTML; }"); pg.wait_for_timeout(700)
        same = pg.evaluate("function () { var s = document.querySelector('.strip svg'), m = [].slice.call(s.querySelectorAll('*')); return [s.innerHTML, m.length === window.__n.length]; }")
        ok(a != same[0] and same[1], 'they move, and keep their shapes while they do')
        kept = pg.evaluate("function () { var s = document.querySelector('.strip svg'); window.__n = [].slice.call(s.querySelectorAll('*')); return new Promise(function (r) { setTimeout(function () { var m = [].slice.call(s.querySelectorAll('*')); r(m.every(function (e, i) { return e === window.__n[i]; })); }, 500); }); }")
        ok(kept, 'only the outlines change: the same elements stay in the page')
        # the library: a long list
        go(pg, '[data-tab="exercises"]'); go(pg, '[data-act="lib3"][data-v="exercises"]')
        pg.evaluate("function () { [].find.call(document.querySelectorAll('#view button'), function (e) { return e.textContent.trim() === 'All'; }).click(); }")
        first = pg.evaluate("function () { return [].filter.call(document.querySelectorAll('.lib-row .thumb svg'), function (s) { var r = s.getBoundingClientRect(); return r.top < innerHeight && s.innerHTML.length < 400; }).length; }")
        ok(first == 0, 'the whole library: every row on the screen has its picture at once')
        pg.wait_for_timeout(1500); n = pg.locator('.lib-row .thumb svg').count()
        ok(n >= 139 and pg.evaluate(EMPTY) == 0 and pg.locator('svg[data-still]').count() == 0, 'a moment later all %d rows have theirs' % n)
        size = pg.evaluate("[].reduce.call(document.querySelectorAll('.lib-row .thumb svg'), function (a, s) { return a + s.innerHTML.length; }, 0)"); ok(size < 2100000, 'and the list stays light: %d KB' % (size // 1024))
        pg.fill('#lib-q', 'curl'); pg.wait_for_timeout(700); ok(pg.locator('.lib-row').count() >= 8 and pg.evaluate(EMPTY) == 0, 'after a search the pictures are there too (%d rows)' % pg.locator('.lib-row').count())
        pg.screenshot(path=os.path.join(SH, 'FG-library.png'))
        # the main muscle must not hide behind an arm, a pad or a plate: how much of it shows, in square units (a head has about 125)
        area = pg.evaluate("""function (plan) {
          var css = '', cv = document.createElement('canvas'), x, out = []; cv.width = cv.height = 200; x = cv.getContext('2d', { willReadFrequently: true });
          [].forEach.call(document.styleSheets, function (s) { [].forEach.call(s.cssRules, function (r) { if (/^\\.il-/.test(r.selectorText || '')) css += r.cssText; }); });
          css = css.replace(/var\\(--[\\w-]+\\)/g, '#888') + '.il-h{fill:#f00}.il-k{fill:none}';
          return LIBRARY.build(plan).concat(PREP.WARM, PREP.STRETCH).reduce(function (p, e) { return p.then(function () { return new Promise(function (done) {
            var m = Object.keys(e.muscles || {}), h = m.filter(function (q) { return e.muscles[q] >= 1; }), o = h.length ? { hot: h, warm: m.filter(function (q) { return e.muscles[q] < 1; }) } : {}, f = ILLO.frame(e.illo), i = new Image();
            i.onload = function () { var d, n = 0, q; x.fillStyle = '#fff'; x.fillRect(0, 0, 200, 200); x.drawImage(i, 0, 0, 200, 200); d = x.getImageData(0, 0, 200, 200).data; for (q = 0; q < d.length; q += 4) if (d[q] > 200 && d[q + 1] < 90) n++; out.push([Math.round(n * f[2] * f[2] / 40000), e.name || e.id]); done(); };
            i.onerror = function () { out.push([-1, e.id]); done(); };
            i.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [f[0], f[1], f[2], f[2]].join(' ') + '" width="200" height="200"><style>' + css + '</style>' + ILLO.render(e.illo, null, o) + '</svg>');
          }); }); }, Promise.resolve()).then(function () { return out.sort(function (a, b) { return a[0] - b[0]; }); });
        }""", PLAN)
        ok(len(area) >= 180 and area[0][0] >= 14, 'the main muscle shows in all %d still pictures; least: %s' % (len(area), area[:5]))
        # one exercise: main muscles strong, helpers pale
        pg.fill('#lib-q', 'Barbell bench'); pg.wait_for_timeout(300); pg.locator('.lib-row').first.tap(); pg.wait_for_timeout(500)
        f = pg.evaluate("function () { var s = document.querySelector('#sheet .illo.big svg'); return [s.dataset.illo, s.dataset.mus, s.querySelectorAll('.il-h').length, s.querySelectorAll('.il-w').length, getComputedStyle(s.querySelector('.il-h')).fill, getComputedStyle(s.querySelector('.il-w')).fill, getComputedStyle(s.querySelector('.il-b')).fill]; }")
        ok(f[0] == 'bench-press' and f[1] == 'chest|triceps frontDelts' and f[2] >= 1 and f[3] >= 1 and len({f[4], f[5], f[6]}) == 3, 'a bench press marks the chest strong and its helpers pale: %s' % f)
        speed = pg.evaluate("function () { return new Promise(function (r) { var t = [], n = 0; function f(ms) { t.push(ms); if (++n < 40) requestAnimationFrame(f); else r((t[39] - t[0]) / 39); } requestAnimationFrame(f); }); }"); ok(speed < 40, 'the page keeps its pace while it moves: a picture every %.0f ms' % speed)
        pg.screenshot(path=os.path.join(SH, 'FG-sheet.png')); c.close()
        # drawn again in the middle of a movement it goes on from there
        c, pg = page()
        jump = pg.evaluate("function () { return new Promise(function (r) { setTimeout(function () { function d() { return document.querySelector('.strip svg').querySelector('.il-b').getBBox(); } var a = d(); document.querySelector('[data-tab=\"log\"]').click(); requestAnimationFrame(function () { var b = d(); r(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))); }); }, 900); }); }")
        ok(jump < 6, 'when the page is drawn again the figures go on where they were (%.1f)' % jump); c.close()
        # who asks for less motion gets a still picture
        c, pg = page(rm='reduce'); a = pg.locator('.strip svg').first.inner_html(); pg.wait_for_timeout(500); ok(len(a) > 1000 and a == pg.locator('.strip svg').first.inner_html(), 'with less motion the figures stand still'); c.close()
        # every theme gives the figure its own colours, light and dark
        seen = {}
        for scheme in ('light', 'dark'):
            for pal in (None, 'graphite', 'violet', 'lime', 'blossom', 'rainbow'):
                c, pg = page(scheme, 'reduce', pal)
                v = pg.evaluate("function () { var s = document.querySelector('.strip svg'), g = function (q) { var e = s.querySelector(q); return e && getComputedStyle(e).fill; }; var w = s.closest('.illo'); return [g('.il-b'), g('.il-t'), g('.il-r'), getComputedStyle(w).backgroundColor]; }")
                L = [sum(int(x) * k for x, k in zip(re.findall(r'\d+', q)[:3], (0.299, 0.587, 0.114))) for q in v if q]
                seen[(scheme, pal)] = tuple(v); card = pal == 'graphite'                                    # that theme's card of the next session is dark in both
                if len(L) != 4 or abs(L[0] - L[3]) < 55 or L[1] <= L[0]: ok(False, 'the figure stands out in %s %s: %s' % (scheme, pal or 'default', v))
                c.close()
        ok(len(set(seen.values())) >= 11, 'the figure has colours of its own in every theme (%d of 12 differ)' % len(set(seen.values())))
        b.close()
finally: srv.terminate()
ok(not errs, 'no page errors: %s' % errs[:3])
print('FAILED: %s' % fails if fails else 'All passed'); sys.exit(1 if fails else 0)
