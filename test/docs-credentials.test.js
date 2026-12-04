import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { docsPage, skillMd } from '../src/docs.js';

const ORIGIN = 'https://fleet.flisk.si';

describe('provider credential shapes in docs and SKILL.md', () => {
  test('SKILL.md shows fleetpod and Railway credential shapes instead of generic API key wording', () => {
    const md = skillMd(ORIGIN);
    const fleetpodLine = md.split('\n').find((l) => l.includes('`X-Fleetpod-Key`'));
    const railwayLine = md.split('\n').find((l) => l.includes('`X-Railway-Key`'));
    expect(fleetpodLine).toContain('token@https://your-fleetd-address');
    expect(fleetpodLine).not.toContain('API key');
    expect(railwayLine).toContain('Project token');
    expect(railwayLine).not.toContain('API key');
  });

  test('/docs header table shows the same fleetpod and Railway shapes', () => {
    const html = docsPage(ORIGIN, (_title, body) => body);
    expect(html).toContain('your Fleet pod key: token@https://your-fleetd-address');
    expect(html).toContain('your Railway Sandboxes key: Project token');
  });

  test('colon-joined providers, plain single-key providers and X-Demo-Key stay unchanged', () => {
    const md = skillMd(ORIGIN);
    expect(md).toContain('`X-Daytona-Key`: your Daytona API key');
    expect(md).toContain('`X-Blaxel-Key`: your Blaxel credentials in one value, the parts joined with colons: Workspace : API key');
    expect(md).toContain('`X-Vercel-Key`: your Vercel credentials in one value, the parts joined with colons: Access token : Project ID : [Team ID] (square brackets are optional)');
    expect(md).toContain('`X-Boat-Key`: your boat credentials in one value, the parts joined with colons: API key : [Organization] (square brackets are optional)');
    expect(md).toContain('`X-Demo-Key`: any value: a simulated pod, no provider account');
  });

  test('README notes fleetpod and Railway alongside multi-part keys', () => {
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    const line = readme.split('\n').find((l) => l.includes('Most providers need one API key.'));
    expect(line).toContain('token@https://your-fleetd-address');
    expect(line.toLowerCase()).toContain('project token');
    expect(line).toContain('Railway');
  });
});
