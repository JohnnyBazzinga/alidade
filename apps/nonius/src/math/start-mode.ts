// Whether the page address asks for the simulator (Req 13.1 as amended 2026-12-01). The same rule
// as Vigia's `start-mode.ts` (Vigia Req 17.1): the first `mode` parameter is `simulator`, before
// any fragment. The two apps do not import each other, so the rule is written in each.

/** Whether the page address asks for the simulator: the first `mode` parameter is `simulator`. */
export function simulatorRequested(address: string): boolean {
  const cut = address.indexOf('#');
  const withoutFragment = cut < 0 ? address : address.slice(0, cut);
  const start = withoutFragment.indexOf('?');
  if (start < 0) return false;
  return new URLSearchParams(withoutFragment.slice(start + 1)).get('mode') === 'simulator';
}
