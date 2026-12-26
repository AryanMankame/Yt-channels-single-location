// Frame-exact renderer: node tools/render.js videos/<slug> [--fps 30] [--from 0 --to <sec>] [--stills 0,3,6]
// Serves production/ over HTTP, opens index.html?render=1 in headless Chromium, calls seek(i/fps)
// for every frame, and pipes PNG screenshots to ffmpeg -> <slug>/out/video.mp4 (1080x1920, H.264).
// Long 16:9 film: --w 1920 --h 1080 --part 1
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2), dir = args[0];
const opt = k => { const i = args.indexOf('--' + k); return i > 0 ? args[i + 1] : null; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port, outDir = path.join(ROOT, dir, 'out'); fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +(opt('w') || 1080), height: +(opt('h') || 1920) }, deviceScaleFactor: 1 });
  page.on('console', m => m.type() === 'error' && console.error('[page]', m.text()));
  page.on('pageerror', e => console.error('[page error]', e.message));
  await page.goto(`http://127.0.0.1:${port}/${dir}/index.html?render=1${opt('part') ? '&part=' + opt('part') : ''}`);
  await page.waitForFunction('window.READY === true', null, { timeout: 60000 });
  const stage = await page.$('#stage');
  const fps = +(opt('fps') || await page.evaluate('window.FPS')), dur = await page.evaluate('window.DURATION');

  if (opt('stills')) {
    for (const s of opt('stills').split(',').map(Number)) {
      await page.evaluate(t => window.seek(t), s);
      const into = opt('into'); if (into) fs.mkdirSync(path.join(outDir, into), { recursive: true });
      await stage.screenshot({ path: path.join(outDir, into ? `${into}/s_${s}.png` : `still_${String(s).padStart(5, '0')}.png`) });
    }
    console.log('stills written to', outDir); await browser.close(); server.close(); return;
  }
  const from = +(opt('from') || 0), to = +(opt('to') || dur), n = Math.round((to - from) * fps);
  const out = path.join(outDir, opt('name') || 'video.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => window.seek(t), from + i / fps);
    const buf = await stage.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 60 === 0) process.stdout.write(`frame ${i}/${n} (${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log('wrote', out, `in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
