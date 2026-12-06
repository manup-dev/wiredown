# wiredown-kit-plant

Plant and power schematics for [wiredown](https://github.com/manup-dev/wiredown): equipment symbols, and the pipes and wires that join them. Colours come from the block's look.

```wiredown
@use plant
@look clean
@device 820x420 fit
screen plant "Cooling plant"
  pipe from=ch1 to=p1 tone=info flow "CHW supply"
  pipe from=p1 to=cdu1 tone=info flow
  pipe from=cdu1 to=rk tone=bad flow "To racks"
  row gap=64 align=center pad=24
    symbol "Chiller 1" type=chiller state=run value="62%" #ch1
    symbol "Pump 1" type=pump state=run value="42 Hz" #p1
    symbol "CDU-02" type=cdu state=alarm value="ΔP high" #cdu1
    symbol "Row A" type=rack #rk
```

| Kind | Writes | Notes |
| --- | --- | --- |
| `symbol "Name"` | `type=pump\|valve\|tank\|chiller\|fan\|generator\|ups\|battery\|breaker\|rack\|cdu\|drycooler`, `state=run\|standby\|alarm\|off`, `value="42 Hz"` | The state is written out under the name, so colour never carries it alone. Give it an `#id`. |
| `pipe "Label"` | `from=id to=id`, `tone=info\|bad\|good\|warn`, flags `flow` (arrows) and `dashed` (return or standby) | Written directly on the screen; takes no space and is drawn beneath the symbols, with right-angle bends. |
| `wire "Label"` | the same as `pipe` | A thinner line, for power. |

Lint (with the kit loaded) warns when `from` or `to` names no element on the screen (`dangling_ref`).

## Use

```js
import { renderMockBlock } from 'wiredown';
import plant from 'wiredown-kit-plant';

renderMockBlock(body, info, { kits: [plant] });
```

From the command line: `wiredown render plant.md --kits wiredown-kit-plant`.
