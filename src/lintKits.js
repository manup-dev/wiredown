// Lint for kit elements (kits.js): a kit the block uses but the host did not load (a warning,
// said once), and, for loaded kits, each element's kind, labels, attributes, flags and children
// checked against its kit's spec as the parser checks core kinds.
import { wmError } from './limits.js';
import { checkValue } from './validate.js';
import { BOX } from './kinds.js';
import { kitKind } from './kits.js';
import { isId } from './ids.js';

const problem = (n, code, msg, severity = 'error') => ({ ...wmError(n.line, n.col, code, msg), severity });

// ids: the element ids of the element's screen; onScreen: it is a screen's direct child.
function checkElement(n, spec, ids, onScreen) {
  const out = [];
  const k = n.typed;
  if (spec.layer === 'under' && !onScreen) out.push(problem(n, 'bad_value', `${k} goes directly on a screen.`));
  if (n.labels.length > spec.labels) out.push(problem(n, 'bad_value', `${k} takes ${spec.labels} label${spec.labels === 1 ? '' : 's'}.`));
  for (const [a, v] of Object.entries(n.attrs)) {
    const type = Object.prototype.hasOwnProperty.call(spec.attrs, a) ? spec.attrs[a] : BOX[a];
    if (!type) out.push(problem(n, 'unknown_attr', `${k} has no attribute ${a}.`));
    else if (type === 'ref') { if (!isId(v) || !ids.has(v)) out.push(problem(n, 'dangling_ref', `${a}=${String(v).slice(0, 40)}: there is no element #${String(v).slice(0, 40)} on this screen.`, 'warning')); }
    else if (!checkValue(type, v)) out.push(problem(n, 'bad_value', `${a}=${String(v).slice(0, 40)} is not a valid value for ${k}.`));
  }
  for (const f of n.flags) if (!spec.flags.includes(f)) out.push(problem(n, 'unknown_attr', `${k} has no flag ${f}.`));
  if (n.children.length) out.push(problem(n, 'bad_value', `${k} cannot have children.`));
  return out;
}

/** kits: the host's loaded kits. */
export function kitProblems(mock, kits) {
  if (!Array.isArray(mock.use)) return [];
  const out = [];
  const missing = mock.use.filter((id) => !kits.some((k) => k.id === id));
  for (const id of missing) {
    out.push({ ...wmError(mock.useAt.line, mock.useAt.col, 'kit_missing', `This block uses the "${id}" kit, which is not loaded here. Its elements draw as placeholders.`), severity: 'warning' });
  }
  const seen = new Set(); // variants repeat nodes
  for (const s of mock.screens) {
    const ids = new Set();
    const all = [[s.root, null]];
    for (let i = 0; i < all.length; i++) { ids.add(all[i][0].id); for (const c of all[i][0].children) all.push([c, all[i][0]]); }
    for (const [n, parent] of all) {
      const key = `${n.line}:${n.col}`;
      if (!n.kit || seen.has(key) || out.length >= 50) continue;
      seen.add(key);
      const spec = kitKind(n, kits, mock.use);
      if (spec) out.push(...checkElement(n, spec, ids, parent === s.root));
      else if (!missing.length) out.push(problem(n, 'unknown_kind', `${String(n.typed).slice(0, 40)} is not a core kind or a kind of ${mock.use.join(', ')}.`));
    }
  }
  return out;
}
