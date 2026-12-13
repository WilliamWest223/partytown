export const DEFAULT_REDIRECT_PATH = "/dashboard";

/**
 * Returns `next` only if it is a same-origin relative path: it must start with
 * a single "/" and not "//" or "/\" (both are treated as protocol-relative by
 * browsers), and contain no control characters or backslashes (browsers strip
 * tabs/newlines and treat "\" as "/", which can turn "/\t/evil" into "//evil").
 * Anything else falls back to DEFAULT_REDIRECT_PATH.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return DEFAULT_REDIRECT_PATH;
  if (next.startsWith("//") || next.startsWith("/\\")) return DEFAULT_REDIRECT_PATH;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return DEFAULT_REDIRECT_PATH;
  return next;
}
