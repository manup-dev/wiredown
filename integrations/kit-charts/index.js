// wiredown-kit-charts: the `chart` kind (line, area, bar, sparkline, heat grid) as a wiredown kit.
// Load it as `opts.kits` (or `--kits wiredown-kit-charts`) and write `@use charts` in a block.
import { defineKit } from 'wiredown/kits';
import { chart } from './chart.js';

export default defineKit({
  id: 'charts',
  name: 'Charts',
  version: '0.1.0',
  license: 'MIT',
  url: 'https://github.com/manup-dev/wiredown/tree/main/integrations/kit-charts',
  kinds: { chart },
});
