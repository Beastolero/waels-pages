# Screenshots to camera-motion videos

Replace static screenshots with short looping recordings of the **real** app. A fixed camera eases between the parts that matter, a drawn cursor shows the clicks, and the end crossfades into the start so the clip loops.

## Pipeline

1. **Record:** `node scripts/record.mjs <frames-dir> <app-url> [scene...]`
   - Starts headless Chrome over CDP and grabs frames in a `Page.captureScreenshot` loop at 2× DPR (about 17 fps). Screencast frames come out at only 1× and drop input, so they aren't used.
   - Capture pauses around each input event, so clicks always land.
   - Each scene writes `take.json`: frame timestamps, the cursor log (`from`, `click`, `down`), and **marks**. A mark is a named moment that holds the boxes of the elements the camera will frame.
   - **Scenes are per-project.** Rewrite the `scenes` in `record.mjs` for the new app: what to type, what to click, and where to call `mark(name, {element: selector})`. Pass `scroll=false` for any mark that must not scroll a panel.
2. **Shoot:** `python scripts/camera.py <frames-dir> [output...]`
   - `OUTPUTS` maps a video name to `take`, `size` (output px; **both sides even**), an optional `trim`, and `keys`.
   - A key looks like `dict(t=<sec or (mark, offset)>, dur=<ease sec>, rect="full" | (mark, element) | [list of those] | [x,y,w,h], pad=<px>)`.
   - The camera eases (cubic in-out) between rects, fitted to the output aspect. The cursor is drawn as an arrow with an amber click ripple.
   - Writes `assets/<name>.mp4` (libx264, crf 26, faststart, no audio) and `assets/<name>.webp`, which is the poster and equals the first frame.
   - **Outputs are per-project too.** Rewrite `OUTPUTS` for the new takes.

## Shot grammar that worked

- **Hero:** start on the full app, ease into the answer plus its evidence just before it appears, push in on the evidence, then pull back out. 8 to 10 s.
- **Tall side video:** crop to the chat column only and zoom to the one line that proves the claim.
- **Card videos** (about 1300×760): full app, then the one control, then the result, then full app.
- **3D or canvas:** a slow push-in over about 4 s, then ease back out.
- **Phone:** a separate take at phone size with a fixed camera. Used as the hero on phones.
- Keep each clip under about 1.5 MB. Let the action breathe: about 1.2 s eases, and hold 1.5 to 2 s on the proof.

## Gotchas

- Odd output widths break yuv420p, so make both sides even.
- If a video doesn't play when lazily inserted, call `v.load()` after setting `src` and use `preload="auto"`.
- The desktop browser pane doesn't advance CSS transitions reliably. Verify motion from headless Chrome frames instead.
- Requirements: Google Chrome, Node 20+, ffmpeg, Python with Pillow.
