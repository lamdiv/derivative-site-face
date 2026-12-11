document.querySelector('#year').textContent = new Date().getFullYear();

// The ten Space themes, copied from the browser's AppearanceTheme.swift:
// [name, accent, glow, light surface, dark surface, light sidebar, dark sidebar]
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
  ['Graphite', '#64748B', '#94A3B8', '#F5F7FA', '#181B21', '#E1E6ED', '#252A33']
];

const win = document.querySelector('#window');
const dots = document.querySelector('#themes');
const label = document.querySelector('#theme-label');

function apply([name, accent, glow, bgLight, bgDark, sbLight, sbDark]) {
  const vars = { '--accent': accent, '--glow': glow, '--bg-light': bgLight, '--bg-dark': bgDark, '--sb-light': sbLight, '--sb-dark': sbDark };
  for (const [key, value] of Object.entries(vars)) win.style.setProperty(key, value);
  label.textContent = name;
  for (const button of dots.children) button.setAttribute('aria-pressed', String(button.dataset.name === name));
}

for (const theme of themes) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.name = theme[0];
  button.setAttribute('aria-label', theme[0]);
  button.style.setProperty('--a', theme[1]);
  button.style.setProperty('--g', theme[2]);
  button.addEventListener('click', () => apply(theme));
  dots.append(button);
}
apply(themes[0]);

const mode = document.querySelector('#mode');
mode.addEventListener('click', () => {
  const dark = mode.getAttribute('aria-pressed') !== 'true';
  mode.setAttribute('aria-pressed', String(dark));
  mode.setAttribute('aria-label', dark ? 'Dark mode' : 'Light mode');
  win.classList.toggle('theme-dark', dark);
  win.classList.toggle('theme-light', !dark);
});
