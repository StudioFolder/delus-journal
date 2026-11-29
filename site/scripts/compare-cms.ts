// Compares the site's own data (fixtures.ts) with the same contents read
// from the CMS (cms.server.ts): every difference, by where it is.
//   node scripts/compare-cms.ts
import {local} from '../src/lib/data/fixtures.ts';
import {cms} from '../src/lib/data/cms.server.ts';

if (!cms) throw new Error('No contents from the CMS: run node scripts/content.mjs first');

// The same thing written two ways counts as the same: a string or a list
// of one string; an empty field or none
const norm = (v: unknown): unknown => {
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) {
    const a = v.map(norm);
    return a.length === 1 && typeof a[0] === 'string' ? a[0] : a.length ? a : undefined;
  }
  if (v && typeof v === 'object') {
    const o = Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, norm(x)]).filter(([, x]) => x !== undefined && x !== '' && x !== false)
    );
    return Object.keys(o).length ? o : undefined;
  }
  return v;
};
const words = (v: unknown): string =>
  typeof v === 'string' ? v : Array.isArray(v) ? v.map(words).join('') : v && typeof v === 'object' ? Object.values(v).map(words).join('') : String(v ?? '');
let n = 0;
function diff(a: unknown, b: unknown, path: string) {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.forEach((x, i) => diff(x, b[i], `${path}[${i}]`));
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff((a as any)[k], (b as any)[k], `${path}.${k}`);
    return;
  }
  n++;
  const [x, y] = [words(a), words(b)];
  if (x === y && x) return console.log(`${path}: same words, other form (italics, links, notes)`);
  if (a === undefined || b === undefined) return console.log(`${path}: ${a === undefined ? 'only in the CMS' : 'not in the CMS'} — ${JSON.stringify(a ?? b).slice(0, 90)}`);
  let i = 0;
  while (x[i] === y[i]) i++;
  const cut = (s: string) => JSON.stringify(s.slice(Math.max(0, i - 25), i + 35));
  console.log(`${path}: site ${cut(x)} · CMS ${cut(y)}${Array.isArray(a) && Array.isArray(b) ? ` (${a.length} → ${b.length} items)` : ''}`);
}

const pick = (list: any[], key: string) => Object.fromEntries(list.map((x) => [x[key], x]));
diff(norm(local.issues), norm(cms.issues), 'issues');
diff(norm(pick(local.people, 'slug')), norm(pick(cms.people, 'slug')), 'people');
diff(norm(pick(local.posts, 'slug')), norm(pick(cms.posts, 'slug')), 'news');
diff(norm(local.about), norm(cms.about), 'about');
diff(norm(pick(local.legal, 'slug')), norm(pick(cms.legal, 'slug')), 'legal');
diff(norm(local.home), norm(cms.home), 'home');
diff(local.tagline, cms.tagline, 'tagline');
console.log(`\n${n} difference(s)`);
