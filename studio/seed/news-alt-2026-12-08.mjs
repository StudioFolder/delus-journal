// One-off (8 Dec 2026, Marco): the Alternative text of the news items'
// images — 12 photographs in four items (SNSF Agora, Chasing Water at
// Microscope, the two launches) — each under the id of its image file, as
// in fill-alt-texts.mjs (same plan: alt-plan.mjs). People are described by
// what they do, never named: the editors can add names in the Studio.
//
// Only an empty field is filled: a text written in the Studio is never
// replaced, so the script can be run again. Unpublished changes (drafts)
// get the texts too, so publishing them doesn't lose any. Nothing else of
// an item is touched. An image added since, with no text here, is only
// listed.
//
//   cd studio
//   npx sanity exec seed/news-alt-2026-12-08.mjs --with-user-token -- --dry-run
//   npx sanity exec seed/news-alt-2026-12-08.mjs --with-user-token
//
// --dry-run: only says what it would do.
import {getCliClient} from 'sanity/cli';
import {plan} from './alt-plan.mjs';

const ALTS = {
  // SNSF Agora: DELUS × ILEA
  'image-b97249f83fc50609d01b038627aa50a2eb568aa1-3110x4000-jpg':
    'Shallow pools among rocks and tufts of grass on an alpine slope, the evening sky reflected in the water.',
  // Chasing Water at Microscope
  'image-05ebdace9191c3ff0f8049b235468d761d858e0e-2857x4000-jpg':
    'A visitor leafs through copies of DELUS on a plywood shelf; two copies of Chasing Water stand against the white wall.',
  'image-a9d58b966212fffc7949c6d174d4bb93a5372802-4000x3000-jpg':
    'Two copies of DELUS lying open on a wooden table, seen close up: pages of pale watercolour swatches and a photograph of birch trunks.',
  'image-cdb1a39f009f4892c3f5e69fdb4d8e90deb3271e-3000x4000-jpg':
    'Hands holding a copy of DELUS Issue 01, Chasing Water, seen from its edge; stacks of the journal blurred behind.',
  'image-0534d553db7891c0406f5b51c4814851a4a74497-4000x4000-jpg':
    'Two long paper scrolls printed with pages of Chasing Water, texts and photographs, hang from the top of a white gallery wall down to the floor.',
  'image-eb9b4980b07a09d9d5fd636b9c9a656508fbb6b9-4000x3000-jpg':
    'Visitors crowd the open door of the Microscope gallery; a poster of the Chasing Water cover hangs in the window beside it.',
  // Looking back at the Issue 1 Launch
  'image-b94d541710ed256a27cc449d93dbba1ae3178ab5-4000x3000-jpg':
    'Guests in a greenhouse, standing and sitting on floor cushions, listen with their eyes turned to one side; large coloured prints hang on the glass wall.',
  'image-aebfe965ab2e005c23957677896863c3f75059ea-3000x4000-jpg':
    'Guests talk over bowls of food in the greenhouse, coloured prints on the glass behind them.',
  'image-b0f77926d9bfeff0cc4140c937d110ae1418880d-3000x4000-jpg':
    'A visitor at a table of DELUS copies beside tropical plants in the greenhouse; a sign on the glass door shows the cover and the price, CHF 20.',
  // Looking Back at the Pilot Issue Launch
  'image-2fe1e0bc4ec66981bbe941c9f933c7fee4abb6dd-4000x2668-jpg':
    'Hands holding a copy of the pilot issue of DELUS; a card lying on its cover reads “Open Call, Issue 1”.',
  'image-e6865dc76d2cac77214ea28c24db26f66dbaffd2-2668x4000-jpg':
    'A visitor in pink light leafs through a copy of DELUS at a table stacked with the journal.',
  'image-a4dc05078fb95a38f460772b65e6891542d74925-2668x4000-jpg':
    'Two visitors read a copy of DELUS together in front of an orange-lit curtain.'
};

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
// (raw: the published documents and their drafts)
const docs = await client.fetch('*[_type == "post" && count(images) > 0] | order(_id)');
const tx = client.transaction();
let total = 0;
for (const doc of docs) {
  const {set, kept, unknown} = plan(doc, ALTS);
  console.log(`${dry ? '(dry run) ' : ''}${doc._id}: ${set.length} to fill, ${kept.length} already written, ${unknown.length} without a text here`);
  if (dry) for (const [path, text] of set) console.log(`  ${path.replace(/\[_key=="([^"]+)"\]/g, '[$1]')}\n    ${text}`);
  for (const path of unknown) console.log(`  no text for ${path}`);
  if (set.length) tx.patch(doc._id, (p) => p.ifRevisionId(doc._rev).set(Object.fromEntries(set)));
  total += set.length;
}
if (!dry && total) await tx.commit({autoGenerateArrayKeys: false});
console.log(dry ? `${total} fields would be filled.` : total ? `Done: ${total} fields filled.` : 'Nothing to fill.');
