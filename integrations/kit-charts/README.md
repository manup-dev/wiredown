# wiredown-kit-charts

The `chart` kind for [wiredown](https://github.com/manup-dev/wiredown): a line, area, bar, sparkline or heat grid drawn from numbers written in the block. Colours come from the block's look, like every other wiredown element.

```wiredown
@use charts
@look clean
screen dash "Data hall"
  chart "R07 inlet" type=line data="24.1, 23.8, 24.9, 26.4, 28.6, 29.4, 26.2" band=18-27 unit="°C"
  chart "Rack inlets" type=heat cols=4 data="R01:22, R02:23.5, R03:28.1, R04:24, R05:21, R06:27.8, R07:29.4, R08:23" band=18-27
  chart "Energy by day" type=bar data="Mon:12, Tue:14, Wed:9, Thu:16"
  chart type=spark data="3, 4, 6, 5, 8"
```

| Attribute | Meaning |
| --- | --- |
| `type` | `line` (default), `area`, `bar`, `spark` (no title or axes) or `heat` |
| `data` | numbers separated by commas; `name:value` names a point, bar or cell |
| `band` | `lo-hi`, such as `18-27`: the range is shaded, and values outside it are marked and printed |
| `cols` | cells per row for `heat` (1 to 24, default 6) |
| `unit` | added to the latest value beside the title |

A heat grid with a band shows cold, in range and hot cells (in `wire`, by ink depth); without a band it is a one-ink ramp from light to dark.

## Use

```js
import { renderMockBlock, lintMock } from 'wiredown';
import charts from 'wiredown-kit-charts';

renderMockBlock(body, info, { kits: [charts] });
lintMock(body, info, { kits: [charts] }); // checks chart attributes too
```

From the command line: `wiredown render page.md --kits wiredown-kit-charts`. A block that says `@use charts` where the kit is not loaded draws each chart as a labelled placeholder and lints as `kit_missing`.
