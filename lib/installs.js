// Anonymous install counting from Sparkle update checks.
// Nothing personal is stored: no IPs, no IDs. Daily uniques go into a Redis
// HyperLogLog, which keeps only a lossy sketch of hashed values.

const KEEP_SECONDS = 400 * 24 * 60 * 60;

export function redisConfig(env = process.env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

export async function redis(config, commands) {
  const response = await fetch(`${config.url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!response.ok) throw new Error(`Redis ${response.status}`);
  return (await response.json()).map((entry) => entry.result);
}

export function day(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

const clean = (value) => (value || '').replace(/[^\w.\-]/g, '').slice(0, 32);

// Sparkle sends "Derivative/<version> Sparkle/<version>".
export function describeCheck(request) {
  const agent = request.headers.get('user-agent') || '';
  const match = /^Derivative\/(\S+)/.exec(agent);
  if (!match) return null;
  const query = new URL(request.url).searchParams;
  return { appVersion: clean(match[1]), osVersion: clean(query.get('osVersion')) };
}

async function sha256(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes).slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function recordCheck(request, config, now = new Date()) {
  const check = describeCheck(request);
  const d = day(now);
  if (!check) {
    await redis(config, [['INCR', `other:${d}`], ['EXPIRE', `other:${d}`, KEEP_SECONDS]]);
    return;
  }
  const ip = (request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '').split(',')[0].trim();
  const visitor = await sha256(`${d}|${ip}|${request.headers.get('user-agent')}`);
  const commands = [
    ['PFADD', `uniq:${d}`, visitor], ['EXPIRE', `uniq:${d}`, KEEP_SECONDS],
    ['INCR', `checks:${d}`], ['EXPIRE', `checks:${d}`, KEEP_SECONDS],
    ['HINCRBY', `app:${d}`, check.appVersion || 'unknown', 1], ['EXPIRE', `app:${d}`, KEEP_SECONDS],
  ];
  if (check.osVersion) commands.push(['HINCRBY', `os:${d}`, check.osVersion, 1], ['EXPIRE', `os:${d}`, KEEP_SECONDS]);
  await redis(config, commands);
}

const pairs = (flat) => {
  const out = {};
  for (let i = 0; flat && i < flat.length; i += 2) out[flat[i]] = Number(flat[i + 1]);
  return out;
};

export async function readStats(config, days = 30, now = new Date()) {
  const dates = Array.from({ length: days }, (_, i) => day(new Date(now.getTime() - i * 86400000)));
  const commands = dates.flatMap((d) => [['PFCOUNT', `uniq:${d}`], ['GET', `checks:${d}`], ['HGETALL', `app:${d}`], ['HGETALL', `os:${d}`], ['GET', `other:${d}`]]);
  commands.push(['PFCOUNT', ...dates.slice(0, 7).map((d) => `uniq:${d}`)]);
  commands.push(['PFCOUNT', ...dates.map((d) => `uniq:${d}`)]);
  const results = await redis(config, commands);
  const rows = dates.map((date, i) => {
    const [unique, checks, app, os, other] = results.slice(i * 5, i * 5 + 5);
    return { date, unique: Number(unique), checks: Number(checks || 0), app: pairs(app), os: pairs(os), other: Number(other || 0) };
  });
  return { weekly: Number(results[days * 5]), monthly: Number(results[days * 5 + 1]), rows };
}
