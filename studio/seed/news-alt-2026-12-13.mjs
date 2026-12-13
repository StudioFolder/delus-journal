// One-off (13 Dec 2026, Marco): the Alternative text of the news images
// added since news-alt-2026-12-08.mjs — 11 photographs in three items
// (Chasing Water at Microscope, the two launches) — each under the id of
// its image file (same plan: alt-plan.mjs). People are described by what
// they do, never named: the editors can add names in the Studio.
//
// Only an empty field is filled: a text written in the Studio is never
// replaced, so the script can be run again. Unpublished changes (drafts)
// get the texts too, so publishing them doesn't lose any. Nothing else of
// an item is touched. An image added since, with no text here, is only
// listed.
//
//   cd studio
//   npx sanity exec seed/news-alt-2026-12-13.mjs --with-user-token -- --dry-run
//   npx sanity exec seed/news-alt-2026-12-13.mjs --with-user-token
//
// --dry-run: only says what it would do.
import {getCliClient} from 'sanity/cli';
import {plan} from './alt-plan.mjs';

const ALTS = {
  // Chasing Water at Microscope
  'image-190659d565b57e370f0f9539b62caa02c0d38fd0-4000x2857-jpg':
    'Three speakers stand talking to visitors in front of a plywood wall with a projection of the Earth; a printed scroll of Chasing Water hangs at the right.',
  // (in the item twice)
  'image-a2714b5081b6f13e41e2baf613e53dbb17a63fcb-4000x3253-jpg':
    'A corner of the gallery: a long paper scroll printed with pages of Chasing Water hangs down the wall, copies of the journal stand and lie on a plywood shelf, and a film is projected on the wall beside it.',
  'image-aaabb5e21f31e7b3ae6120db796b38bd8334b412-4000x2857-jpg':
    'A visitor with a glass in his hand looks up at a paper scroll printed with pages of Chasing Water; copies of the journal on a shelf behind him.',
  // Looking back at the Issue 1 Launch
  'image-fdac0f2a8a3cf84597419b26985ac9a67ff439e4-3000x4000-jpg':
    'Guests in winter coats in the greenhouse, two of them looking at a phone; coloured prints hang on the glass wall behind them.',
  'image-cbc884109dd0a458e0662855e9190f815fce736a-3000x4000-jpg':
    'Someone arranges copies of DELUS on a table with a checked cloth, under the tropical plants of the greenhouse; a cardboard sign gives the number for paying by Twint.',
  'image-b0ac7d8814f1e02a43a093959e6e140330fb1840-3000x4000-jpg':
    'Copies of Chasing Water on the checked tablecloth, their cover an underwater photograph of green river plants, beside a handwritten cardboard sign for paying by Twint.',
  // Looking Back at the Pilot Issue Launch
  'image-f30cfe88db142cda46210ac1565f430887554b34-2668x4000-jpg':
    'A speaker with a microphone smiles at the audience, holding a copy of the pilot issue of DELUS with the “Open Call” card on its cover; an orange curtain behind.',
  'image-9122bb0904d86220a91efea1ee909820d44cc20d-4000x2668-jpg':
    'A copy of DELUS held open in warm light, seen over a reader’s shoulder: colour photographs with rounded corners on its pages.',
  'image-4c67b51cd1a654b6f46bded785409873a3d56f8f-2668x4000-jpg':
    'Guests sitting on an orange carpet and standing along a white wall listen, their eyes turned to one side.',
  'image-17344995865b9eb11bb71d4a04cc39bfd1660516-4000x2668-jpg':
    'Guests standing with glasses of wine and sitting on orange carpets listen in front of an orange curtain.',
  'image-58da17a17a9dd1764152d45bebd54aaa24f97d82-4000x2668-jpg':
    'Two speakers with microphones face guests sitting on the floor and standing around them, in a space enclosed by tall orange curtains.'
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
