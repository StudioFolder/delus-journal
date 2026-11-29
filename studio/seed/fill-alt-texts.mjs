// Fills the empty Alternative text fields of the issues' images (29 Nov
// 2026): the covers of the issues and every figure of their texts, 116
// images. The texts are in seed/alt-texts.json, each under the id of its
// image file — so an image gets its text wherever it is used in an issue
// (a figure, and the Cover image of a piece that uses the same file).
//
// Only an empty field is filled: a text written in the Studio is never
// replaced, so the script can be run again. Unpublished changes (drafts)
// get the texts too, so publishing them doesn't lose any.
//
//   cd studio
//   npx sanity exec seed/fill-alt-texts.mjs --with-user-token -- --dry-run
//   npx sanity exec seed/fill-alt-texts.mjs --with-user-token
//
// --dry-run: only says what it would do.
import {readFileSync} from 'node:fs';
import {getCliClient} from 'sanity/cli';
import {plan} from './alt-plan.mjs';

const dry = process.argv.includes('--dry-run');
const alts = JSON.parse(readFileSync(new URL('alt-texts.json', import.meta.url), 'utf8'));
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
// (raw: the published documents and their drafts)
const docs = await client.fetch('*[_type == "issue"] | order(_id)');
const tx = client.transaction();
let total = 0;
for (const doc of docs) {
  const {set, kept, unknown} = plan(doc, alts);
  console.log(`${dry ? '(dry run) ' : ''}${doc._id}: ${set.length} to fill, ${kept.length} already written, ${unknown.length} without a text here`);
  if (dry) for (const [path, text] of set) console.log(`  ${path.replace(/\[_key=="([^"]+)"\]/g, '[$1]')}\n    ${text}`);
  for (const path of unknown) console.log(`  no text for ${path}`);
  if (set.length) tx.patch(doc._id, (p) => p.ifRevisionId(doc._rev).set(Object.fromEntries(set)));
  total += set.length;
}
if (!dry && total) await tx.commit({autoGenerateArrayKeys: false});
console.log(dry ? `${total} fields would be filled.` : total ? `Done: ${total} fields filled.` : 'Nothing to fill.');
