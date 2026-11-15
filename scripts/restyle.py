"""Restyle the Metra pitch deck in the landing page's look, keeping every slide, word and screenshot.

    python3 marketing/pitch/restyle.py <in.html> <out.html>

Replaces the stylesheet and fonts, recolours inline accents, and paints the cover and the closing slide
with the landing page's two paintings (embedded, so the deck stays one self-contained file).
"""
import base64
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
src, dst = Path(sys.argv[1]), Path(sys.argv[2])
html = src.read_text()

b64 = lambda p: "data:image/webp;base64," + base64.b64encode((ROOT / p).read_bytes()).decode()
HERO = b64("landing/assets/hero-1920.webp")
HILLS = b64("landing/assets/footer-1920.webp")

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">')

CSS = r"""
* { margin: 0 } html, body { height: 100%; background: #e2d8c2; overflow: hidden }
body { font: 32px/1.2 sans-serif; counter-reset: page }
body > section { width: 1920px; height: 1080px; overflow: hidden; box-sizing: border-box; position: absolute; left: 50%; top: 50%;
  transform-origin: center; isolation: isolate; display: none }
body > section.on { display: flex }
aside, noscript { display: none !important }
p, li, h1, h2, h3 { overflow-wrap: break-word; text-wrap: pretty }
*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important }
#hud { display: none; position: fixed; right: 16px; bottom: 12px; font: 13px system-ui, sans-serif; color: #6d7497; opacity: .7; user-select: none }

/* Metra pitch in the landing page's look: cream paper, cobalt, Instrument Serif, engraved paintings. */
:root { --navy:#0d1640; --deep:#10208a; --cobalt:#1e3bd0; --sky:#a9bdf5; --paper:#f2ebdc; --paper2:#e6dcc6; --paper3:#d9ccb1;
  --card:#fbf7ee; --amber:#ec9a32; --ink:#0d1640; --ink2:#3c456e; --ink3:#6d7497; --cream:#fff7e6;
  --serif:'Instrument Serif', 'Times New Roman', serif; --sans:'Inter Tight', Arial, sans-serif; --mono:'JetBrains Mono', 'Courier New', monospace; }
body { font-family: var(--sans); color: var(--ink); font-weight: 400; }
section { background: var(--paper); padding: 128px 128px 160px; display: flex; flex-direction: column; gap: 48px; counter-increment: page; }
section.center { justify-content: center; align-items: center; padding: 128px; }
.backdrop, .coverplan { display: none; }

/* heading block */
.head { display: flex; flex-direction: column; gap: 26px; }
.eyebrow { display: inline-flex; align-self: flex-start; align-items: center; gap: 16px; padding: 10px 24px 10px 10px; border-radius: 999px; background: rgba(13,22,64,.07); }
.eyebrow .sq { width: 34px; height: 34px; border-radius: 50%; background: var(--navy); }
.eyebrow .txt { font-family: var(--mono); font-size: 22px; letter-spacing: 4px; text-transform: uppercase; color: var(--ink); font-weight: 500; }
.title, .big-title, .gtitle, .statement { font-family: var(--serif); font-weight: 400; letter-spacing: -0.02em; color: var(--ink); }
.title { font-size: 84px; line-height: 1.02; }
.big-title { font-size: 104px; line-height: 1; }
.hl { color: var(--cobalt); font-style: italic; }
.lede, .line { font-size: 32px; line-height: 1.45; color: var(--ink2); font-weight: 400; }

/* cards: cream, hairline, corner brackets */
.row { display: flex; gap: 32px; }
.card, .fc, .apt { position: relative; background: var(--card); border: 1px solid var(--paper3); border-radius: 4px; }
.card { padding: 44px; display: flex; flex-direction: column; gap: 16px; flex: 1; }
.card::before, .card::after, .fc::before, .fc::after { content: ""; position: absolute; width: 18px; height: 18px; border: 0 solid #b8a984; }
.card::before, .fc::before { top: -9px; left: -9px; border-top-width: 2px; border-left-width: 2px; }
.card::after, .fc::after { bottom: -9px; right: -9px; border-bottom-width: 2px; border-right-width: 2px; }
.card .k, .card .k-accent, .card .k-coral { font-family: var(--serif); font-size: 112px; font-weight: 400; line-height: 1; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.card .k { color: var(--ink); } .card .k-accent { color: var(--cobalt); } .card .k-coral { color: #c8662a; }
.card .t { font-size: 34px; font-weight: 500; color: var(--ink); line-height: 1.2; }
.card .d { font-size: 27px; line-height: 1.45; color: var(--ink2); }
.card .src, .ss { font-size: 22px; color: var(--ink3); font-family: var(--mono); letter-spacing: .02em; }
.num { font-family: var(--mono); font-size: 24px; letter-spacing: 4px; color: var(--cobalt); }

/* pills */
.pills { display: flex; gap: 12px; flex-wrap: wrap; }
.pill, .pill-ok, .pill-accent { font-family: var(--mono); font-size: 22px; letter-spacing: .04em; padding: 8px 18px; border-radius: 99px; }
.pill { background: rgba(13,22,64,.07); color: var(--ink2); }
.pill-ok { background: rgba(44,138,90,.12); color: #2c8a5a; }
.pill-accent { background: rgba(30,59,208,.1); color: var(--cobalt); }

/* bars */
.track { height: 10px; border-radius: 0; background: repeating-linear-gradient(90deg, rgba(13,22,64,.14) 0 1px, transparent 1px 10%); border-bottom: 1px solid var(--ink); overflow: hidden; }
.fill { height: 10px; background: var(--cobalt); } .fill-coral { height: 10px; background: #c8662a; }

/* screenshots: the landing page's frame */
.shot { border-radius: 14px; border: 1px solid rgba(13,22,64,.16); object-fit: contain; background: #11181b;
  box-shadow: 0 2px 0 rgba(255,255,255,.5) inset, 0 40px 80px -30px rgba(13,22,64,.55); }

/* footer band */
.foot { position: absolute; left: 128px; bottom: 60px; width: 1664px; display: flex; justify-content: space-between; align-items: center; padding-top: 22px; border-top: 1px solid var(--paper3); }
.foot .brand { font-family: var(--mono); font-size: 20px; letter-spacing: .1em; text-transform: uppercase; color: var(--ink3); }
.foot .pnum { font-family: var(--mono); font-size: 20px; color: var(--ink3); }
.foot .pnum::after { content: counter(page, decimal-leading-zero); }

/* lockup */
.lockup { display: flex; align-items: center; gap: 44px; }
.tile { width: 150px; height: 150px; border-radius: 6px; background: rgba(255,247,230,.14); border: 1px solid rgba(255,247,230,.4);
  backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; }
.word { font-family: var(--serif); font-size: 200px; font-weight: 400; letter-spacing: -0.03em; line-height: .85; color: var(--cream); }
.sub { font-family: var(--mono); font-size: 24px; letter-spacing: 8px; text-transform: uppercase; color: var(--cream); opacity: .85; }
.tagline { font-family: var(--serif); font-size: 60px; font-weight: 400; color: rgba(255,247,230,.88); text-align: center; line-height: 1.15; letter-spacing: -0.01em; }

/* step list */
.steps { display: flex; flex-direction: column; gap: 28px; }
.step { display: flex; gap: 24px; align-items: flex-start; }
.step .ic { width: 72px; height: 72px; border-radius: 6px; background: var(--card); border: 1px solid var(--paper3); display: flex; align-items: center; justify-content: center; flex: none; }
.step .body { display: flex; flex-direction: column; gap: 6px; }
.step .st { font-size: 32px; font-weight: 500; color: var(--ink); }
.step .sd { font-size: 26px; line-height: 1.4; color: var(--ink2); }
.score { font-size: 32px; color: var(--ink2); width: 1664px; }
.score td, .score th { padding: 24px 18px; }
.note { font-size: 24px; color: var(--ink3); line-height: 1.4; }

/* story pieces */
.statement { font-size: 120px; line-height: 1; }
.bubble-q { align-self: flex-start; background: rgba(13,22,64,.08); padding: 18px 28px; border-radius: 26px 26px 26px 8px; font-size: 32px; color: var(--ink); }
.answer { font-family: var(--serif); font-size: 140px; font-weight: 400; letter-spacing: -0.03em; line-height: 1; color: var(--cobalt); }
.mark, .mk { background: var(--amber); display: flex; align-items: center; justify-content: center; flex: none; }
.mark { position: absolute; width: 56px; height: 56px; border-radius: 28px; box-shadow: 0 0 0 7px rgba(236,154,50,.28), 0 8px 18px -6px rgba(13,22,64,.5); }
.mk { width: 50px; height: 50px; border-radius: 25px; }
.mark .mn, .mk .mn { font-family: var(--mono); font-size: 24px; font-weight: 500; color: var(--navy); }
.eq { display: flex; align-items: flex-end; gap: 24px; }
.eq .n, .eq .res { font-family: var(--serif); font-size: 84px; line-height: 1; }
.eq .n { color: var(--ink); } .eq .res { color: var(--cobalt); }
.eq .op { font-size: 56px; color: var(--ink3); line-height: 1; }
.eq .u { font-size: 24px; color: var(--ink3); margin-top: 10px; }
.chip { position: absolute; display: flex; align-items: baseline; gap: 10px; background: var(--card); border: 1px solid var(--paper3); border-radius: 6px; padding: 10px 18px; box-shadow: 0 12px 30px rgba(13,22,64,.25); }
.chip .cv { font-family: var(--serif); font-size: 44px; color: var(--cobalt); line-height: 1; } .chip .cl { font-size: 24px; color: var(--ink2); }
.fadeplan { position: absolute; left: 820px; top: 0; width: 1100px; height: 1080px; object-fit: cover; opacity: .2; mix-blend-mode: screen;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 40%), linear-gradient(#000 70%, transparent); -webkit-mask-composite: source-in; mask-image: linear-gradient(90deg, transparent, #000 40%), linear-gradient(#000 70%, transparent); mask-composite: intersect; }
#moment .veil { display: none; }
.veil { position: absolute; left: 820px; top: 0; width: 700px; height: 1080px; background: linear-gradient(90deg, var(--deep), rgba(16,32,138,0)); }
.pulse { }

/* where you are in the flow */
.rail { display: flex; align-items: center; gap: 16px; }
.rail .tick { display: flex; align-items: center; gap: 12px; }
.rail .now { width: 16px; height: 16px; border-radius: 8px; background: var(--cobalt); box-shadow: 0 0 0 6px rgba(30,59,208,.18); }
.rail .past { width: 11px; height: 11px; border-radius: 6px; background: var(--ink3); }
.rail .next { width: 11px; height: 11px; border-radius: 6px; border: 2px solid var(--paper3); box-sizing: border-box; }
.rail .tn { font-family: var(--mono); font-size: 24px; letter-spacing: .06em; text-transform: uppercase; color: var(--cobalt); font-weight: 500; }
.rail .tp { font-family: var(--mono); font-size: 22px; letter-spacing: .06em; text-transform: uppercase; color: var(--ink3); }
.rail .seg { width: 56px; height: 1px; background: var(--paper3); }

/* guided steps */
.guide { display: flex; flex-direction: column; gap: 24px; width: 460px; flex: none; }
.stepno { font-family: var(--mono); font-size: 22px; letter-spacing: 4px; text-transform: uppercase; color: var(--cobalt); }
.gtitle { font-size: 80px; line-height: .98; margin-bottom: 8px; }
.todo { display: flex; gap: 18px; align-items: flex-start; }
.todo .tx { font-size: 30px; line-height: 1.38; color: var(--ink2); padding-top: 5px; }
.todo .do, .lrow .do { color: var(--ink); font-weight: 500; }
.rise, .fade { }
.where { margin-top: 8px; display: flex; flex-direction: row; align-items: flex-end; gap: 18px; }
.wl { font-family: var(--mono); font-size: 18px; letter-spacing: .04em; color: var(--ink3); display: flex; align-items: center; gap: 10px; }

.appview { display: flex; gap: 12px; align-items: flex-start; flex: none; }
.loop { position: relative; display: flex; flex-direction: column; gap: 14px; margin-top: 6px; }
.loop-arrow { position: absolute; left: 0; top: 0; }
.loop-label { position: absolute; left: -46px; top: 189px; transform: translate(-50%, -50%) rotate(-90deg); transform-origin: center;
  font-family: var(--mono); font-size: 16px; letter-spacing: 3px; text-transform: uppercase; color: var(--cobalt); white-space: nowrap; margin-left: 46px; }
.lrow { display: flex; gap: 18px; align-items: center; height: 84px; padding-left: 60px; }
.lrow .tx { font-size: 28px; line-height: 1.3; color: var(--ink2); }
.mark.c { transform: translate(-50%, -50%); z-index: 2; }
.pdf-tab { position: absolute; left: 0; top: 0; display: flex; align-items: center; gap: 12px; background: var(--card); border: 1px solid var(--paper3); border-radius: 4px; padding: 6px 16px 6px 8px; }
.pdf-tab .badge { font: 600 18px var(--sans); color: #fff; background: #c8462f; border-radius: 3px; padding: 3px 8px; }
.pdf-tab .fn { font-family: var(--mono); font-size: 20px; color: var(--ink2); }

/* the pipeline */
.flow { display: flex; flex-direction: column; align-items: center; gap: 14px; flex: 1; justify-content: center; }
.frow { display: flex; gap: 24px; align-items: stretch; width: 1664px; justify-content: center; }
.fc { padding: 24px 30px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.fc .ft { font-size: 32px; font-weight: 500; color: var(--ink); }
.fc .fd { font-size: 24px; color: var(--ink2); line-height: 1.3; }
.fc.accent { background: var(--deep); border-color: var(--deep); }
.fc.accent .ft { color: var(--cream); } .fc.accent .fd { color: rgba(255,247,230,.8); }
.fc.accent::before, .fc.accent::after { border-color: var(--cobalt); }
.down { width: 1px; height: 34px; background: var(--ink); position: relative; }
.down::after { content: ""; position: absolute; left: -7px; bottom: -4px; border: 7.5px solid transparent; border-top: 10px solid var(--ink); border-bottom: 0; }
.right { align-self: center; font-size: 40px; color: var(--ink3); }
.legend { display: flex; gap: 22px; }
.legend span { display: flex; align-items: center; gap: 10px; font-size: 24px; color: var(--ink2); }
.legend i { width: 22px; height: 14px; border-radius: 3px; border: 3px solid; }

/* apartment tracker */
.trk { display: flex; flex-direction: column; gap: 24px; width: 1164px; flex: none; position: relative; }
.apt { padding: 28px 34px; display: flex; flex-direction: column; gap: 10px; }
.apt.bad { border-color: #c8662a; box-shadow: inset 4px 0 0 #c8662a; }
.apt .ah { display: flex; align-items: baseline; gap: 18px; }
.apt .an { font-family: var(--serif); font-size: 44px; color: var(--ink); }
.apt .as { font-family: var(--mono); font-size: 18px; letter-spacing: .04em; color: var(--ink3); }
.apt .st { margin-left: auto; font-family: var(--mono); font-size: 20px; padding: 6px 16px; border-radius: 99px; }
.apt .st.ok { background: rgba(44,138,90,.12); color: #2c8a5a; }
.apt .st.no { background: rgba(200,102,42,.14); color: #b4561f; }
.apt table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
.apt th { font-family: var(--mono); font-size: 18px; letter-spacing: .04em; font-weight: 400; color: var(--ink3); text-align: right; padding: 6px 0 10px; text-transform: uppercase; }
.apt th:first-child, .apt td:first-child { text-align: left; }
.apt td { font-family: var(--mono); font-size: 28px; color: var(--ink); text-align: right; padding: 12px 0; border-top: 1px solid var(--paper3); width: 19%; }
.apt td:first-child { width: 24%; color: var(--ink2); font-family: var(--sans); }
.apt td.e { color: #c4bba6; } .apt td.short { color: #b4561f; font-weight: 500; }
.apt .warn { display: flex; align-items: center; font-size: 26px; color: #b4561f; }
.mk.sm { display: inline-flex; width: 30px; height: 30px; margin-right: 10px; vertical-align: middle; }
.mk.sm .mn { font-size: 16px; }
.revlab { display: flex; gap: 0; }
.revlab p { width: 50%; font-size: 24px; color: var(--ink2); }
.revlab b { color: var(--ink); font-weight: 500; }
.revleg { display: flex; align-items: center; gap: 26px; font-size: 24px; color: var(--ink2); }
.revleg i { display: inline-block; width: 22px; height: 14px; border-radius: 3px; border: 3px solid; margin-right: 10px; vertical-align: -1px; }
.revleg .src { margin-left: auto; margin-right: 44px; font-family: var(--mono); font-size: 18px; color: var(--ink3); }

/* dark slides: the paintings and the cobalt band */
section.dark { color: var(--cream); }
section.dark .foot { border-top-color: rgba(255,247,230,.28); }
section.dark .foot .brand, section.dark .foot .pnum { color: rgba(255,247,230,.75); }
#cover { background: radial-gradient(60% 55% at 50% 45%, rgba(8,16,70,.6), rgba(8,16,70,0) 75%), linear-gradient(rgba(8,16,70,.3), rgba(8,16,70,0) 40%), #10208a url(__HERO__) center 62% / cover no-repeat; }
#cover .tagline, #cover .sub { text-shadow: 0 2px 18px rgba(8,16,70,.85); }
#close { background: #012976 url(__HILLS__) center 150px / 100% auto no-repeat; justify-content: flex-start; padding-top: 150px; }
#close .word { font-size: 160px; } #close .tile { width: 124px; height: 124px; }
#close .foot { bottom: auto; top: 60px; border-top: 0; border-bottom: 1px solid rgba(255,247,230,.28); padding: 0 0 22px; }
#moment { background: radial-gradient(circle at 1px 1px, rgba(255,247,230,.10) 1px, transparent 1.4px) 0 0 / 30px 30px, var(--deep); }
#moment > div:not(.veil):not(.foot) { position: relative; z-index: 1; }
#moment .eyebrow { background: rgba(255,247,230,.12); } #moment .eyebrow .sq { background: var(--cream); } #moment .eyebrow .txt { color: var(--cream); }
#moment .statement { color: var(--cream); } #moment .hl { color: var(--sky); } #moment .line { color: rgba(255,247,230,.82); }
#tested { background: radial-gradient(circle at 1px 1px, rgba(13,22,64,.14) 1px, transparent 1.3px) 0 0 / 26px 26px, #ece4d2; }
#tested .card { justify-content: center; }

@media print {
  @page { size: 1920px 1080px; margin: 0; }
  html, body { height: auto !important; overflow: visible !important; background: var(--paper) !important; }
  body > section { display: flex !important; position: relative !important; left: 0 !important; top: 0 !important; transform: none !important; break-after: page; page-break-after: always; }
  body > section:last-of-type { break-after: auto; page-break-after: auto; }
  #hud { display: none !important; }
  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
}
""".replace("__HERO__", HERO).replace("__HILLS__", HILLS)

# 1. fonts and stylesheet
html = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2\?family=Outfit[^>]*>', "", html)
html = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2\?family=JetBrains[^>]*>', FONTS, html, count=1)
html = re.sub(r"<style>.*?</style>", lambda m: "<style>" + CSS + "</style>", html, count=1, flags=re.S)

# 2. dark slides
html = html.replace('<section id="cover" class="center"', '<section id="cover" class="center dark"')
html = html.replace('<section id="close" class="center"', '<section id="close" class="center dark"')
html = html.replace('<section id="moment"', '<section id="moment" class="dark"')

# 3. inline accents: cyan → cobalt, yellow → amber, dark borders → paper
swaps = [
    ('fill="#7fd6ea"', 'fill="#fff7e6"'),
    ("color:#7fd6ea", "color:#1e3bd0"),
    ("#27a9c9", "#1e3bd0"),
    ("rgb(39 169 201 / .15)", "rgb(30 59 208 / .16)"),
    ("rgb(39 169 201 / .08)", "rgb(30 59 208 / .08)"),
    ("rgb(39 169 201 / .3)", "rgb(30 59 208 / .25)"),
    ("#f2d16b", "#ec9a32"),
    ("rgb(242 209 107 / .08)", "rgb(236 154 50 / .1)"),
    ("border-color:#23515c", "border-color:#1e3bd0"),
    ("border:1px solid #2a3538", "border:1px solid rgba(13,22,64,.16)"),
]
for a, b in swaps:
    html = html.replace(a, b)
# text that was light-on-dark in paper slides becomes ink; the cover and close keep cream
def ink_outside_dark(m):
    return m.group(0)
parts = re.split(r'(<section id="(?:cover|close|moment)".*?</section>)', html, flags=re.S)
for i, p in enumerate(parts):
    if p.startswith('<section id="cover"') or p.startswith('<section id="close"') or p.startswith('<section id="moment"'):
        parts[i] = p.replace("color:#e7eeee", "color:#fff7e6")
    else:
        parts[i] = p.replace("color:#e7eeee", "color:#0d1640")
html = "".join(parts)
# closing slide headline sits on the painting's sky
html = html.replace('font-size:72px;font-weight:500;letter-spacing:-2px;color:#fff7e6">Ordered, <span class="hl">with proof.</span>',
                    'font-family:var(--serif);font-size:104px;font-weight:400;letter-spacing:-0.02em;line-height:1;color:#fff7e6;margin-top:40px!important">Ordered, <span class="hl" style="color:#a9bdf5">with proof.</span>')
html = html.replace('<span style="color:#fff7e6">See the answer on the plan.</span>', '<em style="color:#fff7e6">See the answer on the plan.</em>')
html = html.replace('<title>Metra pitch</title>', '<title>Metra pitch</title><meta name="description" content="Metra pitch deck">')
dst.write_text(html)
print(f"wrote {dst} ({dst.stat().st_size / 1e6:.1f} MB)")
