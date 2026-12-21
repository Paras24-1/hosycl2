import fs from 'fs';
import path from 'path';

const prodDir = path.join(process.cwd(), 'src/data/production');
const tmpDir = '/tmp/jobwork-erp-data';

// Short-lived in-memory cache to collapse burst reads across API routes (e.g. lots read by /lots and /workers)
const MEMORY_CACHE_TTL_MS = 15_000;
const memoryCache = new Map<string, { data: any; expiresAt: number }>();
const inflightReads = new Map<string, Promise<any>>();

function getCached<T>(key: string): { hit: true; data: T } | { hit: false } {
  const entry = memoryCache.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return { hit: true, data: entry.data as T };
  }
  return { hit: false };
}

function setCached<T>(key: string, data: T): void {
  memoryCache.set(key, { data, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS });
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    return { url: url.replace(/\/$/, ''), key };
  }
  return null;
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

function readLocalFile<T>(fileName: string, defaultVal: T): T {
  const tmpPath = path.join(tmpDir, fileName);
  if (process.env.VERCEL && fs.existsSync(tmpPath)) {
    try {
      return JSON.parse(fs.readFileSync(tmpPath, 'utf-8')) as T;
    } catch {}
  }
  const filePath = path.join(prodDir, fileName);
  if (!fs.existsSync(filePath)) return defaultVal;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return defaultVal;
  }
}

function writeLocalFile<T>(fileName: string, data: T): void {
  const targetDir = process.env.VERCEL ? tmpDir : prodDir;
  const filePath = path.join(targetDir, fileName);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

export async function readStore<T>(key: string, fileName: string, defaultVal: T): Promise<T> {
  const cached = getCached<T>(key);
  if (cached.hit) return cached.data;

  // Deduplicate concurrent reads for the same key (e.g. parallel /lots & /workers requests)
  const existing = inflightReads.get(key);
  if (existing) return existing as Promise<T>;

  const loader = (async (): Promise<T> => {
    // 1. Supabase PostgreSQL (REST API)
    const sb = getSupabaseConfig();
    if (sb) {
      try {
        const res = await fetch(
          `${sb.url}/rest/v1/erp_store?key=eq.${encodeURIComponent(key)}&select=data`,
          {
            headers: {
              apikey: sb.key,
              Authorization: `Bearer ${sb.key}`,
            },
            cache: 'no-store',
          }
        );
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows.length > 0 && rows[0].data !== undefined) {
            setCached(key, rows[0].data);
            return rows[0].data as T;
          }
        }
      } catch (err) {
        console.error(`Supabase readStore error for ${key}:`, err);
      }

      const seed = readLocalFile(fileName, defaultVal);
      await writeStore(key, fileName, seed);
      return seed;
    }

    // 2. Upstash Redis
    const redis = getRedisConfig();
    if (redis) {
      try {
        const res = await fetch(`${redis.url}/get/${encodeURIComponent(key)}`, {
          headers: { Authorization: `Bearer ${redis.token}` },
          cache: 'no-store',
        });
        if (res.ok) {
          const json = await res.json();
          if (json.result !== null && json.result !== undefined) {
            const parsed = typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
            setCached(key, parsed);
            return parsed;
          }
        }
      } catch (err) {
        console.error(`Redis readStore error for ${key}:`, err);
      }

      const seed = readLocalFile(fileName, defaultVal);
      await writeStore(key, fileName, seed);
      return seed;
    }

    // 3. Local JSON file fallback
    const local = readLocalFile(fileName, defaultVal);
    setCached(key, local);
    return local;
  })();

  inflightReads.set(key, loader);
  try {
    return await loader;
  } finally {
    inflightReads.delete(key);
  }
}

export async function writeStore<T>(key: string, fileName: string, data: T): Promise<void> {
  // Update cache immediately (write-through) so subsequent reads see fresh data with zero delay
  setCached(key, data);

  // 1. Supabase PostgreSQL (REST API upsert)
  const sb = getSupabaseConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/erp_store?on_conflict=key`, {
      method: 'POST',
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        key,
        data,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Supabase write failed for ${key}: ${errText}`);
    }
    return;
  }

  // 2. Upstash Redis
  const redis = getRedisConfig();
  if (redis) {
    await fetch(`${redis.url}/set/${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redis.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(data)),
    });
    return;
  }

  // 3. Local JSON file fallback
  writeLocalFile(fileName, data);
}
