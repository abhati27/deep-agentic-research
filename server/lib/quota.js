// A tiny per-visitor free-message limiter, used only when a request runs on
// the host's own API keys. Visitors who bring their own key are never limited.
//
// State is in-memory (per process), so it resets on restart/redeploy. That's
// fine for a public demo; swap in a store like Redis if you need durability.

const DAY_MS = 24 * 60 * 60 * 1000;
const LIMIT = Number(process.env.FREE_MESSAGE_LIMIT) || 4;

const buckets = new Map(); // ip -> { count, resetAt }

function bucketFor(ip) {
  const now = Date.now();
  let b = buckets.get(ip);
  if (!b || now > b.resetAt) {
    b = { count: 0, resetAt: now + DAY_MS };
    buckets.set(ip, b);
  }
  return b;
}

export const freeLimit = LIMIT;

export function remaining(ip) {
  return Math.max(0, LIMIT - bucketFor(ip).count);
}

// Count one free message against the visitor's allowance; returns how many are left.
export function consume(ip) {
  const b = bucketFor(ip);
  b.count += 1;
  return Math.max(0, LIMIT - b.count);
}
