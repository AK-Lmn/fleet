// Every provider is the same five things: keyHeader, price(size), create, run, stop. Add one by adding ONE file in this folder:
// scripts/gen-providers.mjs finds it, so there is no list to edit here.
import { ALL } from './registry.generated.js';

// The order the first providers were added in, kept so pages list them as before. A new provider goes after these, by name.
const FIRST = ['boat', 'isorun', 'e2b', 'daytona', 'anona', 'getrollouts', 'hopx', 'runloop', 'blaxel', 'vercel', 'sprites', 'morph', 'upstash', 'tensorlake', 'freestyle', 'langsmith', 'paperpod', 'railway', 'fleetpod', 'digitalocean', 'demo'];
const order = [...FIRST.filter((k) => ALL[k]), ...Object.keys(ALL).filter((k) => !FIRST.includes(k))];

// Working: a `working` date in the provider's file. Blocked (cannot be tested yet): see `blocked` in the file. Untested: all the others.
export const PROVIDERS = Object.fromEntries(order.map((k) => [k, ALL[k]]));
