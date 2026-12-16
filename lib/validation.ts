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

// ---- Photo rules shared by the browser (early feedback) and the server ----

export const MAX_IMAGES = 10;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB

/** Returns an error message, or null when the file is acceptable. */
export function imageFileError(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (!(file.type in IMAGE_EXTENSIONS)) {
    return `"${file.name}" is not a supported image type.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" exceeds the 10MB limit.`;
  }
  return null;
}

/**
 * Validates photo URLs sent to a server action: they must live in OUR bucket
 * and in a folder the caller owns (their user id or their couple id).
 * Otherwise a crafted URL could make deleteEntry remove someone else's file.
 */
export function validateImageUrls(
  urls: unknown,
  allowedFolders: string[],
  { min = 0 }: { min?: number } = {},
): string[] {
  const list = Array.isArray(urls) ? urls : [];
  if (list.length < min) throw new Error("Please add at least one photo");
  if (list.length > MAX_IMAGES) {
    throw new Error(`You can attach up to ${MAX_IMAGES} photos`);
  }
  for (const url of list) {
    const path = extractMemoryPath(url);
    if (!path || !isOwnedPath(path, allowedFolders)) {
      throw new Error("Invalid image");
    }
  }
  return list as string[];
}

export const EVENT_CATEGORIES = [
  "Date Night",
  "Anniversary",
  "Birthday",
  "Trip ✈️",
] as const;
