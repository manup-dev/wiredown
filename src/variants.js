// Variants: a deep copy of a screen with `#id` patches applied. Lines indented under a patch are
// new elements: appended to a container, or placed right after a leaf.
import { WM_LIMITS } from './limits.js';
import { err, readParts, applyParts, checkPlacement } from './validate.js';
import { isId, deriveIds, walk } from './ids.js';
import { buildNodes } from './build.js';
import { KINDS } from './kinds.js';

function clone(n, ctx, raw) {
  if (++ctx.count > WM_LIMITS.nodes) {
    err(ctx, raw.line, raw.col, 'limit_nodes', `A block may have at most ${WM_LIMITS.nodes} elements.`);
    ctx.stopped = true;
    return { ...n, attrs: { ...n.attrs }, flags: [...n.flags], labels: [...n.labels], children: [] };
  }
  return { ...n, attrs: { ...n.attrs }, flags: [...n.flags], labels: [...n.labels], children: n.children.map((c) => clone(c, ctx, raw)) };
}

function find(root, id) {
  const stack = [{ node: root, parent: null }];
  while (stack.length) {
    const cur = stack.pop();
    if (cur.node.id === id) return cur;
    for (const c of cur.node.children) stack.push({ node: c, parent: cur.node });
  }
  return null;
}

// The elements written under a patch line, built like any others and put in place.
function addUnder(hit, p, ctx) {
  const into = KINDS[hit.node.kind] && KINDS[hit.node.kind].children !== 'none';
  const holder = into ? hit.node : hit.parent;
  const nodes = [];
  for (const c of p.children) nodes.push(...buildNodes(c, 2, null, ctx));
  for (const n of nodes) {
    checkPlacement(n, holder.kind, ctx);
    walk(n, (m) => {
      if (m.link) ctx.patchLinks.push({ link: m.link, line: m.line, col: m.col });
      if (!m.explicitId) return;
      if (ctx.blockIds && ctx.blockIds.has(m.id)) err(ctx, m.line, m.col, 'duplicate_id', `The id #${m.id} is used twice; ids must be unique.`);
      else if (ctx.blockIds) ctx.blockIds.add(m.id);
    });
  }
  if (into) holder.children.push(...nodes);
  else holder.children.splice(holder.children.indexOf(hit.node) + 1, 0, ...nodes);
  return nodes;
}

// raw: the variant line (tokens already checked by the caller); returns a Screen or null.
export function makeVariant(raw, scr, ctx) {
  const root = clone(scr.root, ctx, raw);
  const t = raw.tokens;
  const id = t[1] && t[1].v;
  const label = t[4] && t[4].t === 'label' ? t[4].v : '';
  const patched = [];
  const added = [];
  root.id = id;
  root.labels = label ? [label] : [];
  for (const p of raw.children) {
    const first = p.tokens[0];
    if (first.t !== 'id' || !isId(first.v)) { err(ctx, p.line, first.col, 'bad_value', 'A patch starts with #id.'); continue; }
    const hit = find(root, first.v);
    if (!hit || hit.node === root) { err(ctx, p.line, first.col, 'variant_target', `No element #${first.v} in ${scr.id}.`); continue; }
    patched.push(first.v);
    const parts = readParts(p.tokens.slice(1), ctx, p.line);
    if (parts.id) err(ctx, p.line, p.col, 'bad_value', 'A patch cannot rename an element.');
    parts.id = null;
    if (parts.link) ctx.patchLinks.push({ link: parts.link, line: p.line, col: first.col });
    const hide = parts.flags.includes('hide');
    parts.flags = parts.flags.filter((f) => f !== 'hide');
    if (parts.labels.length) err(ctx, p.line, p.col, 'bad_value', 'A patch cannot change labels.');
    if (hide) {
      if (p.children.length) err(ctx, p.children[0].line, p.children[0].col, 'bad_value', 'A hidden element cannot take new elements.');
      hit.parent.children = hit.parent.children.filter((c) => c !== hit.node);
      continue;
    }
    applyParts(hit.node, parts, ctx, p.line, p.col);
    if (p.children.length) added.push(...addUnder(hit, p, ctx));
  }
  if (added.length) {
    const used = new Set();
    walk(root, (n) => { if (!added.includes(n)) used.add(n.id); });
    deriveIds({ root: { explicitId: true, children: added } }, used);
  }
  // patched: the element ids this variant's patch lines name (mockTree's `referenced`).
  // added: every element the variant's own lines wrote (they are named in the variant, not its base)
  const own = new Set();
  for (const n of added) walk(n, (m) => own.add(m));
  return { id, label, root, variantOf: scr.id, line: raw.line, patched, added: own };
}
