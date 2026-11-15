# Design system

The source of truth is `templates/landing/styles.css`, which is the shipped Metra stylesheet. Read it before changing anything. This file says what each part is for. If the user's references conflict with any of it, the references win.

## Tokens

```css
--navy:#0d1640  --cobalt-deep:#10208a  --cobalt:#1e3bd0  --cobalt-2:#2f52e6  --sky:#a9bdf5
--paper:#f2ebdc --paper-2:#e6dcc6      --paper-3:#d9ccb1 --amber:#ec9a32 (one warm accent, used sparingly)
--ink:#0d1640   --ink-2:#3c456e        --ink-3:#6d7497   --line:rgba(13,22,64,.14)
--ok:#2c8a5a    --warn:#c8662a
--serif:"Instrument Serif"  --sans:"Inter Tight"  --mono:"JetBrains Mono"   (Google Fonts)
--wrap:1200px   --gutter:32px
```

- **Feel:** printed matter. Cream paper, two inks (navy and cobalt), and paintings that look physical: oil swirl and linocut.
- **Colour budget:** amber appears only on things that need a glance, such as the altimeter, a click ripple or one highlight per section. No gradients on UI chrome. Gradients belong to the paintings.
- **Corners:** buttons and cards use 2 to 3 px. Pills (`.tag`) are fully round. Nothing in between.
- **Headlines:** Instrument Serif, `clamp(40px, 5.2vw, 68px)/1`, `-0.02em` tracking, with one `<em>` italic phrase at most.
- **Body:** Inter Tight 16 to 19 px. Labels and numbers-as-labels use mono, 11 px, uppercase, `.08em`.

## Page anatomy (top to bottom)

1. **Hero** (`.hero`). An inset painted panel (12 px margin) with the nav, a centred serif headline, a one-sentence lede and two actions: a primary that opens the live product, and a secondary `btn-play` that opens the demo video in a new tab. The product video (`.hero-shot`) spills out of the painting's bottom edge (`--spill`).
2. **Strip** (`.formats`). One row of small cards, each with a mono verb and a bold noun ("Reads DXF", "Writes CSV"). Use `repeat(N, minmax(0,1fr))` with N equal to the card count, and `white-space:nowrap` on labels. Drop to 4 columns at ≤1080 px and scroll sideways on phones.
3. **How it works.** The Anatomy figure (`.fig`), with a `head-split`: the headline on the left and a ≤470 px aside on the right.
4. **Band** (`.band`). A cobalt-deep section with a canvas-painted texture. It holds the one claim the product stands on, with its video.
5. **Demo.** The walkthrough video, plus a "Watch the full demo" `btn-play`.
6. **Proof** (`.tech`). Large numbers, each with its sample size underneath. Name the weak spots in a footnote.
7. **Feature cards** (`.cards`). Cobalt-deep cards, each with a short looping video on top, a mono kicker and one sentence.
8. **CTA** (`.cta`). A centred serif line with one button.
9. **Footer.** The engraved-hills painting over cobalt-deep: brand mark plus tagline, 2 to 3 link columns (real links only), a bottom bar, and the **altimeter**.

Cut any section you can't fill with real material. Don't add sections to fill space.

## Components and motion

- **Buttons:** `.btn-ink`, `.btn-cobalt`, `.btn-paper`, `.btn-ghost`, `.btn-outline`. Height 44 px (38 px for small ones). They lift 1 px on hover.
- **Arrow shoot:** used on links that leave the site. The markup is `<span class="arw" aria-hidden="true"><i>↗</i></span>`. On hover the glyph flies up and right, then re-enters from the bottom left (`@keyframes arw-shoot`, .55 s). Keep `line-height:1` and translate in `em` so it stays symmetric.
- **Play-button fill:** `.btn-play`. A cobalt `::before` scales in from the right (.45 s, `cubic-bezier(.65,0,.25,1)`). The label turns paper-coloured and the ▶ disc turns cobalt-deep.
- **Reveal:** `.fr` elements in the footer fade and rise one by one, each with its own `--d` delay in ms. `footerReveal()` adds `.foot-in` once 20% of the footer is visible.
- **Videos:** `lazyVideos()` loads them near the viewport and plays them only while visible. Each video has a webp poster, `muted playsinline loop`.
- **Reduced motion:** every animation has a `prefers-reduced-motion` fallback. Keep them.

## Footer altimeter

A small marker rides the painted hill crest under the pointer and shows a playful elevation. It is hidden on touch devices (`hover:none`) and over links.

- `CREST` is the crest height as a fraction of the image height, sampled in N columns. Measure it from the new footer image with `scripts/measure_crest.py <footer.webp> --cols 480`. Then check the result by eye: plot the crest over the image and remove spikes from trees or houses.
- `IMG_W/IMG_H` must match the measured image's aspect ratio.
- `metres(fr)` maps the crest fraction to a believable elevation for the scene. Retune it for the new landscape.

## Paintings in CSS

Serve the 1920 px webp as 1x and the 8K webp as 2x:

```html
<div class="art" style="background-image:url('assets/hero-1920.webp');
  background-image:image-set(url('assets/hero-1920.webp') 1x, url('assets/hero.webp') 2x)"></div>
```

Make the webps with `cwebp -q 82` (8K) and `-resize 1920 0 -q 84` (1x). Each 8K file should stay under about 3 MB.

## Responsive

The breakpoints are 1080 px (tablet) and 760 px (phone), with a 16 px side gutter on phones and no horizontal page scroll. On phones the hero swaps to a portrait phone recording (`vid-phone`).
