// node sound.mjs 1 out.wav seconds : one effects-only track for a part, from its `cues` list
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), [n, out, dur] = process.argv.slice(2);
vm.runInThisContext(fs.readFileSync(path.join(here, '../../../../.claude/skills/director/lib/sound.js'), 'utf8'));
const s = fs.readFileSync(path.join(here, `part${n}.js`), 'utf8'), times = (s.match(/^const LIT = .*$/m) || [''])[0];
const cues = new Function(`${times}\n; return [${s.slice(s.indexOf('  cues: [') + '  cues: ['.length, s.lastIndexOf('],'))}];`)();
const m = SOUND.mix(cues.sort((a, b) => a.t - b.t), { dur: +dur, target: -20 }); fs.writeFileSync(out, SOUND.wav(m)); console.log(m.rows.length, 'effects of', cues.length, m.lufs.toFixed(1), 'LUFS');
