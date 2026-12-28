const PROBE_ORIGIN = 'http://internal.invalid';

/**
 * Accepts a post-login `next` target only if it stays on this site.
 * Parses it the way the browser will, so inputs such as "/\t/evil.com"
 * (tabs are stripped by URL parsing) cannot escape to another origin.
 */
export function safeNextPath(raw: string | null | undefined, fallback = '/planner'): string {
  if (!raw || !raw.startsWith('/')) return fallback;
  try {
    const url = new URL(raw, PROBE_ORIGIN);
    if (url.origin !== PROBE_ORIGIN || url.pathname.startsWith('//')) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
