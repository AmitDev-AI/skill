// Tiny in-memory rate limiter (no external dependency).
// Good enough for a single-process campus app; use a shared store if you scale out.
const buckets = new Map();

function rateLimit({ windowMs, max, message }) {
  return function limiter(req, res, next) {
    const key = `${req.ip}|${req.path}`;
    const now = Date.now();
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        error: message || `Too many attempts. Please try again in ${retryAfter} seconds.`,
      });
    }

    next();
  };
}

// Drop expired buckets periodically so the map does not grow forever.
const sweeper = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}, 5 * 60 * 1000);
sweeper.unref();

module.exports = { rateLimit };
