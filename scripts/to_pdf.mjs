// Print an HTML deck (1920x1080 <section> slides, @page size set) to PDF, one slide per page.
//   node to_pdf.mjs <deck.html|url> <out.pdf>
import fs from 'node:fs'; import { launch, sleep, toUrl } from './cdp.mjs';
const [IN, OUT] = process.argv.slice(2);
if (!IN || !OUT) { console.error('usage: to_pdf.mjs <deck.html> <out.pdf>'); process.exit(1); }
const { send, ev, close } = await launch();
await send('Page.navigate', { url: toUrl(IN) }); await sleep(2500);
await ev('document.fonts.ready.then(() => 1)');
const n = await ev(`(() => { const s = document.querySelectorAll('body > section'); s.forEach((e) => { e.style.cssText += ';display:flex;position:relative;left:0;top:0;transform:none;page-break-after:always'; }); document.documentElement.style.overflow = document.body.style.overflow = 'visible'; return s.length; })()`);
await sleep(500);
const r = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
fs.writeFileSync(OUT, Buffer.from(r.result.data, 'base64'));
console.log(`wrote ${OUT}: ${n} slides`); await close();
