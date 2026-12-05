import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { fakeD1 } from './d1.js';
import { listPods, podsStartedToday, recordPod, summarize } from '../src/store.js';

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

test('failed starts do not count against podsStartedToday, created pods do', async () => {
  const env = { DB: fakeD1(schema) };
  for (let i = 0; i < 5; i += 1) {
    await recordPod(env, 'alice', 'failed', {
      cpu: 2,
      ram: 4,
      failed: [{ provider: 'daytona', error: 'HTTP 401: unauthorized' }],
    });
  }
  expect(await podsStartedToday(env, 'alice')).toBe(0);

  await recordPod(env, 'alice', 'created', {
    id: 'pod_daytona_abc123',
    provider: 'daytona',
    cpu: 2,
    ram: 4,
    pricePerHour: 0.166,
  });
  expect(await podsStartedToday(env, 'alice')).toBe(1);

  const pods = await listPods(env, 'alice');
  const summary = summarize(pods);
  expect(summary.failedToday).toBe(5);
});
