// GEL "grasp" guard (local copy, to be ported to flisk-sh/gel once the rules settle).
// Question it answers: can a newcomer read the core of a text once and repeat it back?
// The core is the first sentence. Hard rules block; the 0-100 score is only reported.
//   bun scripts/grasp.mjs          print the report, exit 1 when a hard rule fails
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const LIMITS = { coreWords: 25, description: 240, ui: 280 };

// Hype and filler: they say nothing a newcomer can repeat back.
export const BANNED = [
  'leverage', 'leverages', 'seamless', 'seamlessly', 'robust', 'cutting-edge', 'synergy', 'revolutionary',
  'next-generation', 'powerful', 'utilize', 'utilizes', 'holistic', 'game-changing', 'best-in-class',
  'supercharge', 'effortless', 'effortlessly', 'blazing', 'world-class', 'state-of-the-art', 'paradigm',
];

const BANNED_RE = new RegExp(`(?<![\\w-])(${BANNED.join('|')})(?![\\w-])`, 'gi');

// Drop <tag> spans by scanning, so text is measured the way a reader sees it (not a sanitizer).
function dropTags(s) {
  let out = '';
  let depth = 0;
  for (const ch of s) {
    if (ch === '<') depth++;
    else if (ch === '>' && depth > 0) depth--;
    else if (depth === 0) out += ch;
  }
  return out;
}

const stripMd = (s) =>
  dropTags(s)
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** First sentence of a text: up to the first ". " / "? " / "! " or the end. */
export function core(text) {
  const t = stripMd(String(text));
  const m = t.match(/^(.+?[.!?])(\s|$)/);
  return (m ? m[1] : t).trim();
}

const words = (s) => (s.match(/\S+/g) || []).length;

/** Hard rules for one text. Returns the list of rule failures (empty = passes). */
export function check(text, { kind = 'description', checkCore = true } = {}) {
  const t = stripMd(String(text ?? ''));
  const fails = [];
  if (!t) return ['empty: no text to grasp'];
  const banned = [...new Set((t.match(BANNED_RE) || []).map((w) => w.toLowerCase()))];
  if (banned.length) fails.push(`banned word: ${banned.join(', ')}`);
  const max = kind === 'ui' ? LIMITS.ui : LIMITS.description;
  if (kind !== 'doc' && t.length > max) fails.push(`too long: ${t.length} characters, limit ${max}`);
  if (checkCore) {
    const n = words(core(t));
    if (n > LIMITS.coreWords) fails.push(`core too long: first sentence is ${n} words, limit ${LIMITS.coreWords}`);
  }
  return fails;
}

/** 0-100, for reporting only: 100 for a short core, down as it grows, minus 15 per banned word. */
export function score(text) {
  const t = stripMd(String(text ?? ''));
  if (!t) return 0;
  const over = Math.max(0, words(core(t)) - 15);
  const bad = (t.match(BANNED_RE) || []).length;
  const long = Math.max(0, t.length - LIMITS.description) / 10;
  return Math.max(0, Math.round(100 - over * 4 - bad * 15 - long));
}

/** The first paragraph after the title of a markdown file. */
function firstParagraph(md) {
  const body = md.replace(/^---[\s\S]*?---\n/, '');
  for (const block of body.split(/\n\s*\n/)) {
    const b = block.trim();
    if (b && !b.startsWith('#') && !b.startsWith('|') && !b.startsWith('```')) return b;
  }
  return '';
}

/** Every text a newcomer meets, as { where, text, kind, checkCore }. */
export async function collect(root) {
  const items = [];
  const add = (where, text, opts = {}) => items.push({ where, text, kind: 'description', checkCore: true, ...opts });
  const read = (p) => readFileSync(join(root, p), 'utf8');

  add('package.json description', JSON.parse(read('package.json')).description);

  for (const f of ['README.md', ...readdirSync(join(root, 'docs')).filter((n) => n.endsWith('.md')).map((n) => `docs/${n}`)]) {
    add(`${f} first paragraph`, firstParagraph(read(f)), { kind: 'doc' });
  }

  const { TOOLS } = await import(join(root, 'src/mcp.js'));
  for (const t of TOOLS) {
    add(`mcp tool ${t.name}`, t.description);
    for (const [k, v] of Object.entries(t.inputSchema?.properties || {})) {
      if (v.description) add(`mcp tool ${t.name}.${k}`, v.description, { checkCore: false });
    }
  }

  const { STR } = await import(join(root, 'src/strings.js'));
  for (const [lang, table] of Object.entries(STR)) {
    for (const [k, v] of Object.entries(table)) {
      if (typeof v === 'string') add(`ui ${lang}.${k}`, v, { kind: 'ui', checkCore: false });
    }
  }
  return items;
}

export async function run(root) {
  const items = await collect(root);
  const failures = [];
  for (const it of items) {
    const fails = check(it.text, it);
    if (fails.length) failures.push({ where: it.where, fails, text: stripMd(it.text).slice(0, 80) });
  }
  const scored = items.filter((i) => i.checkCore);
  const avg = scored.length ? Math.round(scored.reduce((a, i) => a + score(i.text), 0) / scored.length) : 0;
  return { checked: items.length, score: avg, failures };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const r = await run(root);
  console.log(`grasp: ${r.checked} texts checked, score ${r.score}/100 (reported only)`);
  for (const f of r.failures) console.log(`  BLOCK ${f.where}: ${f.fails.join('; ')}\n        "${f.text}..."`);
  process.exit(r.failures.length ? 1 : 0);
}
