// Found by one haiku agent per button on 2026-12-01: a hidden "Connect with extension" button showed anyway, the pricing
// page printed "Infinity×" next to a free provider, and copy buttons did nothing when the browser refused the clipboard.
import { describe, expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { PROVIDERS } from '../src/providers/index.js';

const get = async (path) => (await handle(new Request(`https://fleet.test${path}`), {}, { providers: PROVIDERS })).text();

describe('buttons', () => {
  test('the hidden attribute wins over the button style, on every page that uses it', async () => {
    for (const path of ['/', '/docs', '/pricing']) expect(await get(path)).toContain('[hidden]{display:none!important}');
  });
  test('the pricing page never divides by a free cheapest price', async () => {
    const html = await get('/pricing');
    expect(html).toContain("(best.v>0?(r.v/best.v).toFixed(1)+'×':'')");
    expect(html).not.toContain("(r.v/best.v).toFixed(1)+'×'</span>");
  });
  test('every copy button says Copy failed when the clipboard refuses', async () => {
    for (const path of ['/', '/docs']) expect(await get(path)).toContain('Copy failed');
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('../src/console.js', import.meta.url), 'utf8');
    expect(src.match(/navigator\.clipboard\.writeText/g).length).toBe(src.match(/Copy failed/g).length);
  });
});
