// Fig 02: a polar planimeter tracing room-2.05 of the sample drawing. node landing/figure/build.mjs
// Built with the Anatomy kit (MIT, kit/LICENSE-anatomy). Writes landing/planimeter.js.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import * as M from "./mech.mjs";
import { frameSvg } from "./moving.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const strip = (file) => readFileSync(join(HERE, file), "utf8").replace(/^export /gm, "");
const plan = JSON.parse(readFileSync(join(HERE, "plan.json"), "utf8"));

// ---- truth: the real plan at 1:50, centred on the sheet ----
const CX = -5.41, CY = 13.4;
const W = ([x, y]) => [(x - CX) * M.PAPER_PER_M, (y - CY) * M.PAPER_PER_M];
const ROOM = plan.rooms.find((r) => r.id === "room-2.05");
const outline = ROOM.poly.map(W);

const BOARD_PLAN = { x: -184, y: -140, w: 368, d: 290 };
const H = { r1: 110, r2: 110, wheelS: -20, wheelN: 17, wheelR: 7, pole: [-130, -40], poleTop: 25, side: -1 };
const model = { path: M.outlinePath(outline), pole: H.pole, r1: H.r1, r2: H.r2, wheelS: H.wheelS, wheelN: 0, side: 1, sign: -1 };
// pick the elbow branch that keeps the arms on the far side, away from the viewer
const meanDepth = (side) => { let s = 0; for (let i = 0; i < 50; i++) { const E = M.elbowOf(H.pole, model.path.at(i / 50), H.r1, H.r2, side); s += E[0] + E[1]; } return s; };
model.side = H.side; // far-side branch, found by search so both arms stay on the board
// mount the wheel on the side of the arm that faces the viewer for most of the lap
{ const v = k.towardViewer(k.fitProjection([[0, 0, 0], [1, 1, 1]], 10, 10)); let m = 0; for (let i = 0; i < 100; i++) { const { n } = M.poseOf(model, i / 100); m += n[0] * v[0] + n[1] * v[1]; } H.wheelN = Math.sign(m) * Math.abs(H.wheelN); console.log("wheel side", Math.sign(m)); }
const table = M.rollTable(model);
const lap = M.readingM2(model, table[table.length - 1]);
if (Math.abs(lap - ROOM.area) > 0.005) throw new Error(`planimeter reads ${lap}, room is ${ROOM.area}`);
for (let i = 0; i <= 200; i++) {
  const { E, T } = M.poseOf(model, i / 200);
  for (const [x, y] of [E, T]) if (x < BOARD_PLAN.x + 8 || x > BOARD_PLAN.x + BOARD_PLAN.w - 8 || y < BOARD_PLAN.y + 8 || y > BOARD_PLAN.y + BOARD_PLAN.d - 30) throw new Error(`arm leaves the board at ${x.toFixed(0)},${y.toFixed(0)}`);
}
console.log(`one lap reads ${lap.toFixed(3)} m² (drawing says ${ROOM.area} m²)`);

// ---- world and camera ----
const SHEET = { x: -148.5, y: -105, w: 297, d: 210, r: 0.5 };
const FRAME = k.insetPlan(SHEET, 8);
const BOARD = { x: -184, y: -140, w: 368, d: 290, r: 6 };
const BOARD_H = 16, FOOT_H = 6, PAPER_Z = 0, BOARD_TOP = -0.6;
const WIDTH = 900, HEIGHT = 540;
const P = k.fitProjection([...k.boxCorners(BOARD, BOARD_TOP - BOARD_H - FOOT_H, 0), [H.pole[0], H.pole[1], 30]], WIDTH, HEIGHT, { pad: 18, azimuth: 45 });

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// Sutherland–Hodgman clip of a plan polygon to the drawing frame
function clip(poly, { x, y, w, d }) {
  const edges = [[(p) => p[0] >= x, (a, b) => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])]],
    [(p) => p[0] <= x + w, (a, b) => [x + w, a[1] + (b[1] - a[1]) * (x + w - a[0]) / (b[0] - a[0])]],
    [(p) => p[1] >= y, (a, b) => [a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y]],
    [(p) => p[1] <= y + d, (a, b) => [a[0] + (b[0] - a[0]) * (y + d - a[1]) / (b[1] - a[1]), y + d]]];
  let out = poly;
  for (const [inside, cross] of edges) {
    const input = out; out = [];
    for (let i = 0; i < input.length; i++) {
      const a = input[(i + input.length - 1) % input.length], b = input[i];
      if (inside(b)) { if (!inside(a)) out.push(cross(a, b)); out.push(b); } else if (inside(a)) out.push(cross(a, b));
    }
    if (!out.length) break;
  }
  return out;
}
const onFrameEdge = (a, b) => [[0, FRAME.x], [0, FRAME.x + FRAME.w], [1, FRAME.y], [1, FRAME.y + FRAME.d]].some(([i, v]) => Math.abs(a[i] - v) < 1e-6 && Math.abs(b[i] - v) < 1e-6);
// clipped outline as open runs, so no plan line is drawn along the frame
function runsOfClip(poly) {
  if (poly.length < 3) return [];
  const runs = []; let run = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if (onFrameEdge(a, b)) { if (run.length > 1) runs.push(run); run = []; continue; }
    if (!run.length) run.push(a);
    run.push(b);
  }
  if (run.length > 1) runs.push(run);
  if (runs.length > 1 && !onFrameEdge(poly[poly.length - 1], poly[0])) { const first = runs.shift(); runs[runs.length - 1].push(...first.slice(1)); }
  return runs;
}

function board() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BOARD, BOARD_TOP - BOARD_H - FOOT_H, BOARD_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(BOARD, 26))) {
    out.push(S(k.cylinder(x, y, 10, BOARD_TOP - BOARD_H - FOOT_H, 1.8, P, 32), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 7.5, BOARD_TOP - BOARD_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 32), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BOARD, BOARD_TOP - BOARD_H, BOARD_H, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(k.insetPlan(BOARD, 0), BOARD_TOP - 5, P), { tone: "faint" }) }));
  // steel straightedge along the front edge, with millimetre ticks
  const strip = { x: BOARD.x + 16, y: BOARD.y + BOARD.d - 22, w: BOARD.w - 32, d: 14, r: 1.2 };
  out.push(S(k.slabOf(strip, BOARD_TOP, 1.4, P, 4, 0.4), { tone: "mid" }));
  const ticks = k.topTicks(strip.x + 6, strip.x + strip.w - 6, 5, 10, strip.y + 0.6, BOARD_TOP + 1.4, [2.4, 4.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 3, strip.y + 7, BOARD_TOP + 1.4]), at([strip.x + strip.w - 3, strip.y + 7, BOARD_TOP + 1.4])], { size: 0.5 }));
  // corner screws of the board
  const screws = k.corners(k.insetPlan(BOARD, 0), 9).filter(([, y]) => y < strip.y);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.6, BOARD_TOP, P, 18)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, BOARD_TOP])), { size: 0.55 }));
  return out.join("");
}

function sheet() {
  const out = [];
  out.push(S(k.slabOf(SHEET, BOARD_TOP, PAPER_Z - BOARD_TOP, P, 2), { tone: "lo", flat: true }));
  out.push(L(k.planOutline(FRAME, PAPER_Z, P, 2), { tone: "mid" }));
  // the real plan: every room outline, clipped to the frame
  const others = [], doors = [];
  for (const room of plan.rooms) {
    if (room.id === ROOM.id) continue;
    for (const run of runsOfClip(clip(room.poly.map(W), FRAME))) others.push(k.onTop(run, PAPER_Z, P));
  }
  for (const door of plan.doors) {
    const poly = door.map(W);
    if (poly.every(([x, y]) => x > FRAME.x && x < FRAME.x + FRAME.w && y > FRAME.y && y < FRAME.y + FRAME.d)) doors.push(k.onTop(poly, PAPER_Z, P, true));
  }
  out.push(L(others.join(""), { tone: "lo" }), L(doors.join(""), { tone: "faint" }));
  out.push(`<path class="iso-line" data-tone="mid" data-part="room" d="${k.onTop(outline, PAPER_Z, P, true)}" style="stroke-width:.9"/>`);
  // title block with three rule lines and the scale
  const tb = { x: FRAME.x + FRAME.w - 70, y: FRAME.y + FRAME.d - 22, w: 70, d: 22, r: 0 };
  out.push(L(k.onTop([[tb.x, tb.y + tb.d], [tb.x, tb.y], [tb.x + tb.w, tb.y]], PAPER_Z, P), { tone: "mid" }));
  for (const f of [0.34, 0.6, 0.82]) out.push(L(k.lineOnTop([tb.x + 26, tb.y + tb.d * f], [tb.x + tb.w - 6, tb.y + tb.d * f], PAPER_Z, P), { tone: "faint", free: true }));
  out.push(L(k.lineOnTop([tb.x + 22, tb.y], [tb.x + 22, tb.y + tb.d], PAPER_Z, P), { tone: "lo" }));
  out.push(k.faceTextSvg(k.topMatrix([tb.x + 4, tb.y + 14], PAPER_Z, P, "x"), "1:50", { size: 5.5, tone: "mid" }));
  // scale bar: 0 to 5 m at 1:50
  const sb = { x: FRAME.x + 8, y: FRAME.y + FRAME.d - 10 };
  out.push(L(k.lineOnTop([sb.x, sb.y], [sb.x + 100, sb.y], PAPER_Z, P), { tone: "mid" }));
  out.push(L(Array.from({ length: 6 }, (_, i) => k.lineOnTop([sb.x + i * 20, sb.y - (i % 5 === 0 ? 4 : 2.5)], [sb.x + i * 20, sb.y], PAPER_Z, P)).join(""), { tone: "mid" }));
  // drafting clips holding the sheet corners
  for (const [x, y] of byDepth(k.corners(SHEET, 0))) {
    const c = { x: x - 8, y: y - 8, w: 16, d: 16, r: 3 };
    out.push(S(k.slabOf(c, PAPER_Z, 2.2, P, 4, 0.5), { tone: "mid" }));
    out.push(D([at([x, y, 2.2])], { size: 0.6 }));
  }
  return out.join("");
}

function pencil() {
  // hexagonal pencil lying on the board margin, right side
  const F = G.frameAlong([BOARD.x + BOARD.w - 17, BOARD.y + 40, BOARD_TOP + 3.6], [0, 1, 0]);
  const hex = Array.from({ length: 6 }, (_, i) => [3.6 * Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6), 3.6 * Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6)]);
  const out = [];
  out.push(S(G.prismOf(F, hex, 0, 150, P), { tone: "mid" }));
  out.push(S(G.lathe([[150, 3.4, 1], [168, 0.9, 1], [171, 0]], F, P), { tone: "hi", crease: "lo" }));
  out.push(S(G.disc(-6, 0, 3.4, F, P), { tone: "lo" }));
  return out.join("");
}

function weight() {
  const [x, y] = H.pole;
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: x - 16, y: y - 16, w: 32, d: 32, r: 16 }, 0, 0.1, P)}" style="filter:blur(5px)"/>`];
  out.push(S(k.cylinder(x, y, 14, 0, 16, P, 56, 0.8), { tone: "mid", inner: L(k.sideArc(x, y, 14, 4, P, 40), { tone: "faint" }) }));
  out.push(L(k.knurl(x, y, 14, 8, 14, 64, P), { tone: "lo" }), L(k.sideArc(x, y, 14, 8, P, 40) + k.sideArc(x, y, 14, 14, P, 40), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, 8, 16, 5, P, 40, 0.5), { tone: "mid" }));
  out.push(L(k.ring(x, y, 5.6, 21, P, 32), { tone: "lo" }));
  out.push(S(G.sphereOf([x, y, H.poleTop], 3.6, P), { tone: "mid" }));
  return out.join("");
}

const pose0 = M.poseOf(model, 0);
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: `A polar planimeter on a drafting board. Its tracer lens follows the outline of room 2.05, Wohnen/Essen, on the sample floor plan at 1:50. After one lap the measuring wheel reads ${lap.toFixed(2)} square metres, the same area Metra computes from the room's outline.`,
  body: [board(), sheet(), pencil(), `<path class="iso-line" data-tone="hi" data-part="traced" d="" style="stroke-width:1.4"/>`, weight(), `<g data-part="moving">${frameSvg(k, G, P, model, pose0, 0, H)}</g>`],
});

const live = `
const P = ${JSON.stringify(P)};
const H = ${JSON.stringify(H)};
const OUTLINE = ${JSON.stringify(outline)};
const MODEL = { path: outlinePath(OUTLINE), pole: H.pole, r1: H.r1, r2: H.r2, wheelS: H.wheelS, wheelN: 0, side: ${model.side}, sign: -1 };
const TABLE = rollTable(MODEL);
const K = { sideArc, iso, depthOf, cylinder, ring, lineOnTop, onTop, radialTicks, knurl, slabOf, solidSvg, lineSvg, dotsSvg, haloOf };
const stage = document.querySelector("#anatomy .iso-stage");
const svgEl = stage.querySelector("svg");
const moving = svgEl.querySelector('[data-part="moving"]');
const traced = svgEl.querySelector('[data-part="traced"]');
const readout = document.querySelector("#anatomy [data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const LAP = 9, HOLD = 2.6;
let p = 0, target = 0, clock = 0, touring = true, visible = false, frame = 0, last = 0, idle = 0, drawn = -1;
const tracedPath = (q) => {
  const n = Math.max(2, Math.round(q * 400));
  const pts = []; for (let i = 0; i <= n; i++) pts.push([...MODEL.path.at((i / n) * q), 0]);
  return q > 0.001 ? pathOf(pts.map((pt) => iso(pt, P))) : "";
};
function draw() {
  if (p === drawn) return; drawn = p;
  const roll = rollAt(TABLE, p);
  const pose = poseOf(MODEL, Math.min(p, 0.99999));
  moving.innerHTML = frameSvg(K, G, P, MODEL, pose, roll, H);
  traced.setAttribute("d", tracedPath(p));
  const area = readingM2(MODEL, roll);
  const text = p >= 0.9999 ? "one lap · wheel reads " + area.toFixed(2) + " m²" : "tracing · " + Math.round(p * 100) + "% of the outline";
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(Math.round(p * 100)));
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now;
  if (touring) { clock = (clock + dt) % (LAP + HOLD); target = Math.min(1, clock / LAP); if (clock < dt) p = 0; }
  p = still.matches ? target : p + (target - p) * (1 - Math.exp(-dt / 0.12));
  if (Math.abs(target - p) < 1e-4) p = target;
  draw();
  frame = visible && (touring || p !== target) ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (q) => { touring = false; target = Math.min(1, Math.max(0, q)); clearTimeout(idle); idle = setTimeout(() => { if (!still.matches) { touring = true; clock = target * LAP; run(); } }, 4000); run(); };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "80px 0px" }).observe(stage);
if (still.matches) { touring = false; p = target = 1; }
stage.addEventListener("pointermove", (e) => { const b = svgEl.getBoundingClientRect(); steer(((e.clientX - b.left) / b.width - 0.15) / 0.7); });
stage.addEventListener("keydown", (e) => {
  const corners = MODEL.path.corners.concat([1]);
  let i = corners.findIndex((c) => c > target + 1e-6); if (i < 0) i = corners.length - 1;
  let to = null;
  if (e.key === "ArrowRight" || e.key === "ArrowUp") to = corners[i];
  if (e.key === "ArrowLeft" || e.key === "ArrowDown") to = [...corners].reverse().find((c) => c < target - 1e-6) ?? 0;
  if (e.key === "Home") to = 0; if (e.key === "End") to = 1;
  if (to === null) return; e.preventDefault(); steer(to);
});
draw();
`;

const lathe = readFileSync(join(HERE, "kit/lathe.mjs"), "utf8").replace(/^import .*$/m, "").replace(/^export /gm, "");
const bundle = [
  "// Generated by landing/figure/build.mjs. Anatomy kit: MIT (figure/kit/LICENSE-anatomy).",
  `document.querySelector("#anatomy .iso-stage").innerHTML = ${JSON.stringify(svg)};`,
  strip("kit/iso-kit.mjs").replace(/^const PAGE_CSS[\s\S]*?`;\s*$/m, ""),
  `const G = (() => {\n${lathe}\nreturn { frameAlong, prismOf, disc, ribsOf, sphereOf, lathe };\n})();`,
  strip("mech.mjs"),
  strip("moving.mjs"),
  live,
].join("\n");
const OUT = join(HERE, "..", "planimeter.js");
writeFileSync(OUT, `{\n${bundle}\n}\n`);
writeFileSync(join(HERE, "..", "planimeter.css"), k.ISO_CSS);
console.log("wrote planimeter.js", (bundle.length / 1024).toFixed(0), "KB");
