// A flower drawn as a halftone dot grid. It opens when it scrolls into view,
// breathes slowly, brightens under the cursor, and takes the theme's color.
const section = document.querySelector('.bloom');
const canvas = section?.querySelector('canvas');
if (canvas) {
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);
  let W = 0, H = 0, cell = 5, dpr = 1;
  let visible = false, started = 0, last = 0, raf = 0;
  const mouse = { x: -1e4, y: -1e4, k: 0, tk: 0 };

  // Petals: angle from vertical, length, half-width, layer.
  const back = Array.from({ length: 7 }, (_, i) => ({ a: -1.32 + i * .44, len: 1, w: .3, front: 0, k: i }));
  const front = Array.from({ length: 5 }, (_, i) => ({ a: -.92 + i * .46, len: .7, w: .27, front: 1, k: i + 7 }));
  const petals = [...back, ...front];

  // Theme color, read from the page so the theme picker recolors the flower too.
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  let light = '#d9ccff', deep = '#8b5cf6', lastAcc = '';
  function readColor() {
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#8b5cf6';
    if (acc === lastAcc) return;
    lastAcc = acc;
    probe.fillStyle = '#000'; probe.fillStyle = acc; probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    const mix = (t) => `rgb(${Math.round(r + (255 - r) * t)},${Math.round(g + (255 - g) * t)},${Math.round(b + (255 - b) * t)})`;
    light = mix(.8); deep = mix(.45);
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    cell = W < 640 ? 3.5 : 5;
  }

  const smooth = (e0, e1, x) => { const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1); return t * t * (3 - 2 * t); };

  // Petal width along its length, as a lookup table (u from 0 to 1).
  const PROFILE = new Float32Array(257).map((_, i) => Math.pow(Math.sin(Math.PI * Math.pow(i / 256, .75)), .9));
  // Per-frame petal geometry, so the per-dot work stays small.
  const P = petals.map(() => ({ s: 0, c: 0, len: 0, w: 0, front: 0, k: 0 }));
  let maxLen = 1, T = 0;
  function layout(t, open) {
    maxLen = 0; T = t;
    petals.forEach((p, i) => {
      const sway = Math.sin(t * .6 + p.k * 1.7) * .035;
      const ang = (p.a * (.35 + .65 * open)) * (1 + .05 * Math.sin(t * .35)) + sway;
      const q = P[i];
      q.s = Math.sin(ang); q.c = Math.cos(ang);
      q.len = p.len * (.55 + .45 * open) * (1 + .03 * Math.sin(t * .5 + p.k));
      q.w = p.w * (p.front ? 1 : 1.08); q.front = p.front; q.k = p.k;
      maxLen = Math.max(maxLen, q.len);
    });
  }

  // How much ink a point gets (0 to 1), in flower units: x across, y up from the base.
  function tone(x, y) {
    if (y < -.02 || x * x + y * y > maxLen * maxLen) return 0;
    let best = 0, edge = 1;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      const a = x * p.s + y * p.c;          // along the petal
      if (a <= 0 || a >= p.len) continue;
      const b = x * p.c - y * p.s;          // across it
      const u = a / p.len;
      const half = p.w * PROFILE[(u * 256) | 0];
      const ab = Math.abs(b);
      if (ab >= half * 1.05) continue;
      const cross = Math.abs(b + Math.sin(u * 3 + p.k) * .025) / half;
      if (cross >= 1) continue;
      const mask = smooth(1, .9, cross);
      // Dense rims, a bright midrib, deeper toward the tip, a soft fold.
      let v = .3 + .42 * cross * cross + .3 * Math.exp(-(cross * cross) / .012) + .18 * u;
      v *= .78 + .22 * Math.sin(u * 9 + b * 14 + T * .8);
      v *= .72 + .38 * (.5 + .5 * (b < 0 ? -1 : 1) * Math.min(ab / half, 1));
      if (!p.front) v *= .8;
      // The petal in front wins, with a thin dark gap at its edge.
      best = best * (1 - mask) + v * mask;
      edge = cross > .88 ? .12 : 1;
    }
    // A small center where the petals meet.
    const d = Math.hypot(x, (y - .07) * 1.4);
    if (d < .07) best = Math.max(best, .95 - d * 4);
    const v = best * edge;
    return v > 0 ? Math.min(Math.pow(v, .8) * 1.08, 1) : 0;
  }

  function frame(now) {
    raf = 0;
    if (!visible) return;
    if (!reduced && now - last < 33) { raf = requestAnimationFrame(frame); return; }
    last = now;
    if (!started) started = now;
    readColor();
    const t = reduced ? 2 : (now - started) / 1000;
    const open = reduced ? 1 : 1 - Math.pow(1 - Math.min(t / 2.6, 1), 3);
    mouse.k += (mouse.tk - mouse.k) * .12;

    layout(t, open);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const S = W < 640 ? Math.min(H * .9, W * 1.05) : Math.min(H * 1.05, W * .62);
    const ox = W / 2, oy = H * 1.03;
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
    const lightRects = [], deepRects = [];
    for (let j = 0; j < rows; j++) {
      const py = j * cell + cell / 2;
      for (let i = 0; i < cols; i++) {
        const px = i * cell + cell / 2;
        let v = tone((px - ox) / S, (oy - py) / S);
        const md = (px - mouse.x) ** 2 + (py - mouse.y) ** 2;
        if (mouse.k > .01 && md < 40000) v = Math.min(1, v + mouse.k * .7 * Math.exp(-md / 7000) * (v > .05 ? 1 : .35));
        if (v <= .04) continue;
        const th = bayer[(j & 3) * 4 + (i & 3)];
        if (v < th * .72 + .03) continue;
        const size = cell * (.4 + .45 * v);
        (v > .58 ? lightRects : deepRects).push(px - size / 2, py - size / 2, size);
      }
    }
    ctx.fillStyle = deep;
    for (let k = 0; k < deepRects.length; k += 3) ctx.fillRect(deepRects[k], deepRects[k + 1], deepRects[k + 2], deepRects[k + 2]);
    ctx.fillStyle = light;
    for (let k = 0; k < lightRects.length; k += 3) ctx.fillRect(lightRects[k], lightRects[k + 1], lightRects[k + 2], lightRects[k + 2]);
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  resize();
  new ResizeObserver(() => { resize(); kick(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { threshold: .15 }).observe(section.parentElement);
  section.parentElement.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.tk = 1;
    if (reduced) kick();
  });
  section.parentElement.addEventListener('pointerleave', () => { mouse.tk = 0; });
  if (reduced) {
    // One still frame, redrawn when the theme changes.
    new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  }
}
