/**
 * Lightweight Node.js in-memory TTL cache for dashboard statistics & hot queries.
 */
class MemoryCache {
  constructor(defaultTtlSeconds = 60) {
    this.store = new Map()
    this.defaultTtlMs = defaultTtlSeconds * 1000
    this.hits = 0
    this.misses = 0
  }

  get(key) {
    const entry = this.store.get(key)
    if (!entry) {
      this.misses += 1
      return null
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key)
      this.misses += 1
      return null
    }
    this.hits += 1
    return entry.value
  }

  set(key, value, ttlSeconds) {
    const ttlMs =
      typeof ttlSeconds === 'number' ? ttlSeconds * 1000 : this.defaultTtlMs
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    })
  }

  del(key) {
    this.store.delete(key)
  }

  invalidatePrefix(prefix) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key)
      }
    }
  }

  clear() {
    this.store.clear()
  }

  stats() {
    return {
      keys: this.store.size,
      hits: this.hits,
      misses: this.misses,
    }
  }
}

const ttl = Number(process.env.CACHE_TTL_SECONDS) || 60
const appCache = new MemoryCache(ttl)

module.exports = { appCache, MemoryCache }
