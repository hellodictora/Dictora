const HOST = "https://api.maptiler.com";
const buckets = new Map<string, { count: number; reset: number }>();

export function maptilerKey() {
  const key = process.env["MAPTILER_API_KEY"];
  return key && key.length > 0 ? key : null;
}

export function allowMapRequest(identity: string) {
  const now = Date.now();
  const current = buckets.get(identity);
  if (!current || current.reset <= now) {
    if (buckets.size > 5000) buckets.clear();
    buckets.set(identity, { count: 1, reset: now + 60_000 });
    return true;
  }
  current.count += 1;
  return current.count <= 240;
}

export function mapResourcePath(splat: string | undefined) {
  if (!splat) return null;
  let path: string;
  try {
    path = decodeURIComponent(splat);
  } catch {
    return null;
  }
  if (
    path.includes("%") ||
    path.includes("..") ||
    path.includes("\\") ||
    path.includes("?") ||
    path.includes("#")
  )
    return null;
  if (!path.startsWith("/")) path = `/${path}`;
  if (path.length > 240 || !/^\/(maps|tiles|fonts)\/[A-Za-z0-9._~ ,/+-]+$/.test(path))
    return null;
  return path;
}

export function rewriteMaptilerValue(value: unknown): unknown {
  if (typeof value === "string") {
    if (!value.startsWith(HOST)) return value;
    const path = (value.split("?")[0] ?? value).slice(HOST.length);
    if (!path.startsWith("/maps/") && !path.startsWith("/tiles/") && !path.startsWith("/fonts/"))
      return value;
    return `/api/map${path}`;
  }
  if (Array.isArray(value)) return value.map(rewriteMaptilerValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, rewriteMaptilerValue(item)]),
    );
  }
  return value;
}

export function mapIdentity(request: Request) {
  return request.headers.get("cf-connecting-ip") || "unknown-edge";
}
