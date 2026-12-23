import { revalidateTag, unstable_cache } from "next/cache";

// Cache tags, one per kind of data a mutation can change. Every cached loader
// lists the tags of the data it reads; every write invalidates its own tag.
export const TAGS = {
  catalog: "catalog", // domains, skill tags, services, patterns (seeded content)
  scenarios: "scenarios",
  attempts: "attempts",
  readingProgress: "reading-progress",
  notes: "notes",
  diagrams: "diagrams",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];

// Safety net for writes that bypass the app (e.g. `npm run db:seed`): entries
// are refreshed after this long even if no tag was invalidated.
export const REVALIDATE = {
  content: 60 * 60, // seeded content that only changes on re-seed
  activity: 5 * 60, // data the app itself writes (always invalidated on write)
} as const;

// unstable_cache stores results as JSON, which would turn Prisma's Date fields
// into strings while the types still say Date. Encode dates explicitly so they
// come back as real Date objects.
const DATE_KEY = "__date";

function encode(value: unknown): string {
  return JSON.stringify(value, function (this: Record<string, unknown>, key, val) {
    const raw = this[key];
    return raw instanceof Date ? { [DATE_KEY]: raw.toISOString() } : val;
  });
}

function decode<T>(text: string): T {
  return JSON.parse(text, (_key, val) => {
    if (val && typeof val === "object" && !Array.isArray(val)) {
      const keys = Object.keys(val);
      if (keys.length === 1 && keys[0] === DATE_KEY) return new Date(val[DATE_KEY]);
    }
    return val;
  }) as T;
}

/**
 * Wraps a database read in Next's data cache (shared across requests and
 * instances). Arguments become part of the cache key, so pass every input the
 * query depends on as an argument instead of capturing it from outer scope.
 */
export function cached<Args extends unknown[], Result>(
  fn: (...args: Args) => Promise<Result>,
  key: string,
  tags: CacheTag[],
  revalidate: number
): (...args: Args) => Promise<Result> {
  const cachedText = unstable_cache(async (...args: Args) => encode(await fn(...args)), [key], {
    tags,
    revalidate,
  });
  return async (...args: Args) => decode<Result>(await cachedText(...args));
}

/**
 * Call after a write. `expire: 0` makes the next read fetch fresh data instead
 * of serving the stale entry, so a submitted attempt or saved note shows up on
 * the very next page load.
 */
export function invalidate(...tags: CacheTag[]) {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}
