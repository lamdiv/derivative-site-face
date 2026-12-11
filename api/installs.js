// Private stats page: https://derivativebrowser.com/api/installs
// Sign in with any user name and the STATS_PASSWORD set in Vercel.
import { readStats, redisConfig } from '../lib/installs.js';

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const list = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${escape(k)} <b>${v}</b>`).join('<br>') || '<span class="muted">none</span>';

function authorized(request) {
  const password = process.env.STATS_PASSWORD;
  const header = request.headers.get('authorization') || '';
  if (!password || !header.startsWith('Basic ')) return false;
  const decoded = atob(header.slice(6));
  return decoded.slice(decoded.indexOf(':') + 1) === password;
}

export async function GET(request) {
  const missing = [!redisConfig() && 'the Redis database', !process.env.STATS_PASSWORD && 'STATS_PASSWORD'].filter(Boolean);
  if (missing.length) return new Response(`Not set up yet. Missing: ${missing.join(' and ')}. Connect it in Vercel, then redeploy.`, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  if (!authorized(request)) {
    return new Response('Sign in to see install stats.', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Derivative installs"', 'Cache-Control': 'no-store' } });
  }
  const config = redisConfig();
  if (!config) return new Response('Redis is not connected to this Vercel project yet.', { status: 503 });
  const days = Math.min(Math.max(Number(new URL(request.url).searchParams.get('days')) || 30, 1), 90);
  const stats = await readStats(config, days);
  if (new URL(request.url).searchParams.has('json')) return Response.json(stats, { headers: { 'Cache-Control': 'no-store' } });
  const rows = stats.rows.map((r) => `<tr><td>${r.date}</td><td class="n">${r.unique}</td><td class="n">${r.checks}</td><td>${list(r.app)}</td><td>${list(r.os)}</td><td class="n muted">${r.other}</td></tr>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Derivative installs</title>
<style>body{font:14px -apple-system,system-ui,sans-serif;margin:32px;color:#1d1d1f}h1{font-size:20px}.big{display:flex;gap:32px;margin:16px 0 24px}.big div{font-size:28px;font-weight:600}.big span{display:block;font-size:12px;font-weight:400;color:#6e6e73}table{border-collapse:collapse}td,th{padding:6px 14px;border-bottom:1px solid #e5e5ea;text-align:left;vertical-align:top}.n{text-align:right;font-variant-numeric:tabular-nums}.muted{color:#8e8e93}</style>
<h1>Derivative installs</h1>
<div class="big"><div>${stats.rows[0].unique}<span>active today (UTC)</span></div><div>${stats.weekly}<span>active, last 7 days</span></div><div>${stats.monthly}<span>active, last ${days} days</span></div></div>
<table><tr><th>Day (UTC)</th><th>Active installs</th><th>Update checks</th><th>App versions</th><th>macOS versions</th><th>Other fetches</th></tr>${rows}</table>
<p class="muted">Counted from Sparkle update checks to appcast.xml. Installs with automatic checks turned off are not counted. "Other fetches" are browsers and bots. Add ?json for raw data or ?days=90 for more history.</p>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
