# wiredown 0.3: images by URL, under a host policy

6 December 2026 · as built

## Rule

The block may name a picture (`image "Hero" src="https://…"`); only the host decides whether it is
drawn. With no `images` option nothing changes: the placeholder, byte for byte, and an
`image_blocked` warning from lint. This is the same split as icon packs and kits: the host loads,
the block names.

## Pieces

| Concern | File |
| --- | --- |
| `safeImageUrl`, `imagesFrom`, `resolveImage`, `imageProblems` (lint) | `src/images.js` (core) |
| `allowImages(prefixes, { data })` | `src/images-allow.js` (subpath `wiredown/images`, not reachable from the core entry) |
| Paint: the picture fills the box under a hairline frame, the label is its `<title>` | `src/paintData.js` |
| Serialize: the `image` op is written only when the host allowed images, URL checked again | `src/svg.js` |
| `--allow-images <prefix/>` on lint, render, animate and mcp | `bin/` |

## The checks, three times

1. The host's policy (`allowImages`: whole origin and path prefix ending in `/`).
2. `resolveImage` re-checks the policy's answer with `safeImageUrl`, so a hand-written policy
   cannot return another scheme.
3. The serializer re-checks the op's `href`, and writes it only when told images are allowed.

`safeImageUrl` admits `https:` with a dotted lowercase host, optional port, and a path and query of
plain URL characters: no `user@`, quotes, brackets, backslashes, spaces or control characters, no
`.`/`..` segments or `%2e %2f %5c`, at most 1,024 characters. Or `data:image/png|jpeg|webp|gif;base64`
up to 200,000 characters (never SVG), which `allowImages` admits only with `{ data: true }`.

Kits cannot emit `image` ops (their paint is filtered to plain drawing ops).

## Limits, stated in the README

An allowed picture is fetched on view (the image host sees the viewer), can change after review,
and redirects are followed. SVG shown through `<img>` never loads outside images; inline SVG or a
data URI does.

## Budgets

Core gzip 70,356 to 71,749; the 0.3 allowance rises by 2,000. The contract gains one clause (6,796 of 6,800).
