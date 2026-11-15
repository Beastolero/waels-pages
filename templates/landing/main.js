/* Metra landing — procedural paint, live plan mockup, isometric figure. */
(() => {
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const C = {
    navy: '#0d1640', deep: '#10208a', cobalt: '#1e3bd0', cobalt2: '#2f52e6',
    mid: '#4a6cf0', soft: '#7d98f3', sky: '#a9bdf5', paper: '#f2ebdc',
    cream: '#fff7e6', paper2: '#e6dcc6', amber: '#ec9a32', amber2: '#f6c27a',
  };

  /* ---------- seeded random ---------- */
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

  function setup(canvas) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    canvas.width = w * DPR; canvas.height = h * DPR;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.lineCap = 'round';
    return { ctx, w, h };
  }

  /* Draw a list of stroke jobs, progressively unless reduced motion. */
  function paintJobs(ctx, jobs, duration = 900) {
    if (REDUCED || duration === 0) { jobs.forEach(j => j(ctx)); return; }
    let i = 0; const t0 = performance.now();
    const step = (t) => {
      const target = Math.min(jobs.length, Math.ceil(jobs.length * ((t - t0) / duration)));
      for (; i < target; i++) jobs[i](ctx);
      if (i < jobs.length) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function stroke(x, y, ang, len, width, color, bend = 0) {
    const dx = Math.cos(ang) * len / 2, dy = Math.sin(ang) * len / 2;
    const nx = -Math.sin(ang) * bend, ny = Math.cos(ang) * bend;
    return (ctx) => {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x - dx, y - dy);
      ctx.quadraticCurveTo(x + nx, y + ny, x + dx, y + dy);
      ctx.stroke();
    };
  }

  /* ---------- engraved ridges (hero foreground + footer dunes) ---------- */
  function ridgeFn(seed, w, base, amp) {
    const r = rng(seed);
    const a = [r() * 6, r() * 6, r() * 6];
    return (x) => base
      + Math.sin(x * 0.0032 + a[0]) * amp
      + Math.sin(x * 0.0087 + a[1]) * amp * 0.38
      + Math.sin(x * 0.021 + a[2]) * amp * 0.08;
  }

  function engraveRidge(ctx, w, h, f, opts) {
    const { fill, ink, gap = 5, seed = 1, light = 1 } = opts;
    const r = rng(seed);
    // fill body
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 4) ctx.lineTo(x, f(x));
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    // contour hatching; heavier where the slope faces away from the light
    ctx.strokeStyle = ink;
    for (let k = 0; ; k++) {
      const off = k * gap * (1 + k * 0.025);
      if (off > h) break;
      const fade = Math.max(0, 1 - off / (opts.fadeDepth || h * 0.75));
      if (fade <= 0) break;
      const wob = r() * 6;
      let prev = null;
      for (let x = -4; x <= w + 4; x += 6) {
        const y = f(x) + off + Math.sin(x * 0.05 + wob) * 0.8;
        const slope = (f(x + 3) - f(x - 3)) / 6;
        const shade = Math.min(1, Math.max(0, 0.18 + slope * 2.2 * light + Math.sin(x * 0.013 + k * 0.4) * 0.12));
        if (prev && shade > 0.08) {
          ctx.lineWidth = 0.35 + shade * 1.9;
          ctx.globalAlpha = (0.35 + shade * 0.6) * fade;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(x, y); ctx.stroke();
        }
        prev = [x, y];
      }
    }
    ctx.globalAlpha = 1;
  }

  function paintFooter() {
    const canvas = document.getElementById('foot-paint');
    const { ctx, w, h } = setup(canvas);
    ctx.fillStyle = C.deep; ctx.fillRect(0, 0, w, h);
    if (canvas.parentElement.classList.contains('art-ready')) { ctx.fillStyle = '#012976'; ctx.fillRect(0, 0, w, h); return; } // the painting's own sky
    const r = rng(21);
    // sky: woven horizontal strokes
    const n = Math.round(w * h / 60);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h;
      ctx.strokeStyle = pick(r, [C.deep, '#1a2fa8', C.cobalt, '#0c1a74']);
      ctx.lineWidth = 0.8 + r() * 1.4;
      ctx.globalAlpha = 0.35 + r() * 0.4;
      const len = 6 + r() * 16;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (r() - .5) * 1.5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (canvas.parentElement.classList.contains('art-ready')) return; // painted art supplies the dunes
    const base = document.querySelector('.foot-bar').getBoundingClientRect();
    const top = base.bottom - canvas.getBoundingClientRect().top + 70;
    const d1 = ridgeFn(31, w, top + 40, 46);
    const d2 = ridgeFn(37, w, top + 120, 40);
    const d3 = ridgeFn(41, w, top + 210, 30);
    engraveRidge(ctx, w, h, d1, { fill: '#c9d4f6', ink: C.cobalt, gap: 3.6, seed: 2, light: 1 });
    engraveRidge(ctx, w, h, d2, { fill: '#e9e3d3', ink: C.cobalt, gap: 4.2, seed: 4, light: -1 });
    engraveRidge(ctx, w, h, d3, { fill: C.paper, ink: C.deep, gap: 5, seed: 6, light: 1 });
  }

  /* ---------- band: sweeping dashes ---------- */
  function paintBand(id = 'band-paint', seed = 13) {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    const { ctx, w, h } = setup(canvas);
    ctx.clearRect(0, 0, w, h);
    const r = rng(seed);
    const streams = Math.round(w / 9);
    for (let s = 0; s < streams; s++) {
      let x = r() * w * 1.4 - w * 0.2, y = h + 20;
      const curl = 0.0016 + r() * 0.0012;
      const color = r() < 0.12 ? C.amber : pick(r, [C.paper2, C.sky, C.soft]);
      ctx.strokeStyle = color; const baseA = 0.2 + r() * 0.35;
      ctx.lineWidth = 2 + r() * 2.5;
      let on = r() < .5;
      for (let i = 0; i < 260 && y > -20; i++) {
        const ang = -Math.PI / 2 - 0.55 + (h - y) * curl;
        const nx = x + Math.cos(ang) * 6, ny = y + Math.sin(ang) * 6;
        if (r() < 0.22) on = !on;
        const fadeX = w > 900 ? Math.max(0, 1 - Math.max(0, x - w * 0.3) / (w * 0.3)) : 0.55;
        ctx.globalAlpha = baseA * fadeX;
        if (on && fadeX > 0) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke(); }
        x = nx; y = ny;
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- reveal on scroll ---------- */
  function reveal() {
    const targets = document.querySelectorAll('.head-split, .fig, .shot-card, .band-copy, .stats, .card, .why, .cta-inner');
    targets.forEach(t => t.classList.add('rv'));
    const io = new IntersectionObserver((entries) => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
    targets.forEach(t => io.observe(t));
  }

  /* ---------- painted art: reveal when it loads, repaint fallbacks around it ---------- */
  function loadArt() {
    document.querySelectorAll('.art').forEach(a => {
      const m = /url\(['"]?([^'")]+)/.exec(a.style.backgroundImage);
      if (!m) return;
      const img = new Image();
      img.onload = () => { a.classList.add('on'); const host = a.closest('.footer'); if (host) { host.classList.add('art-ready'); paintFooter(); } };
      img.onerror = () => a.remove();
      img.src = m[1];
    });
  }

  /* ---------- demo video: plays only while visible ---------- */
  function setupVideo() {
    const v = document.querySelector('.why-media video'), btn = document.querySelector('.play-toggle');
    if (!v) return;
    let userPaused = REDUCED;
    const sync = () => { btn.textContent = v.paused ? '▶' : '❚❚'; btn.setAttribute('aria-label', v.paused ? 'Play video' : 'Pause video'); };
    btn.addEventListener('click', () => { if (v.paused) { userPaused = false; v.play(); } else { userPaused = true; v.pause(); } });
    v.addEventListener('play', sync); v.addEventListener('pause', sync); sync();
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !userPaused) v.play().catch(() => {}); else if (!e.isIntersecting) v.pause(); }, { threshold: 0.4 }).observe(v);
  }

  /* ---------- footer reveal: once, when a fifth of it is on screen ---------- */
  function footerReveal() {
    const f = document.querySelector('.footer');
    if (!f) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { f.classList.add('foot-in'); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(f);
  }

  /* ---------- footer altimeter: rides the painted hills' crest under the pointer ---------- */
  // Crest line measured from assets/footer.webp (fraction of image height, 480 columns; trees and cabin removed).
  const CREST = [0.6497, 0.6495, 0.6494, 0.6493, 0.649, 0.6487, 0.6484, 0.648, 0.6476, 0.6471, 0.6467, 0.6462, 0.6456, 0.6451, 0.6446, 0.6441, 0.6436, 0.6431, 0.6426, 0.6421, 0.6415, 0.641, 0.6405, 0.64, 0.6396, 0.6391, 0.6387, 0.6383, 0.6362, 0.6343, 0.6323, 0.6304, 0.6285, 0.6266, 0.6247, 0.6241, 0.6235, 0.6229, 0.6223, 0.6217, 0.6212, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6208, 0.6207, 0.6206, 0.6204, 0.6202, 0.62, 0.6198, 0.6196, 0.6195, 0.6194, 0.6193, 0.6191, 0.6188, 0.6186, 0.6182, 0.6177, 0.6172, 0.6167, 0.6163, 0.6158, 0.6153, 0.6149, 0.6145, 0.6141, 0.6138, 0.6134, 0.613, 0.6127, 0.6123, 0.6119, 0.6116, 0.6112, 0.6108, 0.6104, 0.6101, 0.6098, 0.6095, 0.6093, 0.6091, 0.6089, 0.6089, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6088, 0.6089, 0.609, 0.6091, 0.6093, 0.6096, 0.6099, 0.6102, 0.6106, 0.6109, 0.6113, 0.6117, 0.6121, 0.6125, 0.613, 0.6134, 0.6139, 0.6144, 0.6148, 0.6153, 0.6157, 0.6162, 0.6167, 0.6172, 0.6177, 0.6182, 0.6188, 0.6193, 0.6198, 0.6204, 0.621, 0.6215, 0.6221, 0.6227, 0.6233, 0.6239, 0.6244, 0.625, 0.6256, 0.6262, 0.6268, 0.6274, 0.628, 0.6285, 0.6289, 0.6294, 0.6297, 0.63, 0.6302, 0.6303, 0.6305, 0.6308, 0.6309, 0.631, 0.6312, 0.6313, 0.632, 0.6328, 0.6337, 0.6348, 0.6362, 0.6377, 0.6392, 0.6402, 0.6412, 0.6421, 0.6429, 0.6434, 0.644, 0.6446, 0.6452, 0.6457, 0.6463, 0.6468, 0.6474, 0.648, 0.6486, 0.6492, 0.6498, 0.6503, 0.6509, 0.6514, 0.6519, 0.6523, 0.6528, 0.6532, 0.6537, 0.6542, 0.6546, 0.6551, 0.6556, 0.656, 0.6565, 0.657, 0.6575, 0.6579, 0.6584, 0.6589, 0.6593, 0.6598, 0.6602, 0.6606, 0.6609, 0.6612, 0.6614, 0.6617, 0.662, 0.6622, 0.6626, 0.663, 0.6636, 0.664, 0.6644, 0.6648, 0.6652, 0.6654, 0.6655, 0.6656, 0.6656, 0.6657, 0.6657, 0.6657, 0.6657, 0.6656, 0.6654, 0.6653, 0.665, 0.6647, 0.6644, 0.6641, 0.6638, 0.6636, 0.6633, 0.663, 0.6628, 0.6625, 0.6622, 0.6619, 0.6616, 0.6613, 0.6611, 0.6608, 0.6606, 0.6603, 0.66, 0.6599, 0.6596, 0.6593, 0.6591, 0.6589, 0.6588, 0.6587, 0.6585, 0.6584, 0.6583, 0.6582, 0.6581, 0.658, 0.6579, 0.6577, 0.6576, 0.6575, 0.6573, 0.6571, 0.6569, 0.6567, 0.6563, 0.6559, 0.6554, 0.6549, 0.6544, 0.6538, 0.6534, 0.6528, 0.6524, 0.6519, 0.6515, 0.651, 0.6505, 0.65, 0.6496, 0.6491, 0.6487, 0.6483, 0.648, 0.6476, 0.6473, 0.6468, 0.6465, 0.6461, 0.6457, 0.6453, 0.6449, 0.6445, 0.6442, 0.6439, 0.6437, 0.6433, 0.6431, 0.6427, 0.6425, 0.6421, 0.6418, 0.6415, 0.6412, 0.6409, 0.6406, 0.6403, 0.64, 0.6398, 0.6395, 0.6392, 0.639, 0.6388, 0.6386, 0.6383, 0.638, 0.6378, 0.6376, 0.6374, 0.6372, 0.6371, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.637, 0.6371, 0.6373, 0.6375, 0.6377, 0.638, 0.6382, 0.6386, 0.6388, 0.6391, 0.6393, 0.6395, 0.6396, 0.6397, 0.6399, 0.64, 0.6401, 0.6403, 0.6406, 0.6409, 0.6411, 0.6413, 0.6415, 0.6416, 0.6417, 0.642, 0.6424, 0.6427, 0.6431, 0.6437, 0.6442, 0.6453, 0.646, 0.6469, 0.6478, 0.6488, 0.6496, 0.6505, 0.6511, 0.6516, 0.6521, 0.6527, 0.6531, 0.6537, 0.6543, 0.6548, 0.6554, 0.656, 0.6567, 0.6574, 0.6579, 0.6586, 0.6593, 0.6599, 0.6605, 0.6611, 0.6617, 0.6624, 0.663, 0.6636, 0.6643, 0.6649, 0.6656, 0.6663, 0.667, 0.6678, 0.6684, 0.6692, 0.6698, 0.6706, 0.6712, 0.6718, 0.6725, 0.6731, 0.6738, 0.6745, 0.6751, 0.6757, 0.6763, 0.6768, 0.6773, 0.6778, 0.6782, 0.6786, 0.6789, 0.6792, 0.6794, 0.6796, 0.6798, 0.68, 0.6801, 0.6802, 0.6804, 0.6805, 0.6805, 0.6806, 0.6806, 0.6806, 0.6806, 0.6806];
  const IMG_W = 3840, IMG_H = 2160;
  function footerAltimeter() {
    const f = document.querySelector('.footer'), art = f && f.querySelector('.art'), alt = f && f.querySelector('.foot-alt');
    if (!f || !art || !alt) return;
    const label = alt.querySelector('span');
    let tx = 0, ex = 0, inside = false, raf = 0, shown = false, last = 0, text = '';
    // where the painting actually sits inside .art (cover, or a width % on phones; anchored centre bottom)
    const placement = () => {
      const a = art.getBoundingClientRect(), fr = f.getBoundingClientRect();
      const size = getComputedStyle(art).backgroundSize;
      let s;
      if (size.startsWith('cover')) s = Math.max(a.width / IMG_W, a.height / IMG_H);
      else s = (parseFloat(size) / 100) * a.width / IMG_W;
      const w = IMG_W * s, h = IMG_H * s;
      return { left: a.left - fr.left + (a.width - w) / 2, top: a.top - fr.top + a.height - h, w, h };
    };
    const crestAt = (x, pl) => {
      const u = (x - pl.left) / pl.w;
      if (u < 0 || u > 1) return null;
      const t = u * CREST.length - 0.5, i = Math.max(0, Math.min(CREST.length - 2, Math.floor(t))), k = Math.min(1, Math.max(0, t - i));
      const fr = CREST[i] + (CREST[i + 1] - CREST[i]) * k;
      return { y: pl.top + fr * pl.h, fr };
    };
    // a playful reading for the painted hills: 200–530 m, about right for Finnish fells' foothills
    const metres = (fr) => Math.round(120 + (0.70 - fr) * 4000);
    const draw = (now) => {
      raf = 0;
      const dt = last ? Math.min(64, now - last) : 16; last = now;
      ex = REDUCED ? tx : ex + (tx - ex) * (1 - Math.pow(0.82, dt / 16.7));
      const pl = placement(), c = crestAt(ex, pl);
      const show = inside && !!c && f.classList.contains('foot-in');
      if (c) {
        alt.style.transform = 'translate(' + ex.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px)';
        const t2 = metres(c.fr).toLocaleString('en-US') + ' m';
        if (t2 !== text) { text = t2; label.textContent = t2; }
      }
      if (show !== shown) { shown = show; f.classList.toggle('alt-on', show); }
      if (Math.abs(tx - ex) > 0.3 && inside) raf = requestAnimationFrame(draw);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
    f.addEventListener('pointermove', (e) => {
      const fr = f.getBoundingClientRect(), x = e.clientX - fr.left, y = e.clientY - fr.top;
      const c = crestAt(x, placement());
      const was = inside;
      inside = !!c && y >= c.y - 24 && !e.target.closest('a, button');
      tx = x; if (inside && !was) { ex = x; last = 0; }
      wake();
    });
    f.addEventListener('pointerleave', () => { inside = false; wake(); });
  }

  /* ---------- recorded videos: load near the viewport, play only while visible ---------- */
  function lazyVideos() {
    const small = matchMedia('(max-width: 760px)').matches;
    document.querySelectorAll('video.lazy-vid').forEach((v) => {
      if (small && v.dataset.srcSmall) { v.dataset.src = v.dataset.srcSmall; v.poster = v.dataset.posterSmall; v.width = 586; v.height = 1268; }
      if (REDUCED) return; // poster only
      const load = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        v.preload = 'auto'; v.src = v.dataset.src; v.load(); load.disconnect();
      }, { rootMargin: '400px 0px' });
      load.observe(v);
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && v.src) v.play().catch(() => {}); else v.pause();
      }, { threshold: 0.35 }).observe(v);
      v.addEventListener('loadeddata', () => { const r = v.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) v.play().catch(() => {}); });
    });
  }

  /* ---------- boot ---------- */
  lazyVideos();
  footerAltimeter();
  footerReveal();
  setupVideo();
  loadArt();
  reveal();
  const paintAll = () => { paintFooter(); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(paintAll);
  let lastW = innerWidth, rt;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return; // ignore mobile URL-bar height changes
    lastW = innerWidth; clearTimeout(rt); rt = setTimeout(paintAll, 200);
  });
})();
