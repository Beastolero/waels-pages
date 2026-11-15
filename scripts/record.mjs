// Records scripted takes of the real Metra app in headless Chrome.
//   node landing/video/record.mjs <frames-dir> <app-url> [scene...]
// Frames are captured at full resolution in a loop (~17 fps at 2x), each with its timestamp. The script also logs the cursor path,
// clicks and the boxes of elements the camera should frame. landing/video/camera.py turns a take into a video.
import { spawn } from "node:child_process";
import fs from "node:fs";

const [OUT, BASE, ...only] = process.argv.slice(2);
if (!OUT || !BASE) { console.error("usage: record.mjs <frames-dir> <app-url> [scene...]"); process.exit(1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9461;
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/.profile`, "--hide-scrollbars",
  "--no-first-run", "--no-default-browser-check", "--enable-gpu-rasterization", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 50; i++) { try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch { await sleep(200); } }

async function session() {
  const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map(); const handlers = [];
  ws.addEventListener("message", (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
    else if (d.method) handlers.forEach((h) => h(d));
  });
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.log("  js:", JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails).slice(0, 200)); return r.result?.result?.value; };
  return { ws, send, ev, on: (h) => handlers.push(h) };
}

// ---------------------------------------------------------------- one take
async function take(name, { w, h, dpr, mobile = false }, script) {
  const dir = `${OUT}/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const s = await session();
  await s.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
  if (mobile) await s.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await s.send("Page.enable");
  await s.send("Page.navigate", { url: BASE });
  let ready = false;
  for (let i = 0; i < 80 && !ready; i++) { await sleep(250); ready = await s.ev(`document.readyState === 'complete' && !!document.querySelector('#stats') && !!document.querySelector('.chip')`); }
  if (!ready) throw new Error(`app at ${BASE} never loaded for take "${name}"`);
  await sleep(1500);
  await s.ev(`document.documentElement.style.setProperty('caret-color','transparent'); 1`);

  // Full-resolution capture loop (the screencast only delivers 1x frames headless): ~17 fps at 2x.
  const frames = []; let n = 0; let recording = true; let paused = false; let inflight = Promise.resolve();
  const wall0 = Date.now();
  const loop = (async () => {
    while (recording) {
      if (paused) { await sleep(5); continue; }
      const t = (Date.now() - wall0) / 1000;
      inflight = s.send("Page.captureScreenshot", { format: "jpeg", quality: 88, optimizeForSpeed: true });
      const r = await inflight;
      const t2 = (Date.now() - wall0) / 1000;
      const file = `f${String(n++).padStart(5, "0")}.jpg`;
      fs.writeFileSync(`${dir}/${file}`, Buffer.from(r.result.data, "base64"));
      frames.push({ file, t: (t + t2) / 2 });
    }
  })();
  const now = () => (Date.now() - wall0) / 1000;
  const log = { cursor: [], marks: {} };
  let cur = [w * 0.62, h * 0.7];
  log.cursor.push({ t: 0, x: cur[0], y: cur[1], kind: "at" });

  // input events are dropped while a capture is in flight, so pause the loop around them
  const input = async (params) => { paused = true; await inflight; const r = await s.send("Input.dispatchMouseEvent", params); paused = false; return r; };
  const rect = async (sel, text, scroll = true) => s.ev(`(() => {
    const all = [...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.offsetParent !== null || e.getClientRects().length);
    const e = ${text ? `all.filter((e) => e.textContent.trim().startsWith(${JSON.stringify(text)})).pop()` : "all[all.length - 1]"};
    if (!e) return null; if (${scroll}) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
  const api = {
    s, w, h, sleep, now,
    async mark(key, sels = {}) {
      const out = {};
      for (const [k, v] of Object.entries(sels)) out[k] = Array.isArray(v) ? v : await rect(v, null, false);
      log.marks[key] = { t: now(), rects: out };
    },
    async moveTo(x, y, ms = 650) {
      log.cursor.push({ t: now(), x: cur[0], y: cur[1], kind: "from" });
      await sleep(ms); cur = [x, y];
      log.cursor.push({ t: now(), x, y, kind: "at" });
      await input({ type: "mouseMoved", x, y });
    },
    async click(sel, text, { ms = 650, after = 500 } = {}) {
      const r = await rect(sel, text); if (!r) { console.log("  MISSING", sel, text || ""); return null; }
      await sleep(120);
      const r2 = await rect(sel, text);
      const x = r2[0] + r2[2] / 2, y = r2[1] + r2[3] / 2;
      await api.moveTo(x, y, ms);
      log.cursor.push({ t: now(), x, y, kind: "click" });
      await input({ type: "mousePressed", x, y, button: "left", clickCount: 1 });
      await sleep(60);
      await input({ type: "mouseReleased", x, y, button: "left", clickCount: 1 });
      await sleep(after); return r2;
    },
    async drag(from, to, ms = 1800, steps = 60) {
      await api.moveTo(from[0], from[1], 500);
      await input({ type: "mousePressed", x: from[0], y: from[1], button: "left", clickCount: 1 });
      log.cursor.push({ t: now(), x: from[0], y: from[1], kind: "down" });
      for (let i = 1; i <= steps; i++) {
        const k = i / steps, e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        const x = from[0] + (to[0] - from[0]) * e, y = from[1] + (to[1] - from[1]) * e;
        await input({ type: "mouseMoved", x, y, button: "left", buttons: 1 });
        log.cursor.push({ t: now(), x, y, kind: "drag" });
        await sleep(ms / steps);
      }
      await input({ type: "mouseReleased", x: to[0], y: to[1], button: "left", clickCount: 1 });
      log.cursor.push({ t: now(), x: to[0], y: to[1], kind: "up" }); cur = to;
    },
    async type(sel, text, cps = 14) {
      await api.click(sel, null, { after: 150 });
      for (const ch of text) { await s.send("Input.insertText", { text: ch }); await sleep(1000 / cps); }
    },
    async key(key, code = key, keyCode = 13) {
      await s.send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: keyCode });
      await s.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: keyCode });
    },
    async waitFor(sel, ms = 12000) {
      const t = Date.now();
      while (Date.now() - t < ms) { if (await s.ev(`!!document.querySelector(${JSON.stringify(sel)})`)) return true; await sleep(120); }
      console.log("  never appeared:", sel); return false;
    },
    ev: s.ev, rect,
  };
  await script(api);
  await sleep(300);
  recording = false; await loop;
  log.end = now();
  fs.writeFileSync(`${dir}/take.json`, JSON.stringify({ name, w, h, dpr, frames, ...log }, null, 1));
  console.log(name, frames.length, "frames,", log.end.toFixed(1), "s");
  s.ws.close();
}

// ---------------------------------------------------------------- scenes
const LAST_BOT = "#messages .msg-bot:last-of-type";
const scenes = {
  // Ask "How many doors?", open the calculation, show the doors on the plan.
  async ask(a) {
    await a.sleep(900);
    await a.mark("start", { app: "#app", plan: "#plan-view", chat: "#chat" });
    const before = await a.ev(`document.querySelectorAll('#messages .msg-bot').length`);
    await a.click(".chip", "How many doors?", { after: 300 });
    await a.waitFor(`#messages .msg-bot:nth-of-type(n+${before + 1}) details.reason`); await a.sleep(1000);
    await a.mark("answer", { bot: LAST_BOT, chat: "#chat", plan: "#plan-view" });
    await a.click(`${LAST_BOT} details.reason summary`, null, { after: 900 });
    await a.mark("calc", { bot: LAST_BOT, chat: "#chat" });
    await a.click(`${LAST_BOT} button`, "Show on plan", { after: 1200 });
    await a.mark("lit", { plan: "#plan-view", svg: "#plan-svg", bot: LAST_BOT });
    await a.moveTo(a.w * 0.42, a.h * 0.55, 900);
    await a.sleep(2200);
    await a.mark("end", { app: "#app" });
  },
  // An answer becomes an order line, then a product is chosen: packs and price appear.
  async order(a) {
    await a.sleep(600);
    await a.click(".chip", "What is the area of apartment A?", { after: 300 });
    await a.waitFor(`${LAST_BOT} .add-order`); await a.sleep(900);
    await a.mark("answer", { bot: LAST_BOT });
    await a.click(`${LAST_BOT} .add-order`, null, { after: 900 });
    await a.click('.nav [data-view="order"]', null, { after: 1200 });
    await a.mark("order", { line: "#order .oline", order: "#order" });
    await a.click('#order [data-k="waste_pct"]', null, { after: 150 });
    await a.ev(`document.querySelector('#order [data-k="waste_pct"]').select(); 1`);
    for (const ch of "10") { await a.s.send("Input.insertText", { text: ch }); await a.sleep(120); }
    await a.key("Tab", "Tab", 9); await a.sleep(700);
    await a.click('#order [data-pick="0"]', null, { after: 900 });
    for (let i = 0; i < 40 && !(await a.ev(`!!document.querySelector('#order [data-use]')`)); i++) await a.sleep(250);
    await a.mark("picker", { line: "#order .oline" });
    await a.sleep(900);
    await a.click('#order [data-use="0"]', null, { after: 1500 });
    await a.mark("priced", { line: "#order .oline", total: "#order .order-total" });
    await a.sleep(2400);
  },
  // Open the 3D model and orbit it.
  async model(a) {
    await a.click('.nav [data-view="3d"]', null, { after: 2600 });
    const c = await a.rect("#three-canvas");
    await a.mark("start", { canvas: "#three-canvas" });
    const cx = c[0] + c[2] * 0.5, cy = c[1] + c[3] * 0.55;
    await a.drag([cx - 140, cy], [cx + 170, cy - 30], 2600, 90);
    await a.sleep(500);
    await a.drag([cx + 120, cy + 10], [cx - 60, cy + 40], 2000, 70);
    await a.sleep(1400);
    await a.mark("end", { canvas: "#three-canvas" });
  },
  // Review inbox at phone width: scroll the issues, open one on the plan.
  async review(a) {
    await a.click('[data-view="review"]', null, { after: 1400 });
    await a.mark("inbox", { list: "#review", first: ".inbox-item" });
    await a.ev(`(() => { const m = [...document.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.contains(document.querySelector('.inbox-item'))); (m || document.scrollingElement).scrollBy({ top: 260, behavior: 'smooth' }); return 1; })()`);
    await a.sleep(1300);
    await a.ev(`(() => { const m = [...document.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.contains(document.querySelector('.inbox-item'))); (m || document.scrollingElement).scrollBy({ top: -260, behavior: 'smooth' }); return 1; })()`);
    await a.sleep(1100);
    await a.click(".inbox-item button", "Review on plan", { after: 2200 });
    await a.mark("plan", { app: "#app", ctx: "#plan-context", plan: "#plan-view" });
    await a.sleep(1800);
  },
  // Phone: ask a question, see the answer on the plan.
  async phone(a) {
    await a.sleep(700);
    await a.click('.mnav [data-view="chat"], [data-view="chat"]', null, { after: 900 });
    await a.click(".chip", "How many toilets?", { after: 300 });
    await a.waitFor(`${LAST_BOT} details.reason`); await a.sleep(1100);
    await a.click(`${LAST_BOT} button`, "Show on plan", { after: 2600 });
    await a.sleep(1200);
  },
};
const VIEWS = {
  ask: { w: 1440, h: 900, dpr: 2 },
  order: { w: 1440, h: 900, dpr: 2 },
  model: { w: 1440, h: 900, dpr: 2 },
  review: { w: 520, h: 900, dpr: 3, mobile: true },
  phone: { w: 390, h: 844, dpr: 3, mobile: true },
};
for (const [name, fn] of Object.entries(scenes)) if (!only.length || only.includes(name)) await take(name, VIEWS[name], fn);
chrome.kill();
