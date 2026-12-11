// Counts Sparkle update checks. The feed itself is never touched: this
// returns nothing, so Vercel serves the signed appcast.xml unchanged, and the
// count happens after the response with any failure swallowed.
import { recordCheck, redisConfig } from './lib/installs.js';

export const config = { matcher: '/appcast.xml' };

export default function middleware(request, context) {
  try {
    const redis = redisConfig();
    if (redis && context?.waitUntil) context.waitUntil(recordCheck(request, redis).catch(() => {}));
  } catch {}
}
