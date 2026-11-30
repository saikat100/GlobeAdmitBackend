/**
 * Convert arbitrary text into a URL-friendly slug.
 * Steps:
 *  1. Normalise unicode (NFD) and strip combining diacritics.
 *  2. Lowercase.
 *  3. Replace non-alphanumeric characters (except spaces) with a space.
 *  4. Collapse whitespace into a single hyphen.
 *  5. Strip leading/trailing hyphens.
 */
export const generateSlug = (text: string): string => {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip diacritics
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')  // keep alphanumeric, spaces, hyphens
    .trim()
    .replace(/[\s-]+/g, '-')         // collapse whitespace/hyphens
    .replace(/^-+|-+$/g, '')         // trim leading/trailing hyphens
}

/**
 * Generate a slug that is guaranteed to be unique by appending an
 * incrementing numeric suffix when collisions are detected.
 *
 * @param text        - Source text to slugify.
 * @param checkExists - Async predicate: returns `true` if the slug is already
 *                      taken (e.g. a DB query).
 */
export const generateUniqueSlug = async (
  text: string,
  checkExists: (slug: string) => Promise<boolean>,
): Promise<string> => {
  const baseSlug = generateSlug(text)

  // Try the bare slug first
  if (!(await checkExists(baseSlug))) {
    return baseSlug
  }

  // Append incrementing suffix until a free slot is found
  let counter = 1
  while (true) {
    const candidate = `${baseSlug}-${counter}`
    if (!(await checkExists(candidate))) {
      return candidate
    }
    counter++
  }
}
