# The wiredown language

The full reference: the language, lint and patch, and what an editor built on wiredown needs. The [README](../README.md) has the short version.

## The language

One block is one flow. Headers first, then `define`, `screen` and `variant` blocks, or bare elements (one implicit screen `main`). Indent by 2 or 4 spaces. An element line is `kind "label" flag key=value #id -> screenId // comment`.

| Part | Form |
| --- | --- |
| Headers | `@device phone\|tablet\|laptop\|desktop\|WxH [fit]`, `@look wire\|clean [dark]`, `@accent blue\|cyan\|teal\|green\|amber\|red\|pink\|violet`, `@dir rtl\|ltr`, `@title "…"`, `@stamp "…"`, `@flow a b c`, `@icons lucide, tabler`, `@use charts`, `@motion none\|slide\|fade\|push\|sheet\|zoom`, `@requires` |
| Screen | `screen <id> "Label"` |
| Variant | `variant <id> of <screen> "Label"`, then indented `#id attr=value flag hide` patches. Lines indented under a patch are new elements: appended to a container, or placed right after a leaf (`#form` then `  text "You're booked"`). They follow every usual rule (unique ids, links, limits) and are named in the variant (`locateElement`, `elementAtLine`); a hidden element takes none |
| Define | `define <name> <param>…`, body uses `$param`; use it like a kind |
| Link | `-> screenId` or `-> back` |
| Note | `note="…"` on any element, numbered in source order |
| Box attributes | `w h` (number, `fill`, `hug`), `pad gap grow span`, `align`, `justify`, `note` |
| Frames | `screen modal sheet toast` |
| Layout | `stack row grid card spacer divider` |
| Text | `h1 h2 h3 text link` |
| Controls | `button input textarea select checkbox radio toggle` |
| Media | `image icon avatar badge` |
| Image options | `image "Hero" type=photo\|chart\|map\|video\|illustration\|logo\|avatar\|3d\|heatmap\|plan\|diagram ratio=16:9\|4:3\|3:2\|1:1\|9:16\|21:9`. `type` picks the centre glyph, `ratio` sets the height from the width unless `h=` is given; that height is kept between 32 and 800, so a very wide image is shorter than its ratio in the SVG (the HTML export keeps the exact ratio). `src="https://…"` draws the picture only under the host's image policy (`images`, usually `allowImages([prefixes])` from `wiredown/images`, or `--allow-images`); otherwise the placeholder, and lint warns `image_blocked` |
| Data and navigation | `list item table tr stat tabs tab navbar tabbar` |
| Table rows | `table cols="System, Signal"` holding `tr "Cooling" "CDU approach"` lines: one label per cell (at most 12), a header band from `cols`, and `rows=` ignored. A `tr` goes only in a table; more cells than columns is a warning |
| Number tile | `stat "Live PUE" "1.21" delta="-0.03" tone=good icon=gauge`: the name small, the value large, the delta under it in the tone |
| Tone | `tone=good\|bad\|warn\|info` on `card item tab text tr stat badge toast`. In `clean`: a soft fill and a border in the tone (card, stat), a tinted row with a bar (item, tr), the label in the tone (text, tab). In `wire`: a full-ink border or bar, no colour |
| Bands | `bg=soft\|accent` on `stack row grid`. On a screen's direct child the band reaches the frame's sides (the content keeps the screen's padding; `screen x pad=0 gap=0` stacks bands edge to edge); nested, it is a rounded panel |
| Flags | `primary disabled loading selected checked on muted back` (per kind, see `KINDS`) |
| Icon names | `apple bell calendar card check check-circle chevron-down chevron-left chevron-right circle-alert circle-help clock copy download edit external-link eye-off file filter github google heart home image lock log-in log-out mail menu message-circle more plus search settings shopping-cart star trash trash-2 upload user users x x-circle` |
| Icon aliases | `gear cog` (settings), `delete` (trash-2), `close` (x), `profile` (user), `cart` (shopping-cart), `notifications` (bell), `chat` (message-circle), `help` (circle-help), `warning` (circle-alert), `error` (x-circle), `success` (check-circle), `logout` (log-out), `login` (log-in). An unknown name draws a placeholder ring and lints as `unknown_icon` |
| Icon packs | Bigger icon sets come as packs a host loads (`defineIconPack` from `wiredown/icons`, `opts.icons`; `wiredown-icons-lucide`, `-tabler`, `-heroicons`). `icon "tabler:brand-figma"` reads that pack for one name; the header `@icons lucide` (or `@icons lucide, tabler`, in order) makes bare names read those packs first, then the built-ins. Without the header, bare names are built-in only. A pack the host did not load lints as `icon_pack_missing` and the built-in icon of the same name is drawn if there is one |
| Kind attributes | `placeholder type options error tone icon rows cols bg delta` |
| Kits | `@use charts` (up to 8 kit ids) makes any word that is not a core kind a kit element: kind `unknown` with `typed` its word and `kit: true`, no parse warning, no children. The host loads kits (`defineKit` from `wiredown/kits`, `opts.kits`, `--kits`); with them, layout and paint ask the kit, and lint checks the element against the kit's labels, attributes (plus the box attributes and `note`) and flags (`unknown_kind`, `unknown_attr`, `bad_value`). A kit the block uses but the host did not load lints as `kit_missing` (a warning) and its elements draw as labelled placeholders. Kit elements fill their column by default, like images. Variants patch them like any element. A kit attribute typed `ref` names another element on the same screen (`dangling_ref`, a warning, when there is none), and a kind on the `under` layer (`pipe`, `wire`) is written directly on a screen (`bad_value` elsewhere), takes no space, gets the whole screen as its box and is drawn beneath the rest |
| Dark and accent | `@look clean dark` (or `wire dark`) draws a dark plate under the picture and light ink (the root `<svg>` gets one constant `color`). `@accent cyan` sets the clean look's accent as a plain colour, so it wins over a host's `--wm-accent`; wire ignores it |
| Right to left | `@dir rtl` lays each screen out as usual, then mirrors every box: rows read right to left and sidebars swap sides. Body text and card titles align to the end. The inside of a control is not mirrored (a checkbox stays left of its label) |
| Stamp | `@stamp "Concept"` (at most 16 characters) draws a tag above every screen, left of the frame, so reviewers know the values are made up |
| Devices | `phone 390x844`, `tablet 820x1180`, `laptop 1280x800`, `desktop 1440x900`, or `WxH` (100 to 4000 each). Add `fit` (`@device phone fit`) to end each screen at its content (at least 240 px; a taller screen keeps the fold line at the device height). A screen with a `modal`, `sheet` or `toast` ignores `fit`, because overlays are placed against the device height |
| Motion | In the prototype view, `@motion slide` sets how a screen is entered: `slide` and `push` from the right, `sheet` from the bottom, `fade`, `zoom` from 96%. A screen line can override it with `motion=sheet`, or `motion=none`. CSS only (`WIREDOWN_CSS` or `wiredown.css`); it runs where a screen becomes visible by `:target` or by the `wm-current` class a host sets, and is off under `prefers-reduced-motion`. Other views are unchanged |
| Animated flow | `wiredown animate` and `renderFlowAnimation` (in `wiredown/export`) play the flow as one SVG file: each screen in turn, a tap on the element that leads on, the screen's motion between them, at most 24 steps. `@flow a b c` plays exactly those screens in that order (repeats kept, nothing else shown); without it the order follows the first link to a screen not yet shown, then the screen's variants, then the remaining screens in order. `flowPath` gives that order, `renderFlowFrame` one still frame |
| Info string | `wiredown v1 look=clean view=prototype` (`screens` is an alias for `wiredown`) |

Layout is a deterministic flex model with a fixed text model (widths by character class, no fonts). Labels wrap at spaces; a row too narrow for its children's natural widths shrinks them toward their min-content width first (the widest word of each label plus its padding and icon), so no label breaks inside a word while the row has room for every word. Only a word wider than the room left for it breaks, per character.

Ids are `#lowercase-id` and unique in a block; elements without one get `kind-slug(label)`. Limits are in `WM_LIMITS` (64 KB body, 1,500 lines, 500 characters a line, 24 screens, 48 variants, 2,000 elements after expansion, 16 levels deep).

## Lint and patch

`lintMock` reports everything `parseMock` finds, with `unknown_kind`, `unknown_attr` and `dangling_link` as errors, at most 50; `unknown_info` entries (unknown words in the fence info string, severity warning, line 0) come first.

`mockPatch(body, ops)` takes one op or a list of up to 100, applied in turn, each to a fresh parse of the body so far. Untouched lines stay byte-identical; the indent unit and CRLF line endings are kept. Elements that come from a `define` are refused (`in_define`), and a change that would leave the block with more errors is refused (`would_break`). A refusal is `{ ok: false, error, message }` with a plain sentence; success is `{ ok: true, body, id, screen, ids }`, where `id` and `screen` name the element (or screen) the last op added, moved, duplicated or changed, after the change (null when nothing is left to select), so a host can keep its selection.

| Op | Does |
| --- | --- |
| `{ set: id, attrs?, flags?, label?, labelIndex?, link?, kind?, pin? }` | Rewrites the element's line in the order `kind labels flags k=v #id -> link note=`, keeping its indent and comment. `label: null` removes the last label; `labelIndex: 1` is an `item`'s second label (a `tr` cell goes up to 11); `link` is a screen id, `back` or null; `kind` changes between kinds that take a label and no children, dropping attributes and flags the new kind does not take. A derived id needs `pin: true` (write it first) or `pin: false` (let it follow the change) |
| `{ remove: id }` | Removes the line and every deeper line under it |
| `{ move: id, before \| after \| into: target, at?: 'start' \| 'end' }` | Moves the subtree (and the comments directly above it), re-indented for its new depth, across screens too. Refused when the target is inside it (`bad_move`) or cannot hold it (`cannot_hold`) |
| `{ duplicate: id }` | Copies the subtree right after itself, without its explicit ids |
| `{ add: { before \| after \| into, at? }, line \| lines }` | Adds one line, or up to 40 whose relative indentation is kept |
| `{ addScreen: { label, id?, after?, lines? } }` | A new screen (id from the label when none is given, `id_taken` when taken), after `after` and its variants, else last; the body defaults to `stack pad=16 gap=12`. A block of bare elements gets its `screen main` line first |
| `{ renameScreen: id, label }` | Sets, replaces or (null) removes a screen's or variant's label |
| `{ removeScreen: id, unlink? }` | Removes a screen with its variants, or one variant; refused for the last screen (`last_screen`) and while links point to it (`dangling_link`) unless `unlink: true` removes them |
| `{ moveScreen: id, before \| after: screenId }` | Moves a screen with its variants, or a variant |
| `{ header: 'device' \| 'look' \| 'accent' \| 'dir' \| 'title' \| 'stamp', value }` | Sets, adds in header order, or (null) removes the header line (`look` takes `clean dark`) |
| `{ variant, set: id, attrs?, flags?, hide?, pin? }` | Writes or updates the element's patch line in that variant; an emptied patch line is removed |

Attribute and flag names must be lowercase words and values one line; anything the element's kind does not take is refused. Ids derived from labels repeat across screens, so element ops take an optional `screen` (and `toScreen` on `move`, `screen` inside an `add` position) to say which screen is meant; without it the first match wins, and a move's target is looked for in the moved element's own screen first.

`locateElement(body, info, id, screenId?)` says where an element is written, for a host that anchors a comment or any other reference to it: its body line (an element a `define` expanded is its use line, a variant's element the base screen's line, a screen frame its `screen` line), the id and screen to name it by, a label such as `button "Sign in"`, and how its id could be made explicit (`pin`). `elementAtLine(body, info, line)` is the reverse, and `bodyLineSpan(text, fenceFrom, body, line)` maps a body line back to the document text, through a list indent or quote prefix.

## Building an editor

A host that edits the drawing directly (select, drag, drop, type) needs structure from the library and geometry from its own DOM (every element is a `g[data-wm-el="<id>"]`, inside the screen's `<svg>`):

- `mockTree(body, info)` describes the block: per screen (`id`, `label`, `line`, `variantOf`, `implicit`) its elements in source order, the screen frame first, each with `id`, `kind`, `line`, `parent`, `index`, `depth`, `labels`, `flags`, `attrs`, `link`, `note`, `explicitId`, `fromDefine`, `container`, `axis` (`column`, `row` or `grid`: draw the drop line across it), `accepts`, `editable` (false with a `reason`: `frame`, `define` or `variant`) and `referenced` (a variant patch line names the element by its id: relabel a derived id with `pin: true`, or the patch is orphaned and `mockPatch` refuses with `would_break`). Results are frozen and memoised.
- `canHold(parentKind, childKind)` is the rule `move` and `add` apply; use it for drop targets, and skip containers that are not `editable`.
- `kindForm(kind)` lists a kind's labels, flags and typed attributes (`number`, `size`, `enum`, `string`, `icon`) for a properties form, the box attributes last.
- `PALETTE` is the insert menu: groups of `{ id, label, kind, lines }` with sensible defaults, ready for `mockPatch({ add, lines })`. To show an item as a picture, draw its `lines` yourself (`parseMock` of a one-screen body with `@device <w>x480 fit`, then `renderScreenSvg`), keep only the content `<g>` children, and crop the viewBox to the union of `layoutScreen(…).root.children` boxes; strip ids before putting several on one page.
- A derived id is a position among twins (`button-go-2`): a `move`, `duplicate`, `add` or `remove` can renumber it. An editor that keeps something keyed by a derived id (a comment) should pin that id first, in the same op batch: run the ops once with `{ set, screen, pin: true }` before them and once without, and keep the pins whose element's line carries a different id in the second result.
- `ICON_NAMES` lists the icon set for a picker; `iconPath(name, x, y, size)` draws one.

Every edit is one `mockPatch` call; diff the old and new body by lines to write only what changed, and select the returned `id` in the returned `screen`.
