import type { Kit, KitElement, KitPaintApi, Op } from './index.js';
export type { Kit, KitKind, KitElement, KitPaintApi } from './index.js';
/**
 * Checks a kit and returns it frozen and branded for the renderers and lint of the same copy of wiredown.
 * Throws a TypeError on a malformed one: id `[a-z][a-z0-9-]{0,23}` (not `wiredown`), 1 to 32 kinds, each a new
 * lowercase word (not a core kind), 0 to 12 labels, attributes typed like the core's (`string`, `number`,
 * `number:lo-hi`, `size`, `enum:a|b`, or `ref`: another element's id on the same screen) and not a box attribute, up to 16 flags, and `size` and `paint` functions.
 */
export function defineKit(spec: {
  id: string; name: string; version: string; license?: string; url?: string;
  kinds: Record<string, {
    labels: number; attrs?: Record<string, string>; flags?: string[]; contract?: string; layer?: 'under';
    size(el: KitElement, w: number): number; hug?(el: KitElement): number; paint(el: KitElement, api: KitPaintApi): Op[];
  }>;
}): Kit;
export function isKit(value: unknown): value is Kit;
export function kitsKey(kits: readonly unknown[]): string;
/** The text to append to AI_CONTRACT for these kits: the @use header and each kind's line. */
export function kitContract(kits: readonly Kit[]): string;
