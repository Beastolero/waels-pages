// Full-page screenshots and layout checks at standard widths.
//   node check_layout.mjs <index.html|url> <out-dir> [widths=1920,1440,1080,768,390]
// Reports horizontal scroll, labels overflowing their box, dead/placeholder links and template leftovers.
import fs from 'node:fs'; import path from 'node:path'; import { launch, sleep, toUrl } from './cdp.mjs';
const [IN, OUT, W = '1920,1440,1080,768,390'] = process.argv.slice(2);
if (!IN || !OUT) { console.error('usage: check_layout.mjs <page> <out-dir> [widths]'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const { send, ev, close } = await launch();
let bad = 0;
for (const w of W.split(',').map(Number)) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 768 });
  await send('Page.navigate', { url: toUrl(IN) }); await sleep(2500);
  const r = await ev(`(() => {
    const out = { hscroll: document.documentElement.scrollWidth - innerWidth, overflow: [], links: [], leftovers: [] };
    document.querySelectorAll('h1,h2,h3,p,b,a,.btn,.fc,.tag,.mono-label').forEach((e) => {
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.overflowX === 'auto' || cs.overflowX === 'scroll') return;
      if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && cs.display !== 'inline') out.overflow.push((e.className || e.tagName) + ': ' + e.textContent.trim().slice(0, 40)); });
    document.querySelectorAll('a').forEach((a) => { const h = a.getAttribute('href'); if (!h || h === '#' || /example\\.com|todo|placeholder/i.test(h)) out.links.push(a.textContent.trim().slice(0, 30) || '(empty)');
      else if (h.startsWith('#') && h.length > 1 && !document.getElementById(h.slice(1))) out.links.push(h); });
    const t = document.body.innerText; for (const k of ['Metra', 'Stoa', 'takeoff']) if (t.includes(k)) out.leftovers.push(k);
    out.height = document.documentElement.scrollHeight; return out; })()`);
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: Math.min(r.height, 16000), deviceScaleFactor: 1, mobile: w < 768 });
  await sleep(800);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70, captureBeyondViewport: true });
  const f = path.join(OUT, `page-${w}.jpg`); fs.writeFileSync(f, Buffer.from(shot.result.data, 'base64'));
  const issues = [r.hscroll > 0 && `horizontal scroll ${r.hscroll}px`, r.overflow.length && `overflow: ${r.overflow.slice(0, 5).join(' | ')}`,
    r.links.length && `links: ${r.links.slice(0, 5).join(', ')}`, r.leftovers.length && `template words: ${r.leftovers.join(', ')}`].filter(Boolean);
  bad += issues.length;
  console.log(`${w}px  ${issues.length ? issues.join('; ') : 'ok'}  -> ${f}`);
}
await close(); process.exit(bad ? 2 : 0);
