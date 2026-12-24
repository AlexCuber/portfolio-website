// A page of figures to look at: node tools/figure_sheet.js out.html [light|dark] [phases|small|still] [filter,filter,=exact-key]
// phases: each movement at five moments (a round one at eight); small: as in the lists; still: one large picture each. Open the page in a browser.
const fs = require('fs'), path = require('path'), SRC = path.join(__dirname, '..', 'src');
require('./figure_frames.js'); const I = global.ILLO; require(path.join(SRC, 'illo-frames.js'));
const [, , out, theme = 'light', mode = 'phases', filter = ''] = process.argv; if (!out) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 2).join('\n')); process.exit(1); }
const css = fs.readFileSync(path.join(SRC, 'app.css'), 'utf8'), d0 = css.indexOf('/*@DARK{*/'), d1 = css.indexOf('/*}@DARK*/');
const vars = (s) => (s.match(/--(il-[\w-]+|illo-bg|hot|out|out-sky|out-ink|sun):[^;]+;/g) || []).join(''), cut = (a, b) => css.slice(css.indexOf(a), css.indexOf(b));
const style = ':root{' + vars(css.slice(0, d0)) + (theme === 'dark' ? vars(css.slice(d0, d1)) : '') + '}' + cut('/* the exercise figures (illo-body.js', '.guide {') + cut('svg.out { --illo-bg', '.out-tiles {') + '.moon,.stars,.sun-h{display:none}';
const list = require(path.join(SRC, 'library.js')).build(JSON.parse(fs.readFileSync(path.join(SRC, 'plan.json'), 'utf8'))), mus = {};
list.forEach(e => { const m = Object.keys(e.muscles), hot = m.filter(x => e.muscles[x] >= 1); if (hot.length && !mus[e.illo]) mus[e.illo] = { hot, warm: m.filter(x => e.muscles[x] < 1) }; });
const F = filter.split(',').filter(Boolean), keys = I.keys().filter(k => !F.length || F.some(f => f[0] === '=' ? k === f.slice(1) : k.includes(f)));
const pic = (k, t, size) => { const s = mode === 'small', b = I.frame(k, s); return `<svg${/^out-/.test(k) ? ' class="out"' : ''} viewBox="${b[0]} ${b[1]} ${b[2]} ${b[2]}" width="${size}" height="${size}">${I.render(k, t, Object.assign(s ? { small: 1 } : {}, mus[k]))}</svg>`; };
const at = (k) => { const e = I.get(k); return e.fn ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => i / 8) : e.at || e.b ? [0, 0.25, 0.5, 0.75, 1] : [0]; };
const body = keys.map(k => `<figure><figcaption>${k}</figcaption>${mode === 'phases' ? at(k).map(t => pic(k, t, 180)).join('') : pic(k, null, mode === 'small' ? 60 : 300)}</figure>`).join('');
fs.writeFileSync(out, `<!doctype html><meta charset="utf-8"><title>Figures</title><style>${style}body{margin:12px;background:${theme === 'dark' ? '#0b1719;color:#dfe9ea' : '#fff'};font:12px sans-serif;display:flex;flex-wrap:wrap;gap:12px}figure{margin:0}svg{background:var(--illo-bg);border-radius:12px;margin:2px 4px 2px 0}</style>${body}`);
console.log(keys.length + ' figures in ' + out);
