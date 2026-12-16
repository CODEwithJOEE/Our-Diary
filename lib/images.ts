// Browser-side helpers for photo uploads. Photos go straight from the browser
// to Supabase Storage (server actions have a small body limit); the database
// row is then created by a server action, which re-validates the URLs.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  IMAGE_EXTENSIONS,
  MAX_IMAGES,
  extractMemoryPath,
  imageFileError,
} from "@/lib/validation";

/** Splits files into acceptable ones and human-readable problems. */
export function checkImageFiles(files: File[]) {
  const valid: File[] = [];
  const errors: string[] = [];
  for (const file of files) {
    const problem = imageFileError(file);
    if (problem) errors.push(problem);
    else valid.push(file);
  }
  if (valid.length > MAX_IMAGES) {
    errors.push(`You can upload up to ${MAX_IMAGES} photos at a time.`);
    return { valid: valid.slice(0, MAX_IMAGES), errors };
  }
  return { valid, errors };
}

export async function removeMemoryFiles(
  supabase: SupabaseClient,
  urls: string[],
) {
  const paths = urls
    .map((u) => extractMemoryPath(u))
    .filter((p): p is string => !!p);
  if (paths.length > 0) {
    await supabase.storage.from("memories").remove(paths);
  }
}

/**
 * Uploads all files into `<folder>/` (folder = the couple id). All-or-nothing:
 * if one upload fails, the ones that already succeeded are deleted so no
 * orphan files stay in storage.
 */
export async function uploadMemoryImages(
  supabase: SupabaseClient,
  folder: string,
  files: File[],
): Promise<string[]> {
  const results = await Promise.allSettled(
    files.map(async (file) => {
      const ext = IMAGE_EXTENSIONS[file.type] || "jpg";
      const path = `${folder}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("memories")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      return supabase.storage.from("memories").getPublicUrl(path).data
        .publicUrl;
    }),
  );

  const urls = results.flatMap((r) =>
    r.status === "fulfilled" ? [r.value] : [],
  );
  const failed = results.find((r) => r.status === "rejected");
  if (failed) {
    await removeMemoryFiles(supabase, urls).catch(() => {});
    throw (failed as PromiseRejectedResult).reason;
  }
  return urls;
}
