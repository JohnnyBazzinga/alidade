import { describe, expect, it } from 'vitest';
import { SIZES, SYSTEM_MONO } from './index';
// The page wears Mira, in hex (the author's design of 2026-11-28): the components write roles (Req
// 22.2), a static page cannot.
import { mira } from './components/theme/themes';
const COLOURS = mira.colours;

// The landing page of the published site, `site/index.html` at the repository root: one static
// page, inline CSS, no script and no request (its two fonts are carried in it as data). It uses
// this package's Mira palette and font stacks so that it matches the apps, which is why its test
// lives here. The README keeps `docs/skeleton.svg`; the page shows the skeleton as a card.

const PAGE = Object.values(
  import.meta.glob<string>('../../../site/index.html', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)[0];
const DIAGRAM = Object.values(
  import.meta.glob<string>('../../../docs/skeleton.svg', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)[0];

const GITHUB = 'https://github.com/JohnnyBazzinga/alidade';

/** The `href` of every anchor, in document order. */
function hrefs(html: string): string[] {
  return [...html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)].map((m) => m[1] ?? '');
}

/** Quotes unified (Prettier writes single ones), whitespace collapsed to single spaces, and none next to a tag bracket or a comma. */
function squash(text: string): string {
  return text
    .replace(/'/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/ ?([<>,]) ?/g, '$1');
}

/** The text of the page with tags removed and whitespace collapsed. */
function textOf(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

describe('site/index.html', () => {
  const html = PAGE ?? '';

  it('exists and is a page', () => {
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<title>Alidade</title>');
    expect(html).toContain('name="viewport" content="width=device-width, initial-scale=1"');
  });

  it('has no script, no frame, no form and no event handler', () => {
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/<(iframe|object|embed|form|link|base)\b/i);
    expect(html).not.toMatch(/\son[a-z]+\s*=/i);
    expect(html).not.toMatch(/javascript:/i);
  });

  it('makes no request: no src, no import, no url() but a font carried as data, and no address but the repository link', () => {
    expect(html).not.toMatch(/\ssrc\s*=/i);
    expect(html).not.toMatch(/@import/i);
    // A url() is one of the two fonts carried as data, or a gradient of the page's own drawings.
    const urls = html.match(/url\([^)]{0,40}/gi) ?? [];
    expect(urls.filter((u) => u.startsWith('url(data:font/woff2;base64,'))).toHaveLength(2);
    for (const u of urls) expect(/^url\((?:data:font\/woff2;base64,|#)/.test(u), u).toBe(true);
    expect(html).not.toMatch(/\sxlink:href|<use\b|<image\b/i);
    // The fonts' data is not an address: it is left out of the scan.
    const plain = html.replace(/url\(data:[^)]*\)/g, 'url()');
    const addresses = plain.match(/(?:https?:)?\/\/[^\s"'<>)]+/g) ?? [];
    // The SVG's own namespace is an identifier, not a request.
    const requests = addresses.filter((a) => a !== 'http://www.w3.org/2000/svg');
    expect(requests).toStrictEqual([GITHUB]);
  });

  it('has the links of the two cards and the two tiles, every one relative but the repository, and none from the root', () => {
    // Req 22.19 (c): each card holds its simulator link and its phone link; the laptop line repeats Vigia's.
    const all = hrefs(html);
    expect([...all].sort()).toStrictEqual(
      [
        GITHUB,
        'nonius/',
        'nonius/?mode=simulator',
        'playground/',
        'vigia/',
        'vigia/?mode=simulator',
        'vigia/?mode=simulator',
      ].sort(),
    );
    for (const href of all) {
      if (href === GITHUB) continue;
      expect(href, href).not.toMatch(/^(?:[a-z]+:|\/)/i);
    }
  });

  /** The markup of one app's card: from its opening tag to the first closing `</div>` (a card holds no other div). */
  const card = (app: string) => {
    const start = html.indexOf(`data-app="${app}"`);
    expect(start, app).toBeGreaterThan(0);
    return html.slice(start, html.indexOf('</div>', start));
  };

  it('names the two apps in the two cards, each with a simulator link and a phone link (Req 22.19 (c))', () => {
    for (const [app, sentence] of [
      ['vigia', "Vigia Locate smoke from several phones' sightings."],
      ['nonius', 'Nonius Find your position from the Sun.'],
    ] as const) {
      const markup = card(app);
      expect(textOf(markup), app).toContain(`${sentence} Try the simulator Open on a phone`);
      expect(hrefs(markup), app).toStrictEqual([`${app}/?mode=simulator`, `${app}/`]);
      // Two links in one card: the card itself is no longer a link.
      expect(markup.indexOf('<a'), app).toBeGreaterThan(markup.indexOf('</svg>'));
    }
  });

  it('makes the simulator the primary link on a fine pointer and the phone link on a coarse one, by CSS alone (Req 22.19 (c))', () => {
    const style = /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '';
    const block = (query: string) => {
      const start = style.indexOf(query);
      expect(start, query).toBeGreaterThan(0);
      let depth = 0;
      for (let i = style.indexOf('{', start); i < style.length; i++) {
        if (style[i] === '{') depth++;
        if (style[i] === '}' && --depth === 0) return style.slice(start, i + 1);
      }
      return '';
    };
    const fine = block('@media (pointer: fine)');
    const coarse = block('@media not all and (pointer: fine)');
    expect(fine).toMatch(/\.go-sim\s*\{[^}]*order:\s*1/);
    expect(fine).toMatch(/\.go-phone\s*\{[^}]*order:\s*2/);
    expect(coarse).toMatch(/\.go-phone\s*\{[^}]*order:\s*1/);
    expect(coarse).toMatch(/\.go-sim\s*\{[^}]*order:\s*2/);
    // The primary one is the yellow pill in each case.
    expect(fine).toMatch(/\.go-sim\s*\{[^}]*background:\s*#ffd400/i);
    expect(coarse).toMatch(/\.go-phone\s*\{[^}]*background:\s*#ffd400/i);
  });

  // 2026-12-01 (judges' list, p95): on a phone the "Open on a phone" pill had no side padding, so in
  // a card about 170 px wide the text wrapped and touched the pill's left edge.
  it('gives both primary pills side padding and centred text', () => {
    const style = /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '';
    const pill = (selector: string): string => {
      const match = new RegExp(`${selector}\\s*\\{([^}]*background:\\s*#ffd400[^}]*)\\}`, 'i').exec(
        style,
      );
      expect(match, selector).not.toBeNull();
      return match?.[1] ?? '';
    };
    for (const selector of ['\\.go-sim', '\\.go-phone']) {
      const rules = pill(selector);
      const padding = /padding:\s*0\s+(\d+)px/.exec(rules);
      expect(padding, selector).not.toBeNull();
      expect(Number(padding?.[1]), selector).toBeGreaterThanOrEqual(12);
    }
    // One place for the centring: the shared .go rule.
    expect(style).toMatch(/\.go\s*\{[^}]*text-align:\s*center/);
  });

  it('says how to try each on a laptop, and the two honest lines', () => {
    const text = textOf(html);
    expect(text).toContain('vigia/?mode=simulator');
    expect(text).toMatch(/choose Simulator/i);
    expect(text).toContain('Every scene in the simulators is made up.');
    expect(text).toContain('Neither app calls or notifies anyone.');
  });

  it('carries the referrer policy of the apps', () => {
    expect(html).toContain('<meta name="referrer" content="strict-origin" />');
  });

  it('shows the skeleton: what Core, Sensors and UI hold, the way imports point, what each app adds', () => {
    const text = textOf(html);
    expect(text).toContain('Core angles geodesy solver ellipse');
    expect(text).toContain('Sensors orientation GPS declination simulator');
    expect(text).toContain('UI camera reticle map ellipse simulator');
    expect(text).toContain('Imports point one way: apps ui sensors core');
    expect(text).toContain("Uses Core's bearing model; adds sharing and incidents.");
    expect(text).toContain('Adds Sun altitude model and calibration.');
    expect(text).toContain('one unknown smoke');
    expect(text).toContain('one unknown observer');
    expect(text).toContain('The same solver, the same 95 % ellipse');
  });

  it('uses the palette and the numeric font stack of @alidade/ui, and no other colour', () => {
    const style = /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '';
    expect(style).not.toBe('');
    // The page applies no theme, so it writes the system's monospace that the stack falls back to.
    expect(squash(style)).toContain(squash(SYSTEM_MONO));
    const allowed = new Set(Object.values(COLOURS).map((c) => c.toLowerCase()));
    const used = (style.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).map((c) => c.toLowerCase());
    expect(used.length).toBeGreaterThan(3);
    for (const colour of used) expect(allowed.has(colour), colour).toBe(true);
    expect(style).toMatch(new RegExp(`background:\\s*${COLOURS.bg}`, 'i'));
  });

  it('reads from 320 to 1280 px: fluid width, wrapping text, no fixed width above 320 px', () => {
    const style = /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '';
    expect(style).toMatch(/max-width:\s*\d+px/);
    expect(style).toMatch(/svg\s*\{[^}]*max-width:\s*100%[^}]*height:\s*auto/);
    expect(style).toMatch(/overflow-wrap:\s*anywhere/);
    for (const m of style.matchAll(/(?<![-\w])(?:min-)?width:\s*(\d+)px/g))
      expect(Number(m[1]), m[0]).toBeLessThanOrEqual(320);
    // Body text at least 16 px; the large links' height at least the skeleton's touch target.
    expect(style).toMatch(/font-size:\s*(?:1[6-9]|[2-9]\d)px/);
    expect(style).toContain(`min-height: ${SIZES.touchPx}px`);
  });

  it('has no line of the diagram wider than its box, with a margin of 12 px', () => {
    const svg = DIAGRAM ?? '';
    const rects = [
      ...svg.matchAll(
        /<rect\s+x="([\d.]+)"\s+y="([\d.]+)"\s+width="([\d.]+)"\s+height="([\d.]+)"/g,
      ),
    ].map((m) => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]), h: Number(m[4]) }));
    const lines = [...svg.matchAll(/<text\s+([^>]*)>([^<]*)<\/text>/g)].map((m) => {
      const attrs = m[1] ?? '';
      const num = (name: string): number =>
        Number(new RegExp(`\\b${name}="([\\d.]+)"`).exec(attrs)?.[1]);
      return {
        x: num('x'),
        y: num('y'),
        size: num('font-size'),
        middle: /text-anchor="middle"/.test(attrs),
        text: m[2] ?? '',
      };
    });
    expect(lines.length).toBeGreaterThan(15);
    const MARGIN_PX = 12;
    for (const line of lines) {
      expect(Number.isFinite(line.size), line.text).toBe(true);
      // A monospace glyph is about 0.6 em wide, the bold ones too.
      const widthPx = line.text.length * line.size * 0.6;
      const left = line.middle ? line.x - widthPx / 2 : line.x;
      const right = left + widthPx;
      const boxes = rects
        .filter((r) => line.x >= r.x && line.x <= r.x + r.w && line.y > r.y && line.y < r.y + r.h)
        .sort((a, b) => a.w * a.h - b.w * b.h);
      const box = boxes[0];
      expect(box, line.text).toBeDefined();
      if (!box) continue;
      expect(right, line.text).toBeLessThanOrEqual(box.x + box.w - MARGIN_PX);
      expect(left, line.text).toBeGreaterThanOrEqual(box.x + MARGIN_PX);
      expect(line.y, line.text).toBeLessThanOrEqual(box.y + box.h - 6);
    }
  });

  it('says what each app adds, and what the bearing model is', () => {
    const svg = DIAGRAM ?? '';
    expect(svg).not.toContain('adds: the bearing model');
    expect(svg).toContain("uses Core's bearing model;");
    expect(svg).toContain('adds sharing and incidents');
    expect(svg).toContain('adds Sun altitude model');
    expect(svg).toContain('and calibration');
    expect(svg).toContain('→ one unknown smoke');
    expect(svg).toContain('→ one unknown observer');
  });
});
