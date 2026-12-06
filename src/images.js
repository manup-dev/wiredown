// Images by URL: off unless the host allows them. A block writes `image "Hero" src="…"`; the host's
// `images` option (a function, usually made by allowImages from wiredown/images) maps that src to
// the URL to draw, or null. Whatever it returns is checked again here, so even a careless host
// function cannot put another scheme, a script URL or a malformed address into the SVG. The block
// never widens the policy: with no `images` option every image draws as a placeholder.

const MAX_URL = 1024;
const MAX_DATA = 200000;
const LABEL = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';
// https, a dotted lowercase host, an optional port, then a path and query of plain URL characters:
// no user@ part, no quotes, brackets, backslashes, spaces or control characters.
// The last label starts with a letter, so no spelling of an IPv4 address (127.0.0.1, 0x7f.1) gets
// through: a browser would read those as a different host than the text shows. A port is 1-65535,
// with no leading zero, and not 443 (which browsers drop, so the text would not be what is loaded).
const HTTPS = new RegExp(`^https://(?:${LABEL}\\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?(?::([1-9]\\d{0,4}))?/[A-Za-z0-9\\-._~!$&+,;=:%/]*(?:\\?[A-Za-z0-9\\-._~!$&+,;=:%/?]*)?$`);
// dot segments, and the encodings of a dot, a slash or a backslash, could step out of an allowed path
const ESCAPES = /(^|\/)\.\.?(\/|\?|$)|%2e|%2f|%5c/i;
const DATA = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;

/** The URL in a form safe to draw (scheme and host lowercased), or null. */
export function safeImageUrl(u) {
  if (typeof u !== 'string' || u.length < 12) return null;
  if (u.startsWith('data:')) return u.length <= MAX_DATA && DATA.test(u) ? u : null;
  if (u.length > MAX_URL || !/^https:\/\//i.test(u)) return null;
  const end = u.slice(8).search(/[/?]/);
  const authority = end < 0 ? u.slice(8) : u.slice(8, 8 + end);
  // the path always starts with "/", as a browser writes it (https://a.com?x is https://a.com/?x)
  const rest = end < 0 ? '/' : u[8 + end] === '?' ? `/${u.slice(8 + end)}` : u.slice(8 + end);
  const out = `https://${authority.toLowerCase()}${rest}`;
  const m = HTTPS.exec(out);
  if (!m || (m[1] && (Number(m[1]) > 65535 || m[1] === '443'))) return null;
  return ESCAPES.test(rest.split('?')[0]) ? null : out;
}

/** The host's image policy, or null (images off). */
export function imagesFrom(opts) {
  try { return opts && typeof opts.images === 'function' ? opts.images : null; } catch { return null; }
}

/** The URL to draw for an element's src under the policy, or null (draw the placeholder). */
export function resolveImage(src, policy) {
  if (!policy || typeof src !== 'string' || !src) return null;
  try { return safeImageUrl(policy(src)); } catch { return null; }
}

/** Lint: an image with a src that will not draw here (no policy, or the policy refused it). */
export function imageProblems(mock, policy) {
  const out = [];
  const seen = new Set(); // variants repeat nodes
  const stack = mock.screens.map((s) => s.root);
  while (stack.length && out.length < 20) {
    const n = stack.pop();
    for (const c of n.children) stack.push(c);
    const src = n.kind === 'image' ? n.attrs.src : undefined;
    const key = `${n.line}:${n.col}`;
    if (typeof src !== 'string' || seen.has(key) || resolveImage(src, policy)) continue;
    seen.add(key);
    const why = policy ? `src=${src.slice(0, 60)} is not allowed here: an https URL under one of the host's allowed prefixes.` : 'This host does not allow images by URL.';
    out.push({ line: n.line, column: n.col, code: 'image_blocked', message: `${why} It draws as a placeholder.`, severity: 'warning' });
  }
  return out;
}
