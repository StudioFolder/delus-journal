// One-off corrections (29 Nov 2026), so the CMS matches the site:
// - Type → Conversation for the two interviews of Issue 00
// - Place → In the text for figure B of Embroidered Waterscapes
// - the Imprint's heading Editors → Founding Editors
// - Issue 02's abstract: the editors' text (the CMS had another text in it)
//
//   cd studio
//   npx sanity exec seed/fix-2026-11-29.mjs --with-user-token -- [--dry-run]
import {readFileSync} from 'node:fs';
import {getCliClient} from 'sanity/cli';

// RETIRED (29 Nov 2026): the site reads its contents from the CMS, and the
// site's own data, which this script writes from, is an old copy — it
// could put old texts back over work done in the Studio. It runs only
// with --anyway (see README.md).
if (!process.argv.includes('--anyway')) {
  console.error('Retired: the CMS is the source of the contents now (see seed/README.md). Add --anyway to run it all the same.');
  process.exit(1);
}

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'});
const seed = Object.fromEntries(
  readFileSync(new URL('issues.ndjson', import.meta.url), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l))
    .map((d) => [d._id, d])
);

const tx = client.transaction();
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

// The interviews
const i0 = await client.getDocument('issue-00-delus');
for (const start of ['speculative-ecologies', 'feminist-responses']) {
  const c = i0.contributions.find((x) => x.slug?.current.startsWith(start));
  if (!c) throw new Error(`Issue 00: no contribution ${start}…`);
  say(`Issue 00 · ${c.slug.current}: Type ${c.kind} → conversation`);
  tx.patch(i0._id, (p) => p.set({[`contributions[_key=="${c._key}"].kind`]: 'conversation'}));
}

// Figure B of Embroidered Waterscapes
const i1 = await client.getDocument('issue-01-chasing-water');
const e = i1.contributions.find((x) => x.slug?.current.startsWith('embroidered-waterscapes'));
const b = e?.text?.find((x) => x._type === 'figure' && x.label === 'B');
if (!b) throw new Error('Embroidered Waterscapes: no figure B');
say(`Issue 01 · ${e.slug.current} · figure B: Place ${b.place ?? 'unset'} → text`);
tx.patch(i1._id, (p) => p.set({[`contributions[_key=="${e._key}"].text[_key=="${b._key}"].place`]: 'text'}));

// The Imprint
const imprint = await client.getDocument('imprint');
const h = imprint.text.find((x) => x.style === 'h3' && x.children?.map((s) => s.text).join('') === 'Editors');
if (h) {
  say('Imprint: heading Editors → Founding Editors');
  tx.patch('imprint', (p) =>
    p.set({[`text[_key=="${h._key}"].children`]: [{_type: 'span', _key: `${h._key}s0`, text: 'Founding Editors', marks: []}]})
  );
} else say('Imprint: no heading "Editors" (already changed?)');

// Issue 02's abstract
const a = seed['issue-02-season-creep'].abstract;
say(`Issue 02: abstract → "${a[0].children.map((s) => s.text).join('').slice(0, 60)}…"`);
tx.patch('issue-02-season-creep', (p) => p.set({abstract: a}));

if (!dry) {
  await tx.commit({autoGenerateArrayKeys: false});
  console.log('Done.');
}
