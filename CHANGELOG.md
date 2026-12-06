# Changelog

## 0.3.0 (unreleased)

- `stat "Live PUE" "1.21" delta="-0.03" tone=good`: a number tile.
- `tr "Cooling" "CDU approach" "BMS via edge"` rows inside a `table`: one label per cell, at most 12, under the `cols` header. `kindForm` names them `cell1` to `cell12` and `mockPatch` sets one with `labelIndex`.
- `tone` on `card`, `item`, `tab`, `text`, `tr` and `stat`.
- `bg=soft|accent` on `stack`, `row` and `grid` for page bands; on a screen's direct child the band reaches the frame's sides.
- A variant can add content: lines indented under a `#id` patch are new elements, appended to a container or placed after a leaf.
- Headers: `@look clean dark` (a dark plate with light ink), `@accent` with eight names, `@dir rtl` (mirrored layout) and `@stamp "Concept"` (a tag above every screen). `mockPatch` sets each of them.
- `image type=3d|heatmap|plan|diagram` placeholders.
- `unknown_icon` says when a loaded pack has the icon (add `@icons <pack>`) and names the pack route for bigger sets.
- The HTML and OpenUI exports carry `tr` cells and `stat` tiles.
- `PALETTE` gains a table with rows, a number tile and a logo row.
- Kits: element kinds a host adds. `defineKit` and `kitContract` from the new `wiredown/kits` subpath, `isKit` and `kitsKey` in the core, the `kits` option on the renderers, lint, markdown-it and the browser `render`, the `@use` header, `--kits <module>` on the command line and in the MCP server (whose grammar tool lists the loaded kinds). A kit the host did not load lints as `kit_missing` and draws placeholders.
- `wiredown-kit-charts`: `chart` with `type=line|area|bar|spark|heat`, `data`, `band`, `cols` and `unit`.
- Images by URL, off by default: `image … src="https://…"` draws the picture only when the host passes an `images` policy (`allowImages([prefixes])` from the new `wiredown/images` subpath, or `--allow-images` on the CLI and MCP). URLs are checked by the policy, again in paint and again in the serializer; anything else draws the placeholder and lints as `image_blocked`.
- `wiredown-kit-plant`: `symbol` (12 equipment types, `state=run|standby|alarm|off`, `value`), and `pipe` and `wire` joining two elements by id (`from`, `to`, `tone`, `flow`, `dashed`).
- Kits may type an attribute `ref` (another element on the screen; `dangling_ref` when missing, its box in paint) and put a kind on the `under` layer (on a screen, no space, drawn beneath).
- Old blocks draw byte for byte as before.

## 0.2.0 (2026-11-26)

- Icons: 43 built-in icons (12 new, among them `shopping-cart`, `log-in`, `log-out`, `message-circle` and `check-circle`) and 14 aliases such as `gear`, `cart` and `close`. An unknown name lints as `unknown_icon` (a warning) and suggests the nearest name.
- Icon packs: `defineIconPack` and `iconPacksKey` from the new `wiredown/icons` subpath, the `icons` option on the renderers, lint and the browser `render`, the `@icons` header and `pack:name` names. Three packs as their own packages: `wiredown-icons-lucide`, `wiredown-icons-tabler` and `wiredown-icons-heroicons`.
- Typed images: `image type=photo|chart|map|video|illustration|logo|avatar` and `ratio=16:9|4:3|3:2|1:1|9:16|21:9`.
- Motion in the prototype view: the `@motion` header and `motion=` on a screen (`slide`, `fade`, `push`, `sheet`, `zoom`, `none`), CSS only, off under reduced motion.
- Animated flows: `renderFlowAnimation`, `renderFlowFrame`, `flowDuration` and `flowPath` in `wiredown/export`, and `wiredown animate`. `@flow` plays exactly the screens it names. The file follows dark mode.
- `wiredown mcp`: an MCP server on stdio with five tools (`get_wiredown_grammar`, `lint_wiredown`, `wiredown_link`, `render_wiredown`, `animate_wiredown`). It writes `.svg` files only inside `--root` (default the current folder) and never replaces a file it did not make. The SVG files from `wiredown render` and `wiredown animate` start with the same `<!-- made by wiredown -->` line, so it may write them again.
- `wiredown link`: a playground link that draws a block.
- `--icons <module>` on `lint`, `render`, `animate` and `mcp`.
- Files for AI coding tools in `integrations/agents`: a Claude skill, a Cursor rule and an `AGENTS.md` section.
- `AI_CONTRACT` lists the icon names, image types, motion and `@flow`, and says to check a block with any wiredown lint tool.
- Playground: Play with Download SVG and Download GIF, links ending in `!play` that open Play, and six example flows.

## 0.1.0 (unreleased)

The first public version.

- The wiredown language: headers, screens, variants, defines, links, notes, 33 element kinds and two looks (`wire`, `clean`). See [docs/language.md](docs/language.md).
- `parseMock`, `lintMock` and the renderers: one static SVG per screen, variants beside their base screen, numbered notes and a text outline; deterministic, linear time, never throws.
- `wiredownPlugin` for markdown-it (`wiredown` and `screens` fences, at most 50 blocks per document) and `wiredown.css` for the figure layout and the CSS-only prototype view.
- `AI_CONTRACT`: the language as one text for a model.
- The editing API: `mockPatch`, `mockTree`, `canHold`, `kindForm`, `PALETTE`, `locateElement`, `elementAtLine`, `bodyLineSpan`.
- `wiredown/export`: `toOpenUI` (OpenUI Lang for `@openuidev/react-ui`) and `toHTML` (plain HTML per screen).
- `wiredown/fences`: `findFences`, the wiredown fences of a markdown file with their line numbers.
- The `wiredown` command: `lint`, `render`, `export`, `contract`.
- `wiredown/browser`: one script tag draws every wiredown code block on a page.
- `rehype-wiredown` for Astro, Docusaurus, MDX and unified.
- A VS Code extension (Markdown preview, lint, highlighting) and an Obsidian plugin.
- A playground page and a benchmark harness (`bench/`).
