const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
$('#year').textContent = new Date().getFullYear();

/* Nav firms up after the first scroll. */
const top = $('#top');
const onScroll = () => top.classList.toggle('scrolled', scrollY > 12);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- The live window: three Spaces ---------- */
const icons = { folder: '<svg><use href="#i-folder"/></svg>' };
const fav = (bg, t) => ({ bg, t });
const tab = (bg, t, title) => ({ bg, t, title });
const spaces = {
  personal: {
    name: 'Personal', icon: 'i-spark', url: 'fieldnotes.com',
    favs: [fav('#3b82f6', '✉'), fav('#dc2626', '31'), fav('#db2777', '✿'), fav('#7c3aed', '♪')], open: 0,
    pinned: [tab('#9333ea', 'N', 'Weekend plans — Notes'), { folder: true, title: 'Reading list' }],
    today: [tab('#c2410c', 'F', 'Slow mornings — Field Notes'), tab('#6d28d9', '♪', 'Lo-fi for focus — Tide'), tab('#4d7c0f', 'P', 'Weeknight miso soup — Pantry')], cur: ['today', 0],
  },
  work: {
    name: 'Work', icon: 'i-case', url: 'planner.app/q1-roadmap',
    favs: [fav('#2563eb', '▦'), fav('#0f766e', '#'), fav('#ea580c', 'D'), fav('#dc2626', '31')], open: 0,
    pinned: [tab('#2563eb', '▦', 'Q1 roadmap — Planner'), tab('#0f766e', '#', 'design-team — Relay'), { folder: true, title: 'Launch' }],
    today: [tab('#475569', 'L', 'Pricing draft — Loom Docs'), tab('#0284c7', '✉', 'Inbox (4) — Mail')], cur: ['pinned', 0],
  },
  study: {
    name: 'Study', icon: 'i-book', url: 'atlas.edu/memory',
    favs: [fav('#059669', '◐'), fav('#ca8a04', 'R'), fav('#4f46e5', 'L'), fav('#6d28d9', '♪')], open: 0,
    pinned: [tab('#059669', '◐', 'Learning how to learn — Atlas'), { folder: true, title: 'Papers' }],
    today: [tab('#059669', '◐', 'How memory works — Atlas'), tab('#ca8a04', 'R', 'Biology deck — Recall'), tab('#6d28d9', '♪', 'Lo-fi for focus — Tide')], cur: ['today', 0],
  },
};
const order = Object.keys(spaces);
const win = $('.win');
const slide = $('.sb-slide', win);
const switcher = $('.switcher');
let current = 'personal';

const row = (item, isCur) => item.folder
  ? `<div class="row folder"><span class="fi">${icons.folder}</span><span>${item.title}</span></div>`
  : `<div class="row${isCur ? ' cur' : ''}"><span class="fi" style="background:${item.bg}">${item.t}</span><span>${item.title}</span><b class="x">✕</b></div>`;

function paint(key) {
  const s = spaces[key];
  $('.favs', win).innerHTML = s.favs.map((f, i) => `<div class="fav${i === s.open ? ' open' : ''}"><b style="background:${f.bg}">${f.t}</b></div>`).join('');
  $('.space-name span', win).textContent = s.name;
  $('.space-name use', win).setAttribute('href', '#' + s.icon);
  $('.pinned', win).innerHTML = s.pinned.map((t, i) => row(t, s.cur[0] === 'pinned' && s.cur[1] === i)).join('');
  $('.today', win).innerHTML = s.today.map((t, i) => row(t, s.cur[0] === 'today' && s.cur[1] === i)).join('');
  $('.url-text', win).textContent = s.url;
  $$('.sp-icons button', win).forEach((b) => b.setAttribute('aria-current', String(b.dataset.go === key)));
}

function go(key, user) {
  if (user) restart();
  if (key === current) return;
  const dir = order.indexOf(key) > order.indexOf(current) ? 1 : -1;
  current = key;
  win.dataset.space = key;
  $$('.pg', win).forEach((p) => p.classList.toggle('on', p.classList.contains('pg-' + key)));
  $$('.switcher button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.go === key)));
  if (reduced) { paint(key); return; }
  slide.style.setProperty('transform', `translateX(${-12 * dir}%)`);
  slide.style.opacity = '0';
  setTimeout(() => {
    paint(key);
    slide.style.transition = 'none';
    slide.style.transform = `translateX(${12 * dir}%)`;
    slide.offsetWidth;
    slide.style.transition = '';
    slide.style.transform = '';
    slide.style.opacity = '';
  }, 260);
}
paint(current);

// Auto-advance like a gentle slideshow; any click takes over for a while.
const CYCLE = 5500;
let timer, visible = true, hovering = false;
const next = () => go(order[(order.indexOf(current) + 1) % order.length]);
function restart() {
  clearInterval(timer);
  // Re-trigger the progress bar.
  $$('.switcher button i').forEach((i) => { i.style.animation = 'none'; i.offsetWidth; i.style.animation = ''; });
  if (!reduced) timer = setInterval(() => { if (visible && !hovering) next(); }, CYCLE);
}
if (reduced) switcher.classList.add('stopped');
switcher.style.setProperty('--cycle', CYCLE + 'ms');
$$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go, true)));
switcher.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const i = (order.indexOf(current) + (e.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length;
  go(order[i], true); $(`.switcher [data-go="${order[i]}"]`).focus();
});
const stage = $('.stage');
stage.addEventListener('pointerenter', () => { hovering = true; switcher.classList.add('paused'); });
stage.addEventListener('pointerleave', () => { hovering = false; switcher.classList.remove('paused'); restart(); });
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .25 }).observe(stage);
restart();
// Keep the hero glow in step with the window.
const glowTheme = { personal: ['#8b5cf6', '#ec4899'], work: ['#3b82f6', '#06b6d4'], study: ['#10b981', '#06b6d4'] };
new MutationObserver(() => { const [a, g] = glowTheme[current]; stage.style.setProperty('--w-acc', a); stage.style.setProperty('--w-glo', g); switcher.style.setProperty('--w-acc', a); }).observe(win, { attributes: true, attributeFilter: ['data-space'] });

// The window leans back, then settles flat as you scroll toward it.
const tilt = $('.tilt');
if (!reduced) {
  let ticking = false;
  const lean = () => {
    ticking = false;
    const r = stage.getBoundingClientRect();
    const p = Math.min(Math.max(1 - (r.top - innerHeight * .12) / (innerHeight * .6), 0), 1);
    tilt.style.setProperty('--tilt', (14 * (1 - p)).toFixed(2) + 'deg');
    tilt.style.setProperty('--scl', (.94 + .06 * p).toFixed(3));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(lean); } }, { passive: true });
  lean();
}

/* ---------- Scroll reveal ---------- */
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); }
}), { threshold: .2, rootMargin: '0px 0px -6% 0px' });
$$('.reveal').forEach((el) => io.observe(el));

/* Cursor light on the feature cards */
$$('.cell').forEach((c) => c.addEventListener('pointermove', (e) => {
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', e.clientX - r.left + 'px');
  c.style.setProperty('--my', e.clientY - r.top + 'px');
}));

/* ---------- Command bar demo ---------- */
const use = (id) => `<svg><use href="#${id}"/></svg>`;
const scripts = [
  { q: 'dark', res: [['i-cmd', 'Toggle dark mode', 'Command'], ['i-search', 'Search for “dark”', 'Google Search']], effect: 'flip' },
  { q: 'slow', res: [['i-tab', 'Slow mornings — Field Notes', 'Switch to tab · Personal'], ['i-clock', 'Slow cooker chili — Pantry', 'Archived 3 days ago'], ['i-search', 'Search for “slow”', 'Google Search']] },
  { q: 'new space', res: [['i-plus', 'New Space', 'Command'], ['i-spark', 'New Private Space', 'Command · ⇧⌘N'], ['i-search', 'Search for “new space”', 'Google Search']] },
  { q: 'reopen', res: [['i-redo', 'Reopen closed tab', 'Command · ⇧⌘T'], ['i-search', 'Search for “reopen”', 'Google Search']] },
];
const palette = $('.palette');
const qEl = $('.pal-q', palette);
const resEl = $('.pal-res', palette);
const chips = $$('.chips button');
let run = 0, si = 0, palVisible = false, palStarted = false;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function play(i, token) {
  const s = scripts[i];
  chips.forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
  // Erase what was there.
  while (qEl.textContent.length) { if (token !== run) return; qEl.textContent = qEl.textContent.slice(0, -1); await wait(reduced ? 0 : 28); }
  resEl.innerHTML = '';
  for (const ch of s.q) { if (token !== run) return; qEl.textContent += ch; await wait(reduced ? 0 : 70 + Math.random() * 60); }
  await wait(reduced ? 0 : 180);
  if (token !== run) return;
  resEl.innerHTML = s.res.map(([ic, t, sub], k) => `<div class="res${k === 0 ? ' sel' : ''}"><i>${use(ic)}</i><span><b>${t}</b><small>${sub}</small></span><span class="go">↵</span></div>`).join('');
  if (s.effect === 'flip') { await wait(1100); if (token !== run) return; palette.classList.toggle('light'); }
}
async function loop() {
  const token = ++run;
  while (token === run) {
    if (!palVisible) { await wait(400); continue; }
    await play(si, token);
    if (token !== run) return;
    await wait(2600);
    si = (si + 1) % scripts.length;
  }
}
chips.forEach((c) => c.addEventListener('click', () => { si = Number(c.dataset.q); loop(); }));
new IntersectionObserver(([e]) => {
  palVisible = e.isIntersecting;
  if (palVisible && !palStarted) { palStarted = true; loop(); }
}, { threshold: .4 }).observe(palette);

/* ---------- Theme picker: recolors the preview and the whole page ---------- */
const themes = [
  ['Lavender', '#8B5CF6', '#EC4899', '#F6F2FF', '#1E1830', '#E6DCFF', '#2B2145'],
  ['Ocean', '#3B82F6', '#06B6D4', '#F0F6FF', '#141B2B', '#D6E6FF', '#1B2944'],
  ['Mint', '#10B981', '#06B6D4', '#F0FBF6', '#131F1B', '#D3F4E5', '#17312A'],
  ['Aurora', '#14B8A6', '#8B5CF6', '#EFFCFA', '#121E22', '#CCF4EE', '#173236'],
  ['Midnight', '#6366F1', '#0EA5E9', '#F2F3FF', '#12142A', '#DADDFF', '#1C2047'],
  ['Rose', '#EC4899', '#8B5CF6', '#FFF1F7', '#25151F', '#FFD3E6', '#3B1C31'],
  ['Sunset', '#F43F5E', '#F59E0B', '#FFF2F0', '#24161A', '#FFD6D2', '#3D1F24'],
  ['Coral', '#F97362', '#F59E0B', '#FFF4EF', '#23181A', '#FFDCD0', '#3A2320'],
  ['Amber', '#F59E0B', '#F97316', '#FFF9EB', '#221C12', '#FDECC0', '#3A2D15'],
  ['Graphite', '#64748B', '#94A3B8', '#F5F7FA', '#181B21', '#E1E6ED', '#252A33'],
];
const sw = $('.swatches');
const tp = $('.tp-win');
let theme = 0, mode = 'dark';
sw.innerHTML = themes.map(([n, a, g], i) => `<button type="button" class="sw" role="radio" aria-checked="${i === 0}" aria-label="${n}" style="--a:${a};--g:${g}"><span>${n}</span></button>`).join('');
function applyTheme() {
  const [n, a, g, light, dark, lsb, dsb] = themes[theme];
  const isLight = mode === 'light';
  tp.classList.toggle('light', isLight);
  tp.style.setProperty('--t-bg', isLight ? light : dark);
  tp.style.setProperty('--t-sb', isLight ? lsb : dsb);
  tp.style.setProperty('--t-a', a);
  tp.style.setProperty('--t-g', g);
  $('.tp-name').textContent = n;
  const root = document.documentElement.style;
  root.setProperty('--acc', a);
  root.setProperty('--glo', g);
  $$('.sw').forEach((b, i) => b.setAttribute('aria-checked', String(i === theme)));
}
$$('.sw').forEach((b, i) => b.addEventListener('click', () => { theme = i; applyTheme(); }));
sw.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  theme = (theme + (e.key === 'ArrowRight' ? 1 : themes.length - 1)) % themes.length;
  applyTheme(); $$('.sw')[theme].focus();
});
$$('.mode button').forEach((b) => b.addEventListener('click', () => {
  mode = b.dataset.mode;
  $$('.mode button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  applyTheme();
}));
applyTheme();
