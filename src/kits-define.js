// wiredown/kits: defineKit checks a host's kit and brands it, so the renderers and lint of the
// same copy of wiredown use it. Kept out of the core entry (src/index.js), like wiredown/icons.
import { brandKit, KIT_ID } from './kits.js';
import { hasKind, MAX_CELLS } from './kinds.js';

export { isKit, kitsKey } from './kits.js';

const bad = (m) => { throw new TypeError(m); };
const text = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
const RESERVED = new Set(['screen', 'variant', 'define', 'unknown']);
const KIND = /^[a-z][a-z0-9-]{1,23}$/;
const ATTR = /^[a-z][a-z0-9-]{0,23}$/;
// `ref`: the id of another element on the same screen (lint checks it; paint reads its box).
const TYPE = /^(string|number|size|ref|number:\d+-\d+|enum:[a-z0-9:.-]+(\|[a-z0-9:.-]+)*)$/;
const BOX = new Set(['w', 'h', 'pad', 'gap', 'grow', 'align', 'justify', 'span', 'note']);

function checkKind(name, k, who) {
  if (!KIND.test(name) || RESERVED.has(name) || hasKind(name)) bad(`${who}: kind ${name.slice(0, 24)} must be a new lowercase word, not a core kind`);
  const w = `${who}, kind ${name}`;
  if (!k || typeof k !== 'object') bad(`${w}: not an object`);
  if (!Number.isInteger(k.labels) || k.labels < 0 || k.labels > MAX_CELLS) bad(`${w}: labels is a whole number from 0 to ${MAX_CELLS}`);
  const attrs = k.attrs || {};
  if (typeof attrs !== 'object' || Array.isArray(attrs)) bad(`${w}: attrs maps names to types`);
  const own = Object.create(null);
  for (const a of Object.keys(attrs)) {
    if (!ATTR.test(a) || BOX.has(a)) bad(`${w}: attribute ${a.slice(0, 24)} must be a lowercase word, not a box attribute`);
    if (typeof attrs[a] !== 'string' || !TYPE.test(attrs[a])) bad(`${w}: attribute ${a} has a bad type`);
    own[a] = attrs[a];
  }
  const flags = k.flags || [];
  if (!Array.isArray(flags) || flags.length > 16 || !flags.every((f) => typeof f === 'string' && ATTR.test(f))) bad(`${w}: flags are up to 16 lowercase words`);
  if (typeof k.size !== 'function' || typeof k.paint !== 'function' || (k.hug !== undefined && typeof k.hug !== 'function')) bad(`${w}: size and paint (and hug, if given) are functions`);
  if (k.contract !== undefined && !text(k.contract, 600)) bad(`${w}: contract is 1 to 600 characters`);
  if (k.layer !== undefined && k.layer !== 'under') bad(`${w}: layer is under, or left out`);
  return Object.freeze({ name, labels: k.labels, attrs: Object.freeze(own), flags: Object.freeze([...flags]), size: k.size, hug: k.hug, paint: k.paint, contract: k.contract, layer: k.layer });
}

/**
 * Checks a kit and returns it frozen and branded. Throws a TypeError on a malformed kit.
 * spec: { id, name, version, license?, url?, kinds: { [kind]: { labels, attrs?, flags?, size, hug?, paint, contract?, layer? } } }.
 * layer 'under': the kind sits directly on a screen, takes no space, gets the whole screen as its box
 * and paints beneath the other elements (lines that join elements, such as pipes).
 */
export function defineKit(spec) {
  const { id, name, version, license, url, kinds } = spec || bad('not a kit object');
  if (typeof id !== 'string' || !KIT_ID.test(id) || id === 'wiredown') bad('kit id must match [a-z][a-z0-9-]{0,23} and not be wiredown');
  const who = `kit "${id}"`;
  if (!text(name, 80) || !text(version, 32) || !/^[\w.+-]+$/.test(version)) bad(`${who}: name and version must be text`);
  if ((license !== undefined && !text(license, 200)) || (url !== undefined && !text(url, 200))) bad(`${who}: license and url must be text`);
  if (!kinds || typeof kinds !== 'object' || Array.isArray(kinds)) bad(`${who}: kinds maps names to kind specs`);
  const names = Object.keys(kinds);
  if (!names.length || names.length > 32) bad(`${who}: 1 to 32 kinds`);
  const own = Object.create(null);
  for (const n of names) own[n] = checkKind(n, kinds[n], who);
  return brandKit(Object.freeze({ id, name, version, license, url, kinds: Object.freeze(own) }));
}

/** The lines to add to AI_CONTRACT for these kits: the @use header and each kind's own sentence. */
export function kitContract(kits) {
  const list = (Array.isArray(kits) ? kits : []).filter((k) => k && k.kinds);
  if (!list.length) return '';
  const rows = [];
  for (const k of list) {
    for (const s of Object.values(k.kinds)) {
      const attrs = Object.keys(s.attrs);
      const bits = [`${s.labels} label${s.labels === 1 ? '' : 's'}`, 'no children'];
      if (attrs.length) bits.push(`attrs ${attrs.join(' ')}`);
      if (s.flags.length) bits.push(`flags ${s.flags.join(' ')}`);
      rows.push(`  ${s.name} (${bits.join('; ')})${s.contract ? `: ${s.contract}` : ''}`);
    }
  }
  return `\nKITS (write @use ${list.map((k) => k.id).join(', ')} in the headers to use these kinds)\n${rows.join('\n')}\n`;
}
