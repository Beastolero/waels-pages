# Paintings: prompts for the user's image generator

The user generates these. Give them the prompts, adapted to the product's subject and the place it comes from, and ask for 8K landscape output. Never fake a painting with CSS gradients. If they can't generate one yet, use the canvas-engraved fallback (`paintFooter()` / `paintBand()` in `templates/landing/main.js`).

## Hero: oil swirl (16:9, 7680×4320)

```
Oil painting, 16:9 composition, 7680×4320. A calm spiral of thick palette-knife brushstrokes swirling around a single soft glowing light, placed horizontally centred and about 58% down from the top. The swirl spreads wide to the left and right edges, not just up and down, like a whirlpool seen from above stretched across a panoramic canvas. Strokes near the light are warm cream, ivory and pale gold, blending outward through cornflower and sky blue into deep cobalt and ultramarine at the edges and corners. Every stroke is distinct, with visible ridges of paint, and the rhythm feels Van Gogh–like but quiet. The top third is darker, slower and less detailed so white headline text can sit on it. No ground, no horizon, no objects, no figures, no text, no signature, no frame.
```

## Footer: engraved hills (wide, 7680×3520 or 16:9)

```
Engraved linocut illustration of gently rolling snow-covered hills at dusk, printed in two inks: cobalt blue and warm cream paper. Fine parallel contour lines follow the shape of each hill, denser in the shadows. Three overlapping ridges, the nearest one large and pale. A few small spruce trees on the far ridge, and one tiny amber light in a distant cabin window. The top 55% of the frame is plain deep cobalt sky with subtle horizontal paper texture, completely empty so white text can sit on it. No people, no text, no logos.
```

Replace "snow-covered hills… spruce… cabin" with the product's own landscape (coast, city roofline, fields). Keep the two-ink rule and the empty top 55%.

## Getting 4K/8K

- Set the size and aspect ratio in the tool's settings, not only in the prompt. Most generators ignore pixel sizes written in prompts.
- If the tool tops out at 2K, upscale with an AI upscaler (4× then 2×) and check that the brushstrokes stay crisp.
- Reject images with text, signatures, a horizon in the hero, or a busy sky behind where the headline goes.
- Once it's in, make the webps (see `design-system.md`), re-measure `CREST`, and check the headline contrast over the painting at 1440 and 390 px.
