// Whether the page address asks for the simulator (Req 18.13, 2026-12-01): the first `mode`
// parameter of the query is `simulator`, before any fragment. The rule of both applications' own
// `start-mode.ts`; the Playground cannot import from an application.

export function simulatorRequested(address: string): boolean {
  const cut = address.indexOf('#');
  const withoutFragment = cut < 0 ? address : address.slice(0, cut);
  const start = withoutFragment.indexOf('?');
  if (start < 0) return false;
  return new URLSearchParams(withoutFragment.slice(start + 1)).get('mode') === 'simulator';
}
