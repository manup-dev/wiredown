# wiredown 0.3, phase 2: kits and the charts kit

6 December 2026 · as built

## Why

Charts with data, equipment symbols and pipes are real needs, but each is a family of kinds that
would grow the core and its agent contract for every block. A kit is the extension point for them,
modelled on icon packs: the host loads it, the block declares it, and a missing one degrades.

## Shape

- **Block:** `@use charts` (up to 8 ids). Under it, a word that is not a core kind is a kit element:
  kind `unknown`, `typed` its word, `kit: true`, no parse warning. Reusing `unknown` means ids,
  locate, outline, patch moves and the HTML export needed no change.
- **Host:** `defineKit` from `wiredown/kits` checks and brands a kit; `opts.kits` on the renderers,
  lint, markdown-it, the animation export and the browser `render`; `--kits <module>` on the CLI and
  MCP. `renderScreenSvg`'s fourth argument is the icons list (0.2) or `{ icons, kits }`.
- **Kit kind:** `{ labels, attrs, flags, size(el, w), hug?(el), paint(el, box), contract? }`.
  Attribute types are the core's; box attributes and `note` are always allowed.

## Responsibilities

| Concern | File |
| --- | --- |
| Brand, resolve, clamp sizes, filter paint ops, placeholder | `src/kits.js` (core) |
| `defineKit`, `kitContract` | `src/kits-define.js` (subpath, not reachable from the core entry) |
| `@use` | `src/headers.js`; `src/build.js` marks kit elements |
| Sizing | `src/leaf.js`, via the `kit` field of the layout context (`plan.js`, `layout.js`, `mirror.js`) |
| Paint | `src/paint.js` (the `unknown` painter asks the kit first) |
| Lint | `src/lintKits.js` |
| Charts | `integrations/kit-charts/chart.js` (no imports) and `index.js` (`defineKit`) |

## Safety

Kit code is host code, but its output is still checked: sizes are clamped, paint may return only
`rect circle line path text cross icon` ops (no links or groups, at most 4,000), the serializer checks
numbers, tokens and path data as for any op, and a kit that throws draws the placeholder. Colours
stay look tokens.

## The chart kind

`type=line|area|bar|spark|heat`, `data="24, 25" or "R07:29.4"`, `band=lo-hi`, `cols`, `unit`.
Axis ends snap to 1, 2 or 5 steps; one series has no legend; values outside the band are marked and
printed, so colour never carries meaning alone. The heat grid uses status fills against a band in
clean, and a one-ink ramp otherwise.

## Budgets

Core gzip 66,912 to 69,667 (the 0.3 allowance is now 7,000). The core contract is unchanged; a kit's
kinds are added only where it is loaded (`kitContract`, `wiredown contract --kits`, the MCP grammar).

## Phase 3: the plant kit

`symbol` (12 types, four states written out under the name) and `pipe` / `wire` joining two elements.
It needed two general kit features, both small:

- **`ref` attributes**: the value is another element's id on the same screen. Lint warns
  `dangling_ref`; paint gets `boxOf(id)`, built from the laid-out screen.
- **The `under` layer**: a kind written directly on a screen takes no space (`flowKids` skips it),
  gets the whole screen as its box and is laid out first, so it paints beneath the rest.

Routes leave the side facing the target and bend close to it, so the upright run tends to fall in
the gap before the target. Labels sit beside the longest run, fitted to it, never over the line.
