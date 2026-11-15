# Pitch deck in the same look

## Restyle an existing HTML deck

`python scripts/restyle.py <in.html> <out.html>`

- **What it expects:** a deck made of `<section>` slides at 1920×1080. Classes like `eyebrow`, `big-title`, `card`, `statement` and `hl` get restyled.
- **What it changes:** the stylesheet and fonts, inline colours (recoloured to the tokens), and the cover and closing slides, which get painted with the hero swirl and the footer hills. Both paintings are embedded as base64, so the deck stays one file.
- **Edit before running.** `ROOT`, `HERO` and `HILLS` point at `landing/assets/*-1920.webp`. Point them at the new project's paintings. Also check the selectors against the deck's real markup.
- **Print-safe shading.** Put cover shading (vignettes, darkening for legibility) in `background` layers, not overlays or filters. Otherwise it's lost when printed to PDF.

## Build or rebuild the content

Follow `scripts/build_deck.example.py` (the Metra deck build). It's a content script that takes the original deck's sections and does three things:
- `reuse(id, label, title, todos)` keeps a slide's screenshot, replaces its title and steps, and adds a criterion eyebrow.
- New slides are written as small f-string sections (`how`, `checks`, `tested`, `cost`, `next`).
- `order_of_slides` sets the order. To remove a slide, take it out of that list.

Keep the original deck as `<name>.original.html` and always build from it, never from the restyled output.

## Story spine (13 slides worked)

1. Cover (claim plus tagline)
2. The moment: the manual work being replaced, said as a punchy two-line statement
3. How it works
4. to 6. Verify: show the proof in the product
7. Accuracy: numbers with sample sizes and named weak spots
8. Cost
9. to 11. Creativity and features
12. What's next
13. Close: live URL

When there are judging criteria, give each one at least one slide that carries its label.

## PDF

Print with headless Chrome over CDP: `Page.printToPDF` with `preferCSSPageSize:true` and `printBackground:true`. The deck's `@page { size: 1920px 1080px; margin: 0 }` makes one slide per page. Show every slide (`display:flex`) for printing.

Check the page count equals the slide count. Also look at the cover and close pages in an image to confirm the paintings and shading survived.
