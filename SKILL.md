---
name: painted-cobalt-launch
description: Build a product landing page and matching pitch deck in the "painted cobalt" style (cream paper, cobalt and navy ink, Instrument Serif headlines, an 8K oil-painted hero, an engraved-hills footer with altimeter, Anatomy-kit line figures, app screenshots turned into camera-motion videos, copy where every line earns its place). Use when the user asks for a landing page, launch site, product page, pitch deck or demo videos "in this style", "like Metra", or "painted cobalt". Always starts by asking the user for references.
---

# Painted cobalt launch

A reproducible recipe for a launch page plus pitch deck. The worked example is **Metra** (https://metra-sandy.vercel.app). Its files are in `templates/landing/`. They show what finished looks like. They are not a form to fill in.

## Step 0: ask for references. Every time, before anything else.

Do not write a file, pick a colour or draft copy until this is answered. Ask even when the user already sent something. In that case, ask whether there is more and confirm what each item is for. Use `AskUserQuestion` when it's available, otherwise ask in chat, and wait for the answer.

Ask for all of these in one go:

1. **Visual references.** Sites, screenshots or images the page should feel like, and for each one, what to take from it (palette, hero, footer, type, cards, motion).
2. **Brand.** Product name, logo (SVG preferred), and any fixed colours or fonts. If there are none, the defaults are in `references/design-system.md`.
3. **Real material.** The codebase, README, live demo URL, demo video URL, real numbers and screenshots. The page uses only true, sourced claims. Never invent metrics, logos, testimonials or customers.
4. **Paintings.** Will the user generate the hero and footer paintings, or reuse existing ones? If they'll generate them, give them the prompts in `references/paintings.md`, adapted to their subject.
5. **Scope.** Landing page, deck, demo videos, deploy target (Vercel?). For a deck: the audience and judging criteria, if any.

After they answer, restate in 3 to 5 lines what you'll take from each reference, then start. If a reference conflicts with the defaults here, the reference wins.

See [visual references](references/visual-references.md) for examples of cobalt-and-cream layouts and character-based landscape heroes.

## Then build in this order

1. **Read the real material.** Pull claims, numbers and feature names from the codebase or README. Write down where each number comes from; a number without a source is cut.
2. **Scaffold** with `scripts/new_site.sh <target-dir>`. It copies the Metra template and the Anatomy kit. Replace **all** Metra copy, links, logo and assets. Grep for `Metra`, `stoa`, `takeoff` and `vercel.app` until nothing is left.
3. **Design** to `references/design-system.md`: tokens, page anatomy, components, hover motion.
4. **Copy** to `references/copy-rules.md`. Then do one dedicated cutting pass.
5. **Paintings.** The hero is a full-bleed oil swirl; the footer is engraved two-ink hills. Serve a 1920 px webp at 1x and the 8K webp at 2x through `image-set`. Fit the footer altimeter's `CREST` to the new image (see the design system).
6. **Figure.** Draw one Anatomy-kit line figure of the product's core mechanism (`vendor/anatomy/`, MIT). Check it: no floating line ends.
7. **Videos.** Record the real app and add camera motion with `references/motion-video.md`. Use these in place of static screenshots.
8. **Verify** with `references/ship-checklist.md`: headless captures at several widths, phone width, dark-on-light contrast, no dead links, no horizontal scroll.
9. **Deploy** only once the user says to (Vercel CLI, steps in the checklist).
10. **Deck** (if asked): `references/deck.md` restyles an existing deck, or builds one, in the same look, and exports a PDF.

## Files

| Path | What it is |
|---|---|
| `references/design-system.md` | Tokens, page anatomy, components, hover motion, altimeter |
| `references/copy-rules.md` | Sourcing, voice, banned words, the cutting pass |
| `references/paintings.md` | Hero and footer prompts for the user's image generator, 8K tips |
| `references/motion-video.md` | Record, then camera-motion pipeline, and the shot grammar |
| `references/deck.md` | Deck restyle and build, story spine, PDF |
| `references/ship-checklist.md` | Verification list and Vercel deploy |
| `templates/landing/` | The shipped Metra page (index.html, styles.css, main.js) |
| `vendor/anatomy/` | Anatomy iso kit (MIT) and the Metra planimeter build as an example |
| `scripts/new_site.sh <dir>` | Scaffold a site from the template |
| `scripts/measure_crest.py <footer.webp> --preview out.png` | Prints `CREST` and `IMG_W/IMG_H` for the altimeter (needs Pillow) |
| `scripts/check_layout.mjs <page> <out-dir> [widths]` | Full-page screenshots, and checks for horizontal scroll, overflow, dead links and template leftovers. Exits 2 on any issue |
| `scripts/record.mjs`, `scripts/camera.py` | App recording and camera motion. The scenes and `OUTPUTS` are per-project |
| `scripts/restyle.py`, `scripts/build_deck.example.py` | Deck restyle and content build (Metra examples) |
| `scripts/to_pdf.mjs <deck.html> <out.pdf>` | Deck to PDF, one slide per page |

All browser scripts need Google Chrome and Node 20+. On another OS, set `CHROME=/path/to/chrome`.

## Non-negotiables

- References first, every run (Step 0).
- Only real material: real screenshots, real numbers, real links. Every button goes somewhere.
- Every line earns its place: no filler, no buzzwords, no "seamless" or "revolutionary".
- Show the work, verified: headless screenshots at 1440, 1080 and 390 px before claiming it's done.
- Don't commit, push or deploy unless the user asks.
