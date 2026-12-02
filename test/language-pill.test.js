// The header language pill lists exactly the languages this site serves, marks the current one and never redirects by browser language.
import { expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { LANG_OPTIONS, langPicker } from '../src/page.js';

const get = (path, headers = {}) => handle(new Request(`https://fleet.test${path}`, { headers }), {});
const header = async (path, headers) => {
  const html = await (await get(path, headers)).text();
  return html.slice(html.indexOf('<div class="top'), html.indexOf('<main'));
};
const rows = (h) => [...h.matchAll(/<a href="([^"]*)" hreflang="([^"]*)" lang="([^"]*)"( aria-current="true")?>/g)];

test('the pill lists exactly the languages this site serves, English first', () => {
  expect(LANG_OPTIONS.map(([code, name]) => [code, name])).toEqual([
    ['en', 'English'],
    ['nl', 'Nederlands'],
    ['hi', 'हिन्दी'],
  ]);
});

test('the header lists each language once, in order, with hreflang and lang', async () => {
  const h = await header('/', {});
  expect(rows(h).map((r) => r[2])).toEqual(['en', 'nl', 'hi']);
  expect(h).toContain('<summary aria-label="Language">');
  expect(h).toContain('<details class="lang" data-lang-picker>');
});

test('the current language is marked with aria-current and the pill shows its label', async () => {
  const nl = await header('/nl', {});
  expect(nl).toContain('<a href="/nl" hreflang="nl" lang="nl" aria-current="true">');
  expect(rows(nl).filter((r) => r[4]).map((r) => r[2])).toEqual(['nl']);
  expect(nl).toContain('<span>NL</span></summary>');
  const hi = await header('/hi/', {});
  expect(hi).toContain('<span>हिन्दी</span></summary>');
  expect(rows(hi).filter((r) => r[4]).map((r) => r[2])).toEqual(['hi']);
});

test('English from another language points at ?lang=en, the other rows at their home pages', async () => {
  const nl = await header('/nl', {});
  expect(rows(nl).map((r) => [r[2], r[1]])).toEqual([['en', '/?lang=en'], ['nl', '/nl'], ['hi', '/hi/']]);
});

test('no redirect by browser language: Accept-Language and navigator are not used by the pill', async () => {
  expect(langPicker('en')).not.toMatch(/navigator|Accept-Language/);
  const r = await get('/', { 'accept-language': 'nl-NL,nl;q=0.9' });
  expect(r.status).toBeLessThan(300);
  expect(r.headers.get('location')).toBeNull();
});
