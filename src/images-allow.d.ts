/** An image policy for the `images` option: maps a block's src to the URL to draw, or null. */
export type ImagePolicy = (src: string) => string | null;

/**
 * Allows https images under these prefixes (each an origin and path ending in "/").
 * `data: true` also allows small data:image/png|jpeg|webp|gif;base64 URIs written in a block.
 * Throws a TypeError on a bad prefix.
 */
export function allowImages(prefixes: readonly string[], options?: { data?: boolean }): ImagePolicy;

/** The URL in a form safe to draw (https or a data:image URI, scheme and host lowercased), or null. */
export function safeImageUrl(url: unknown): string | null;
