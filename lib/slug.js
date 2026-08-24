/**
 * Generates a URL-safe slug. Supports non-Latin scripts (e.g. Persian/Arabic)
 * by falling back to transliteration-free stripping of unsafe characters
 * rather than forcing ASCII, since this menu has Persian product names.
 */
export function slugify(text) {
  return text
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Appends a short random suffix to guarantee uniqueness when a base slug
 * collides with an existing document.
 */
export function withUniqueSuffix(baseSlug) {
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${baseSlug}-${suffix}`;
}
