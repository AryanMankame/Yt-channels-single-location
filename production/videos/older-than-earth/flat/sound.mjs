// node sound.mjs 1 out.wav seconds : one effects-only track for a part, from its `cues` list
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), [n, out, dur] = process.argv.slice(2);
vm.runInThisContext(fs.readFileSync(path.join(here, '../../../../.claude/skills/director/lib/sound.js'), 'utf8'));
const s = fs.readFileSync(path.join(here, `part${n}.js`), 'utf8'), { words, parts } = JSON.parse(fs.readFileSync(path.join(here, n[0] === 's' ? `../audio/${n}.json` : '../audio/paced.json'))), Q = words.filter((w) => String(w.part) === n), plain = (x) => x.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9' -]/g, '');
const at = (ph, k = 0) => { const p = plain(ph).split(' '), i = Q.findIndex((_, i) => p.every((q, j) => Q[i + j] && plain(Q[i + j].w) === q)); return Q[i + k].a - parts['part' + n][0]; };
const pick = (re) => (s.match(re) || []).join('\n'); // the word times and lists the cues use
const cues = new Function('at', `${pick(/^const NX = .*?\]|^const chain = .*?NX = \[.*?\]/gm).replace(/^const chain.*?NX/, 'const NX')};\n${pick(/^const [A-Z][A-Z_0-9]* = at\(.*$/gm)}\n${pick(/^const LIT = .*$/gm)}\n return [${s.slice(s.indexOf('  cues: [') + '  cues: ['.length, s.lastIndexOf('],'))}];`)(at);
const m = SOUND.mix(cues.sort((a, b) => a.t - b.t), { dur: +dur, target: -20 }); fs.writeFileSync(out, SOUND.wav(m)); console.log(m.rows.length, 'effects of', cues.length, m.lufs.toFixed(1), 'LUFS');
