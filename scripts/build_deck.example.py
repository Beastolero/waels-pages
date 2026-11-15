"""Rebuild the Metra pitch around the Junction judging criteria, reusing the original deck's screenshots.

    python3 marketing/pitch/build_deck.py <original.html> <source-out.html>
    python3 marketing/pitch/restyle.py <source-out.html> <final.html>

Criteria (25% each): accuracy, reasoning a human can verify, creativity, low inference cost.
Numbers come from the README (benchmark) and from the live demo's own cost reports (measured 15 Nov 2026).
"""
import re
import sys
from pathlib import Path

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
html = src.read_text()
head = html[: html.index("<section")]
tail = html[html.rindex("</section>") + len("</section>"):]
sections = {m.group(1): m.group(0) for m in re.finditer(r'<section id="([a-z]+)".*?</section>', html, re.S)}

FOOT = '<div class="foot"><p class="brand">Metra · Junction 2026</p><p class="pnum"></p></div>'


def eyebrow(text, i=0):
    return f'<div class="eyebrow rise" style="--i:{i}"><div class="sq"></div><p class="txt">{text}</p></div>'


def reuse(sid, label, title=None, todos=None):
    """An original guided slide without its 7-step rail, with a criterion label, new title and steps."""
    s = sections[sid]
    s = re.sub(r'<div class="rail">.*?(?=<div class="row")', "", s, count=1, flags=re.S)
    guide = re.search(r'<div class="guide">', s)
    s = s[: guide.end()] + eyebrow(label) + s[guide.end():]
    if title:
        s = re.sub(r'<h2 class="gtitle[^"]*"[^>]*>.*?</h2>', f'<h2 class="gtitle rise" style="--i:0">{title}</h2>', s, count=1, flags=re.S)
    if todos is not None:
        s = re.sub(r'<div class="todo rise"[^>]*><div class="mk"><p class="mn">\d</p></div><p class="tx">.*?</p></div>', "", s, flags=re.S)
        items = "".join(f'<div class="todo rise" style="--i:{k+1}"><div class="mk"><p class="mn">{k+1}</p></div><p class="tx">{t}</p></div>' for k, t in enumerate(todos))
        s = re.sub(r'(<h2 class="gtitle[^>]*>.*?</h2>)', r"\1" + items.replace("\\", "\\\\"), s, count=1, flags=re.S)
    return s


cover = sections["cover"]
cover = cover.replace('<p class="sub">Blueprint assistant</p>', '<p class="sub">Quantities you can check</p>')
cover = re.sub(r'<p class="tagline rise"[^>]*>.*?</p>',
               '<p class="tagline rise" style="--i:2;margin-top:56px">Ask your drawing. Get a number you can order from,<br><span style="color:#e7eeee">and see exactly where it came from.</span></p>', cover, flags=re.S)

moment = sections["moment"]
moment = re.sub(r'<h2 class="statement rise"[^>]*>.*?</h2>',
                '<h2 class="statement rise" style="--i:1">Stop counting by hand.<br><span class="hl">Just ask what to order.</span></h2>', moment, flags=re.S)
moment = re.sub(r'<p class="line rise" style="--i:2">.*?</p>',
                '<p class="line rise" style="--i:2">Ask Metra anything, from “How many doors?” to “Wall tiles for every bathroom, 2.4&nbsp;m high”. It counts and measures the drawing and answers in seconds.</p>', moment, count=1, flags=re.S)

how = f'''<section id="how"><style>#how .big-title{{font-size:84px}} #how .flow{{gap:10px}} #how .fc{{padding:18px 24px}} #how .fc .ft{{font-size:28px}} #how .fc .fd{{font-size:22px}} #how .down{{height:24px}}</style>
<div class="head">{eyebrow("How it works")}
<h2 class="big-title">Code measures. <span class="hl">The model only reads the question.</span></h2>
</div>
<div class="flow">
<div class="frow rise" style="--i:1">
<div class="fc"><p class="ft">CAD and BIM</p><p class="fd">read by code: rooms, doors, windows, fixtures</p></div>
<div class="fc"><p class="ft">CAD prints</p><p class="fd">OCR, title block and scale, legends and schedules</p></div>
<div class="fc"><p class="ft">Old scans</p><p class="fd">symbol detector and room labels</p></div>
<div class="fc"><p class="ft">Vision pass</p><p class="fd">one point per object, once per drawing, cached</p></div>
</div>
<div class="down rise" style="--i:2"></div>
<div class="frow rise" style="--i:2"><div class="fc accent" style="flex:none;width:1100px;align-items:center;text-align:center"><p class="ft">One model of the building, and a facts sheet</p><p class="fd">Every element linked to its place on the drawing. Counts, areas and checks computed once.</p></div></div>
<div class="down rise" style="--i:3"></div>
<div class="frow rise" style="--i:3">
<div class="fc"><p class="ft">Your question</p><p class="fd">in plain words, also in Finnish</p></div><p class="right">→</p>
<div class="fc"><p class="ft">Facts sheet: 0 model calls</p><p class="fd">or Claude turns it into a query</p></div><p class="right">→</p>
<div class="fc"><p class="ft">The engine computes it</p><p class="fd">same answer every time</p></div><p class="right">→</p>
<div class="fc accent"><p class="ft">Number + proof</p><p class="fd">shown on the plan</p></div>
</div>
</div>
{FOOT}
</section>'''

ask = reuse("ask", "Verify", "Ask. Every counted item lights up.",
            ['Type your question <span class="do">in the chat.</span>', 'Get <span class="do">the number.</span>',
             'The plan shows <span class="do">each item that was counted.</span>'])
check = reuse("check", "Verify", "Every number shows its working.",
              ['The <span class="do">rule</span> it used.', '<span class="do">Each room</span> and its area.', 'The <span class="do">total.</span>'])

checks = f'''<section id="checks">
<div class="head">{eyebrow("Verify")}
<h2 class="big-title">It tells you <span class="hl">when to doubt it.</span></h2>
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;flex:1">
<div class="card rise" style="--i:1"><p class="t" style="font-size:40px">Two sources, agree or not</p><p class="d">Green when two independent readers match, red when they don't: the printed “48 dorms” against the 48 traced.</p></div>
<div class="card rise" style="--i:2"><p class="t" style="font-size:40px">Printed vs measured</p><p class="d">Where the drawing prints an area, Metra measures the room too and shows the difference as a percentage.</p></div>
<div class="card rise" style="--i:3"><p class="t" style="font-size:40px">Checks across the building</p><p class="d">“Toilet rooms have a toilet: 6 of 9.” Doubtful items are dashed amber on the plan.</p></div>
<div class="card rise" style="--i:4"><p class="t" style="font-size:40px">“Can't tell”, never 0</p><p class="d">What was not read is shown as not read. Questions it can't map get a clarification, never a made-up number.</p></div>
</div>
{FOOT}
</section>'''

tested = f'''<section id="tested">
<div class="head">{eyebrow("Accuracy")}
<h2 class="big-title">Tested on <span class="hl">126,208 questions.</span></h2>
</div>
<div class="row" style="flex:1;align-items:stretch">
<div class="card rise" style="--i:1;align-items:center;gap:18px"><p class="k-accent" style="font-size:128px">99.3%</p><p class="t">CAD plans</p><p class="ss">40-drawing sample of 37,584 questions</p></div>
<div class="card rise" style="--i:2;align-items:center;gap:18px"><p class="k-accent" style="font-size:128px">99.5%</p><p class="t">BIM models</p><p class="ss">3,062 questions</p></div>
<div class="card rise" style="--i:3;align-items:center;gap:18px"><p class="k-accent" style="font-size:128px">79.2%</p><p class="t">Old scans</p><p class="ss">6,796 questions on 387 held-out test plans</p></div>
<div class="card rise" style="--i:4;align-items:center;gap:18px"><p class="k" style="font-size:128px">✓</p><p class="t">Challenge sheets</p><p class="ss">no answer key: checked by hand against overlays</p></div>
</div>
<p class="line fade" style="--i:5;text-align:center">Counts must be exact, areas within 2%. <span style="color:#e7eeee">Weak spots are listed, not hidden:</span> doors and windows on scans, sinks and baths, stairs.</p>
{FOOT}
</section>'''

cost = f'''<section id="cost">
<div class="head">{eyebrow("Low inference cost")}
<h2 class="big-title">Most answers cost <span class="hl">nothing.</span></h2>
</div>
<div class="row" style="flex:1;align-items:stretch">
<div class="card rise" style="--i:1;gap:18px"><p class="k-accent">$0</p><p class="t">Reading a CAD or BIM drawing</p><p class="d">Read by code only: 0 model calls.</p></div>
<div class="card rise" style="--i:2;gap:18px"><p class="k-accent">$0</p><p class="t">Plain questions</p><p class="d">Answered from the facts sheet in under a second.</p></div>
<div class="card rise" style="--i:3;gap:18px"><p class="k-accent">≈2¢</p><p class="t">Questions to interpret</p><p class="d">1 Claude call reads the question. Code still does the maths.</p></div>
<div class="card rise" style="--i:4;gap:18px"><p class="k-accent">1×</p><p class="t">Vision pass on scans</p><p class="d">Once per drawing, cached. Reopening costs nothing.</p></div>
</div>
<p class="note fade" style="--i:5;text-align:center">Every answer shows its own cost. Measured on the live demo, 15 Nov 2026: 6 of 8 questions used 0 calls; the other 2 cost $0.016 and $0.027.</p>
{FOOT}
</section>'''

loop = reuse("loop", "Creativity")
scans = sections["scans"].replace(eyebrow("Old scans").replace(' style="--i:0"', ' style="--i:0"'), eyebrow("Creativity"))
scans = scans.replace('<div class="eyebrow rise" style="--i:0"><div class="sq"></div><p class="txt">Old scans</p></div>', eyebrow("Creativity"))
order = reuse("send", "Creativity", "From the answer to a supplier order, with its proof.",
              ['The supplier sees <span class="do">what to order.</span>', 'Your team sees <span class="do">how each amount was measured.</span>'])
order = order.replace('<p class="tx">Your team sees <span class="do">how each amount was measured.</span></p></div>',
                      '<p class="tx">Your team sees <span class="do">how each amount was measured.</span></p></div>'
                      '<p class="line rise" style="--i:3;font-size:26px">Each line also carries its <b>carbon footprint</b>, from Finland’s CO2data.</p>')
revisions = reuse("nextweek", "Creativity")

nxt = f'''<section id="next">
<div class="head">{eyebrow("What’s next")}
<h2 class="big-title">From one floor <span class="hl">to the whole site.</span></h2>
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;flex:1">
<div class="card rise" style="--i:1"><p class="t" style="font-size:40px">Every trade</p><p class="d">Sockets, switches, lights and diffusers, checked on electrical and ventilation plans.</p></div>
<div class="card rise" style="--i:2"><p class="t" style="font-size:40px">Live from the site</p><p class="d">Deliveries and installs ticked off on the phone, apartment by apartment.</p></div>
<div class="card rise" style="--i:3"><p class="t" style="font-size:40px">Real supplier prices</p><p class="d">Finnish suppliers’ price lists, connected to every order.</p></div>
<div class="card rise" style="--i:4"><p class="t" style="font-size:40px">Ready for customers</p><p class="d">Detector retrained on licensed drawings, and models run on Verda in Finland, so drawings stay in the EU.</p></div>
</div>
{FOOT}
</section>'''

close = sections["close"].replace("Try it: [demo link]", "Try it: stoa-takeoff.vercel.app")

order_of_slides = [cover, moment, how, ask, check, checks, tested, cost, loop, scans, order, nxt, close]
dst.write_text(head + "\n".join(order_of_slides) + tail)
print(f"wrote {dst}: {len(order_of_slides)} slides")
