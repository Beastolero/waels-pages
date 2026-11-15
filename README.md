# Wael's pages

A Claude Code skill (`painted-cobalt-launch`) for building a product landing page and a matching pitch deck in the painted cobalt style: cream paper, cobalt and navy ink, Instrument Serif headlines, an 8K oil-painted hero, an engraved-hills footer with an altimeter, Anatomy line figures, app recordings with camera motion, and copy where every line earns its place.

Worked example: **Metra**, https://metra-sandy.vercel.app

## Install

```bash
git clone https://github.com/Beastolero/waels-pages.git ~/.claude/skills/painted-cobalt-launch
```

Then ask Claude Code for "a landing page in the painted cobalt style", or run `/painted-cobalt-launch`. It always starts by asking you for references.

## What's inside

- `SKILL.md`: the workflow (references first, then build, verify, deploy, deck)
- `references/`: design system, copy rules, painting prompts, video pipeline, deck, ship checklist
- `templates/landing/`: the shipped Metra page
- `scripts/`: scaffold, crest measurement, layout check, recorder, camera motion, deck restyle, PDF export
- `vendor/anatomy/`: the [Anatomy](https://github.com/wheresryan22/anatomy) iso kit (MIT, see `LICENSE-anatomy`)

Needs Google Chrome, Node 20+, Python 3 with Pillow, and ffmpeg (for the videos).
