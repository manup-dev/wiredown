// wiredown/images: allowImages builds the host's image policy from a list of URL prefixes.
// Kept out of the core entry (src/index.js), like wiredown/icons and wiredown/kits.
import { safeImageUrl } from './images.js';

export { safeImageUrl } from './images.js';

const bad = (m) => { throw new TypeError(m); };

/**
 * A policy for the `images` option: an image's src is drawn when it is an https URL that starts with
 * one of `prefixes`, each a full origin and path ending in "/" (so https://cdn.example.com/ never
 * matches cdn.example.com.other.net). `{ data: true }` also lets a block carry a small
 * data:image/png|jpeg|webp|gif;base64 URI. Throws a TypeError on a bad prefix.
 */
export function allowImages(prefixes, { data = false } = {}) {
  if (!Array.isArray(prefixes) || prefixes.length > 64) bad('allowImages takes a list of up to 64 URL prefixes');
  const list = prefixes.map((p) => {
    const u = safeImageUrl(p);
    if (!u || u.startsWith('data:') || !u.endsWith('/') || u.includes('?') || !/^https:\/\/[^/]+\//.test(u)) bad(`allowImages: ${String(p).slice(0, 80)} must be an https origin and path ending in /`);
    return u;
  });
  return Object.freeze((src) => {
    const u = safeImageUrl(src);
    if (!u) return null;
    if (u.startsWith('data:')) return data === true ? u : null;
    return list.some((p) => u.startsWith(p)) ? u : null;
  });
}
