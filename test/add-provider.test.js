import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ADD_PROVIDER_STEPS, addProviderGuide, scaffold } from '../src/add-provider.js';
import { handleMcp } from '../src/mcp.js';

const call = (args, ctx) => handleMcp({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'provider_add', arguments: args } }, {}, {}, ctx);

describe('add a provider', () => {
  test('the README lists every step, in order', () => {
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    let at = -1;
    for (const [i, s] of ADD_PROVIDER_STEPS.entries()) {
      const next = readme.indexOf(`${i + 1}. ${s}`);
      expect(next).toBeGreaterThan(at);
      at = next;
    }
  });
  test('an E2B-compatible scaffold wraps the E2B adapter and is valid JavaScript', () => {
    const s = scaffold({ id: 'acme', domain: 'acme.dev', label: 'Acme', regions: ['US', 'EU'] });
    expect(s.file).toBe('src/providers/acme.js');
    expect(s.source).toContain("e2bLike('acme.dev'");
    expect(s.source).toContain("keyHeader: 'X-Acme-Key'");
    expect(s.source).toContain('regions: ["US","EU"]');
    expect(s.source).toContain('working: undefined');
    new Bun.Transpiler({ loader: 'js' }).transformSync(s.source);
  });
  test('a custom scaffold is valid JavaScript and never claims to be working', () => {
    const s = scaffold({ id: 'acme', kind: 'custom', regions: ['CH'] });
    expect(s.source).toContain('working: undefined');
    new Bun.Transpiler({ loader: 'js' }).transformSync(s.source);
  });
  test('bad ids, domains and kinds are refused', () => {
    expect(scaffold({ id: 'Bad Id', domain: 'a.dev', regions: ['US'] }).error).toContain('id');
    expect(scaffold({ id: 'acme', domain: 'https://acme.dev/x', regions: ['US'] }).error).toContain('domain');
    expect(scaffold({ id: 'acme', kind: 'x', regions: ['US'] }).error).toContain('kind');
    expect(scaffold({ id: 'acme', domain: "a.dev'; process.exit(); '", label: "x'", regions: ['US'] }).error).toContain('domain');
  });
  test('regions are required and checked', () => {
    for (const regions of [undefined, [], ['mars'], 'US']) expect(scaffold({ id: 'acme', domain: 'acme.dev', regions }).error).toContain('regions');
    expect(scaffold({ id: 'acme', domain: 'acme.dev', regions: ['CH', 'Asia'] }).source).toContain('regions: ["CH","Asia"]');
  });
  test('every provider names where it runs, except the ones that have not yet (that list only shrinks)', async () => {
    const { PROVIDERS } = await import('../src/providers/index.js');
    const UNSET = ['anona', 'sprites', 'morph', 'paperpod', 'fleetpod'];
    const empty = Object.entries(PROVIDERS).filter(([, p]) => !p.demo && !(p.facts?.regions || []).length).map(([k]) => k).sort();
    expect(empty).toEqual([...UNSET].sort());
  });
  test('without an id the tool returns only the steps', () => {
    const g = addProviderGuide({});
    expect(g.steps).toEqual(ADD_PROVIDER_STEPS);
    expect(g.scaffold).toBeUndefined();
  });
  test('the MCP tool answers a read-only key and reports a bad id as an error', async () => {
    const ok = await call({ id: 'acme', domain: 'acme.dev', regions: ['US'] }, { scope: 'read' });
    expect(ok.result.isError).toBe(false);
    expect(JSON.parse(ok.result.content[0].text).scaffold.file).toBe('src/providers/acme.js');
    const bad = await call({ id: 'A', regions: ['US'] });
    expect(bad.result.isError).toBe(true);
  });
});
