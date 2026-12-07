// One-off (7 Dec 2026, Marco): two names spelled right everywhere in the
// CMS — "Tom Avermate" → "Tom Avermaete", "Milica Topalovic" → "Milica
// Topalović" (the Support page's sponsors, the LUS Talks news item, and
// anything else, drafts included). Changes only text holding the wrong
// spelling; prints every change.
//
//   cd studio
//   npx sanity exec seed/names-2026-12-07.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

const FIXES = [
  [/\bTom Avermate\b/g, 'Tom Avermaete'],
  [/\bMilica Topalovic\b/g, 'Milica Topalović']
];
const wrong = (s) => FIXES.some(([re]) => (re.lastIndex = 0, re.test(s)));
const fix = (s) => FIXES.reduce((t, [re, right]) => t.replace(re, right), s);

// Every string holding a wrong spelling, with its path for a patch
// (array items by their _key where they have one)
function walk(value, path, found) {
  if (typeof value === 'string') {
    if (wrong(value)) found.push([path, value]);
  } else if (Array.isArray(value)) {
    value.forEach((item, i) =>
      walk(item, `${path}[${item && typeof item === 'object' && item._key ? `_key=="${item._key}"` : i}]`, found)
    );
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('_')) continue;
      walk(v, path ? `${path}.${k}` : k, found);
    }
  }
  return found;
}

const docs = await client.fetch(
  `*[!(_id in path("_.**")) && !(_type match "sanity.*") && !(_type match "system.*")]`
);
let changes = 0;
for (const doc of docs) {
  const found = walk(doc, '', []);
  if (!found.length) continue;
  const set = Object.fromEntries(found.map(([path, text]) => [path, fix(text)]));
  for (const [path, text] of found) say(`${doc._id} (${doc._type}) ${path}: “${text}” → “${fix(text)}”`);
  changes += found.length;
  if (!dry) await client.patch(doc._id).set(set).commit();
}
say(changes ? `${changes} change(s)${dry ? '' : ' made'}.` : 'Nothing to change.');
