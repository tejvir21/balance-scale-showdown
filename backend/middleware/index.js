/**
 * middleware/index.js
 * Shared Express middleware: request logging, basic rate limiting, sanitization.
 * No external packages required — keeps the dependency count low.
 */

/**
 * Simple in-memory rate limiter.
 * Limits each IP to `maxRequests` per `windowMs`.
 */
function rateLimiter({ windowMs = 60_000, maxRequests = 60 } = {}) {
  /** @type {Map<string, { count: number, resetAt: number }>} */
  const store = new Map();

  // Purge stale entries every minute to avoid memory leak
  setInterval(() => {
    const now = Date.now();
    store.forEach((val, key) => {
      if (val.resetAt < now) store.delete(key);
    });
  }, windowMs);

  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = store.get(ip) || { count: 0, resetAt: now + windowMs };

    if (entry.resetAt < now) {
      entry.count = 0;
      entry.resetAt = now + windowMs;
    }

    entry.count += 1;
    store.set(ip, entry);

    if (entry.count > maxRequests) {
      return res.status(429).json({
        error: 'Too many requests — slow down!',
        retryAfter: Math.ceil((entry.resetAt - now) / 1000),
      });
    }

    next();
  };
}

/**
 * Basic request logger (dev-friendly, no Winston needed).
 */
function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    const color = res.statusCode >= 500 ? '\x1b[31m'
      : res.statusCode >= 400 ? '\x1b[33m'
      : '\x1b[32m';
    console.log(`${color}${req.method} ${req.path} ${res.statusCode} ${ms}ms\x1b[0m`);
  });
  next();
}

/**
 * Strip __proto__ / constructor keys to prevent prototype pollution.
 */
function sanitizeBody(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    const dangerous = ['__proto__', 'constructor', 'prototype'];
    dangerous.forEach(key => {
      if (key in req.body) delete req.body[key];
    });
  }
  next();
}

module.exports = { rateLimiter, requestLogger, sanitizeBody };
