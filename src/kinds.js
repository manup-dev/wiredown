// Kind registry: one row per kind. Attr types: number | number:lo-hi | size | enum:a|b | string | color.
export const BOX = Object.freeze({
  w: 'size', h: 'size', pad: 'number', gap: 'number', grow: 'number',
  align: 'enum:start|center|end|stretch', justify: 'enum:start|center|end|between',
  span: 'number', note: 'string',
});
const TYPES = 'enum:text|password|email|number|search|tel|url';
const TONES = 'enum:good|bad|warn|info';
const BG = 'enum:soft|accent';
// A tr takes one label per cell, up to MAX_CELLS.
export const MAX_CELLS = 12;

const row = (name, group, children, attrs = {}, flags = [], labels = 0) =>
  ({ name, group, children, attrs: Object.freeze({ ...BOX, ...attrs }), flags: Object.freeze(flags), labels });

const rows = [
  row('screen', 'frame', 'any', { motion: 'enum:none|slide|fade|push|sheet|zoom' }, [], 1),
  row('modal', 'frame', 'any', {}, [], 1),
  row('sheet', 'frame', 'any', {}, [], 1),
  row('toast', 'frame', 'any', { tone: TONES }, [], 1),
  row('stack', 'layout', 'any', { bg: BG }),
  row('row', 'layout', 'any', { bg: BG }),
  row('grid', 'layout', 'any', { cols: 'number:1-12', bg: BG }),
  row('card', 'layout', 'any', { tone: TONES }, [], 1),
  row('spacer', 'layout', 'none'),
  row('divider', 'layout', 'none'),
  row('h1', 'text', 'none', {}, ['muted'], 1),
  row('h2', 'text', 'none', {}, ['muted'], 1),
  row('h3', 'text', 'none', {}, ['muted'], 1),
  row('text', 'text', 'none', { tone: TONES }, ['muted'], 1),
  row('link', 'text', 'none', { icon: 'string' }, ['muted', 'back'], 1),
  row('button', 'control', 'none', { icon: 'string' }, ['primary', 'disabled', 'loading', 'selected', 'back'], 1),
  row('input', 'control', 'none', { placeholder: 'string', type: TYPES, error: 'string' }, ['disabled'], 1),
  row('textarea', 'control', 'none', { placeholder: 'string', rows: 'number', error: 'string' }, ['disabled'], 1),
  row('select', 'control', 'none', { placeholder: 'string', options: 'string', error: 'string' }, ['disabled'], 1),
  row('checkbox', 'control', 'none', {}, ['checked', 'disabled'], 1),
  row('radio', 'control', 'none', {}, ['checked', 'selected', 'disabled'], 1),
  row('toggle', 'control', 'none', {}, ['on', 'disabled'], 1),
  row('image', 'media', 'none', { type: 'enum:photo|chart|map|video|illustration|logo|avatar|3d|heatmap|plan|diagram', src: 'string', ratio: 'enum:16:9|4:3|3:2|1:1|9:16|21:9' }, [], 1),
  row('icon', 'media', 'none', { icon: 'string' }, [], 1),
  row('avatar', 'media', 'none', {}, [], 1),
  row('badge', 'media', 'none', { tone: TONES, icon: 'string' }, ['muted'], 1),
  row('list', 'data', ['item']),
  row('item', 'data', 'any', { icon: 'string', tone: TONES }, ['selected', 'muted'], 2),
  row('table', 'data', 'any', { cols: 'string', rows: 'number' }),
  row('tr', 'data', 'none', { tone: TONES }, [], MAX_CELLS),
  row('stat', 'data', 'none', { delta: 'string', tone: TONES, icon: 'string' }, [], 2),
  row('tabs', 'data', ['tab']),
  row('tab', 'data', 'none', { icon: 'string', tone: TONES }, ['selected'], 1),
  row('navbar', 'data', 'any', {}, ['back'], 1),
  row('tabbar', 'data', ['item']),
];

export const KINDS = Object.freeze(Object.fromEntries(rows.map((r) => [r.name, Object.freeze(r)])));
export const hasKind = (name) => Object.prototype.hasOwnProperty.call(KINDS, name);
