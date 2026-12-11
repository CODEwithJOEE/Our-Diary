// Shared server-side validation helpers. Never trust values sent from the client.

export function cleanText(
  value: unknown,
  max: number,
  label: string,
  required = true,
): string {
  if (typeof value !== "string") throw new Error(`${label} is invalid`);
  const text = value.trim();
  if (required && !text) throw new Error(`${label} is required`);
  if (text.length > max) throw new Error(`${label} is too long (max ${max})`);
  return text;
}

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const MEMORIES_PUBLIC_PREFIX = "/storage/v1/object/public/memories/";

/**
 * Returns the storage path (inside the "memories" bucket) of a Supabase public
 * URL, or null when the URL does not point at our own bucket.
 */
export function extractMemoryPath(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  try {
    const u = new URL(url);
    if (u.origin !== new URL(base).origin) return null;
    if (!u.pathname.startsWith(MEMORIES_PUBLIC_PREFIX)) return null;
    const path = decodeURIComponent(
      u.pathname.slice(MEMORIES_PUBLIC_PREFIX.length),
    );
    if (!path || path.includes("..") || path.startsWith("/")) return null;
    return path;
  } catch {
    return null;
  }
}

/** A path is owned when its first folder is one of the allowed ids. */
export function isOwnedPath(path: string, allowedFolders: string[]): boolean {
  return allowedFolders.some((folder) => path.startsWith(`${folder}/`));
}

export const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/heic": "heic",
};
