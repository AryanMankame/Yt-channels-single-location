// overlay.html -> build/overlay.mov (transparent captions and labels)
const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path');
(async () => { const only = process.argv[2]; const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.error(e.message)); await p.goto('file://' + path.join(__dirname, 'overlay.html'));
  const shot = t => p.evaluate(t => { seek(t); return document.getElementById('ui').toDataURL('image/png').split(',')[1]; }, t).then(s => Buffer.from(s, 'base64'));
  if (only) { for (const t of only.split(',')) require('fs').writeFileSync(path.join(__dirname, `build/ov_${t}.png`), await shot(+t)); await b.close(); return; }
  const n = Math.round(await p.evaluate('DURATION*FPS')), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-i', '-', '-c:v', 'qtrle', path.join(__dirname, 'build/overlay.mov')], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) if (!ff.stdin.write(await shot(i / 30))) await new Promise(r => ff.stdin.once('drain', r)); ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.log('overlay', n); })();
