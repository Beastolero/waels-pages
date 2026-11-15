# Verify and ship

## Before saying it's done

- [ ] Grep the site for template leftovers: `Metra|stoa|takeoff|vercel.app|metra-sandy`. Nothing should remain unless it's the user's.
- [ ] Every `href` resolves. External links have `target="_blank" rel="noopener"`. There are no `#` placeholders.
- [ ] Headless Chrome screenshots at 1920, 1440, 1080, 768 and 390 px, full page. Look at each one.
- [ ] Check in JS: `document.documentElement.scrollWidth <= innerWidth` at every width (no horizontal scroll).
- [ ] Single-row strips stay in one row, and no label overflows its card (`el.scrollWidth <= el.clientWidth`).
- [ ] Videos have posters, play when scrolled into view and pause when out. The phone hero swaps in at ≤760 px.
- [ ] Hover motion: capture frames during the hover (arrow shoot, play fill) in headless Chrome.
- [ ] The footer altimeter follows the crest: hover at 3 x positions and compare the marker y to the painted ridge.
- [ ] Contrast: white headline over the hero painting, and cream over cobalt-deep.
- [ ] `prefers-reduced-motion` turns animations off.
- [ ] Cache-bust the assets after edits (`styles.css?v=N`, `main.js?v=N`).

## Deploy (only when the user asks)

Stage the site in a scratch folder with only the files it serves (html, css, js, assets, figure bundle). Then:

```bash
npx --yes vercel@latest deploy --prod --yes
```

- Ask the user to run `vercel login` themselves if the CLI isn't logged in. Never handle their credentials.
- After deploying, fetch the live URL and check that it serves the new cache-bust versions.
- Report the URL and what changed.
