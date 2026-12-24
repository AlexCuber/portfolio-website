// The picture frame of every exercise figure, worked out once so a phone does not have to: node tools/figure_frames.js writes src/illo-frames.js.
// Run it after changing a pose, the body or the gear; test/figures.js says when it was forgotten.
const fs = require('fs'), path = require('path'), SRC = path.join(__dirname, '..', 'src');
global.ILLO = require(path.join(SRC, 'illo-engine.js'));
['illo-body.js', 'illo-gear.js', 'illo-poses.js', 'illo-poses2.js', 'illo-poses3.js', 'illo-poses4.js'].forEach(f => require(path.join(SRC, f)));
const rows = () => ILLO.keys().map(k => JSON.stringify(k) + ':[' + ILLO.measure(k).concat(ILLO.measure(k, true)).join(',') + ']');
const text = () => { const r = rows(), lines = []; for (let i = 0; i < r.length; i += 5) lines.push('  ' + r.slice(i, i + 5).join(', ')); return '/* Made by tools/figure_frames.js: left, top and size of the frame round each figure in motion, then of the closer one for small pictures. */\nILLO.BOX = {\n' + lines.join(',\n') + '\n};\n'; };
module.exports = text;
if (require.main === module) { fs.writeFileSync(path.join(SRC, 'illo-frames.js'), text()); console.log('frames of ' + ILLO.keys().length + ' figures'); }
