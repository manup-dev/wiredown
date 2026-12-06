# wiredown 0.3, phase 1: open what exists

6 December 2026 · design for review

## Why

A real marketing-site doc (19 screens, desktop and phone) listed 19 things wiredown could not draw.
This phase covers the ones that need no new concept: each is an opening of a kind, attribute, header or
rule the language already has. Charts, equipment symbols and pipes wait for kits (phase 2 and 3).

## Rules this phase keeps

1. **Colours stay with the look.** Authors name tokens (`tone=warn`, `@accent cyan`), never hex.
2. **Safe static SVG.** No new SVG element, no external fetch. `test/security.test.js` is not loosened.
3. **Everything new is an element or a header.** Elements take `#id` and `note=`, so they can be
   commented on, patched and listed by `mockTree`, `kindForm` and `PALETTE` with no extra work.
4. **Old blocks draw the same.** Every golden fixture stays byte-identical; `WM_RENDER_VERSION` is not bumped.
5. **The contract stays under its limit.** `AI_CONTRACT` is 6,339 characters today and the test caps it
   at 7,000. This phase may add at most 450.
6. **One reason to change per file.** Each change lands in the module that owns that concern
   (table below). No file passes 300 code lines; new concerns get new files.

## Changes

### 1. `tone` on more kinds

`tone=good|bad|warn|info` is added to `card`, `item`, `tab`, `text`, and the new `stat` and `tr`.

- `card`, `item`, `tr`: a soft tone fill and a tone border (clean look); a heavier border (wire look).
- `text`, `tab`: the label is drawn in the tone (clean); unchanged in wire.
- One helper, `toneFrame(box, tone, ctx)` in `paintKit.js`, returns the fill and stroke tokens. `toast`
  and `badge` move to it, so the rule lives in one place.

A floor plan is then `grid` of `card "Theatre 2" tone=bad span=2`, with every room commentable.

### 2. `stat`: a KPI tile

```
stat "Live PUE" "1.21" delta="-0.03" tone=good #pue
```

- Kind row: group `data`, no children, 2 labels (name, value), attrs `delta` (string), `tone`, `icon`.
- Drawn as a card-sized leaf: small muted name, large value, `delta` under it in the tone.
- Replaces the three-line `card` + `h2` + `badge` pattern (about a third of the tokens).

### 3. `tr`: table rows with content

```
table cols="System, What you see, How it connects" #dc-table
  tr "Cooling" "CDU approach, flow" "BMS via edge"
  tr "Power" "UPS load, headroom" "Modbus via edge" tone=warn
```

- Kind row: group `data`, no children, labels `many` (one per cell, at most 12), attr `tone`.
  `row` is taken by layout, so the name is `tr`.
- `KindSpec.labels` becomes `0 | 1 | 2 | 'many'`. `fillNode` in `build.js` reads the cap from the
  spec; `kindForm` and the `set` op's `labelIndex` accept any index below the cap.
- A `table` whose children are all `tr` draws its header from `cols` and one row per `tr`; `rows=` is
  ignored. Cell text is fitted to its column on one line. More cells than columns lints as `bad_value`.
- `tr` outside `table` lints through `checkPlacement`. A table with other children draws as today.

### 4. Variants can add content

```
variant demo-ok of demo "Booked"
  #demo-submit hide
  #demo-card
    text "You're booked." #ok-msg
```

- Lines indented under a `#id` patch are built as elements. A container target gets them appended;
  a leaf target gets them inserted after itself. Today this is the error "A patch cannot have children".
- No new token. The added elements follow every normal rule (ids unique in the block, limits, links
  checked). In `mockTree` they are `editable: false, reason: 'variant'` like the rest of a variant, and
  their `line` is their own line.
- Lives in `variants.js`, which gets the `buildNodes` function passed in (no import cycle).

### 5. Section bands

```
stack bg=soft pad=48
```

- `bg=soft|accent` on `stack`, `row` and `grid`. `soft` is the `faint` fill, `accent` is `accentSoft`.
  Text keeps its ink, so there is no inverse band in this phase.
- A top-level container already spans the screen, so no `full` flag is needed.

### 6. Dark and accent

```
@look clean dark
@accent cyan
```

- `dark` is a modifier on `@look`, like `fit` on `@device`. The serializer draws a dark plate and sets
  the ink colour on the root `<svg>`; the `surface` token becomes the plate colour. `mock.dark = true`.
  The root gains one constant `color` attribute. If the security allowlist names root attributes, that
  one constant is added to it; nothing author-written reaches it.
- `@accent` takes one name from `blue cyan teal green amber red pink violet`. The table lives in
  `looks.js`. A named accent is written as a plain fill, so the author's choice wins over a host's
  `--wm-accent`. Wire look ignores it.
- Info string: `look=clean` is unchanged; no new info keys.

### 7. Right to left

```
@dir rtl
```

- One pass, `mirrorBoxes(root, width)` in a new `mirror.js`, runs after `layoutScreen` and flips each
  box's x. Rows read right to left, sidebars swap sides.
- The paint context carries `rtl`; `textBlock` flips its default alignment (start ↔ end).
- Limit, stated in the docs: the inside of a control is not mirrored (a checkbox box stays left of its
  label). Good enough to review an Arabic page; not a full bidi engine.

### 8. `@stamp`

```
@stamp "Concept"
```

- One label, at most 16 characters, drawn as a small ribbon in the top corner of every screen (the
  corner away from the note badge). It tells reviewers the values are made up, or that a block is a draft.
- Painted at the end of `paintScreen`; the text is escaped by the serializer like any other.

### 9. More image placeholders

`image type=` gains `3d`, `heatmap`, `plan` and `diagram`, each with a centre glyph. The glyphs are
four new built-in icons (`box`, `grid`, `map`, `workflow`), which also become usable as icons.

### 10. Help and docs (no language change)

- `unknown_icon` says what to do: when a loaded pack has the name, "add `@icons lucide`"; otherwise that
  Lucide names need the pack loaded by the host.
- `PALETTE` gains a stat, a table with rows, and a logo row (`row` of `image type=logo`).
- `docs/language.md`, the README, `AI_CONTRACT`, `index.d.ts`, the VS Code grammar, the agent skill
  files and the OpenUI export map follow the new kinds and headers.

## Where each change lands

| Concern | File | Change |
| --- | --- | --- |
| Kind rows | `kinds.js` | `stat`, `tr`; `tone` and `bg` on existing rows; image types |
| Label cap | `build.js`, `form.js`, `patchLine.js` | read `labels: 'many'` |
| Headers | `headers.js` | `@look … dark`, `@accent`, `@dir`, `@stamp` |
| Variant children | `variants.js` | build and place added lines |
| Sizes | `leaf.js`, `plan.js` | `stat` and `tr` heights; table of `tr` |
| Paint | `paintData.js` (split if near 300 lines), `paintKit.js`, `paint.js` | `stat`, `tr`, `toneFrame`, `bg`, stamp |
| Mirror | `mirror.js` (new), `screen.js` | box flip, called between layout and paint |
| Tokens | `looks.js`, `svg.js` | accent names, dark plate and ink |
| Agent contract | `contract.js` | header line, `bg`, variant rule; kinds come from `KINDS` |
| Lint | `lint.js` | icon hint |

## Errors

All new problems use existing codes: `bad_header` (bad `@accent`, `@dir`, `@stamp`, `@look` words),
`bad_value` (too many cells, bad `bg`), `unknown_attr`, `variant_target`. No new error code.

## Testing

- One test file per change (`tone`, `stat`, `tr`, variant children, `bg`, dark and accent, rtl, stamp,
  image types), written first, each checking parse, lint and the drawn ops.
- Existing goldens run unchanged and must stay byte-identical.
- `security.test.js` gains hostile `@stamp`, `@accent` and `tr` labels in its fuzz inputs.
- `contract.test.js` keeps the 7,000 cap. `purity.test.js` keeps the 300-line cap.
- `mockPatch` tests: `set` on a `tr` cell by `labelIndex`; `add` of a `tr` into a `table`.

## Not in this phase

- **Kits** (`@use`, `defineKit`), `chart` with data and heatmap fill: phase 2.
- **Plant kit**: `symbol`, `pipe`, `wire`: phase 3.
- **Images by URL**: breaks rule 2. A host can overlay its own asset on an element's box by `#id`.
- **Desktop and phone pair**: needs responsive rules (grid collapse) first.
- **Element motion hints**: `note=` for now; later in the `animate` export.

## As built (differences from the plan above)

- **Contract cap.** `test/size.test.js` held the contract at 6,400 (tighter than the 7,000 in
  `contract.test.js`). It is now 6,800; the contract is 6,764.
- **Gzip budget.** The core went from 61,908 to 66,912 bytes; the budget gains 4,000 for 0.3.
- **Bands.** Screens have a 16 px root padding, so a top-level container does not reach the edges.
  A band on a screen's direct child is painted out to the frame's sides; layout is unchanged.
- **Image glyphs** are plain paths in `paintData.js`, not new built-in icons (smaller, and no pack
  can replace them).
- **`toneFrame`** serves card and stat. Toast and badge keep their own rule, because moving them would
  change wire output for existing blocks.
- **`labels`** stays a number (12 for `tr`) rather than a `'many'` marker.
- **RTL** also mirrors table columns and the text inside a `stat`, not only body text.

## Release

Version 0.3.0. A block that uses the new syntax in an older wiredown reports unknown kinds or headers
and draws the rest, as today.
