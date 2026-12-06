// wiredown-kit-plant: equipment symbols, pipes and wires as a wiredown kit.
// Load it as `opts.kits` (or `--kits wiredown-kit-plant`) and write `@use plant` in a block.
import { defineKit } from 'wiredown/kits';
import { symbol, pipe, wire } from './plant.js';

export default defineKit({
  id: 'plant',
  name: 'Plant',
  version: '0.1.0',
  license: 'MIT',
  url: 'https://github.com/manup-dev/wiredown/tree/main/integrations/kit-plant',
  kinds: { symbol, pipe, wire },
});
