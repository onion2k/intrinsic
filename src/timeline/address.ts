// Turns a URL hash into a chapter, and back. Chapter ids become public
// addresses (#turn), so the hash is untrusted input from anyone who can
// write a link: it is looked up in the list of ids and never used as is.

/**
 * The chapter a hash names, or null when it names none. A retired id (a chapter dropped, its
 * address kept) opens the chapter `retired` names for it.
 */
export function parseAddress(
  hash: string,
  ids: readonly string[],
  retired: Readonly<Record<string, string>> = {},
): number | null {
  const bare = hash.startsWith("#") ? hash.slice(1) : hash;
  let id: string;
  try {
    id = decodeURIComponent(bare);
  } catch {
    return null;
  }
  // A plain loop, not a lookup in an object, so "__proto__" is only a string.
  for (let i = 0; i < ids.length; i++) if (ids[i] === id) return i;
  for (const [old, now] of Object.entries(retired)) if (old === id) return parseAddress(now, ids);
  return null;
}

export function formatAddress(id: string): string {
  return `#${id}`;
}
