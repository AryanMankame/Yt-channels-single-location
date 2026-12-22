// Effects only, no music: puts every scene's sound cues on one timeline and mixes them once.
// usage: node sfx.mjs out.wav total "sceneFile:start" ...
// (Mixing scene by scene normalises each one to full loudness, which lifts quiet scenes over the voice.)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const lib = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../.claude/skills/director/lib');
for (const f of ['motion.js', 'sound.js']) vm.runInThisContext(fs.readFileSync(path.join(lib, f), 'utf8'), { filename: f });
const [out, total, ...scenes] = process.argv.slice(2), cues = [];
for (const s of scenes) { const i = s.lastIndexOf(':'), file = s.slice(0, i), at = +s.slice(i + 1), src = fs.readFileSync(path.join(path.dirname(file), 'common.js'), 'utf8') + fs.readFileSync(file, 'utf8');
  let spec; new Function('film', src)((x) => { spec = x; }); cues.push(...MOTION.compile(spec).cues.map((c) => ({ ...c, t: c.t + at }))); }
cues.sort((a, b) => a.t - b.t); const m = SOUND.mix(cues, { dur: +total, target: -20 }); fs.writeFileSync(out, SOUND.wav(m)); console.log(`${path.basename(out)}: ${m.rows.length} effects, no music, ${m.lufs.toFixed(1)} LUFS`);
