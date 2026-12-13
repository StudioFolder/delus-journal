// One-off (13 Dec 2026, Marco, before launch): small things left in the
// Studio's content.
//  1. Empty image slots — an item added to a list of images and left
//     without a file: in a contribution's Spreads (3: Speculative
//     Ecologies, The Draining of the Fens, Embroidered Waterscapes) and
//     in a news item's Images (1: Looking Back at the Pilot Issue Launch).
//     Removed; a slot with a file is never touched.
//  2. Salted Waters' Pages, Issue 00: 10 → 8 (its two opening images are
//     on pp. 8–9, and its PDF runs from p. 8: the citation then reads
//     8–15). Only if the field still says 10.
// Does nothing to a document with unpublished changes (publish or discard
// them in the Studio first, then run this again). Prints every change;
// can be run again (nothing left to do → says so).
//
//   cd studio
//   npx sanity exec seed/cleanup-2026-12-13.mjs --with-user-token -- --dry-run
//   npx sanity exec seed/cleanup-2026-12-13.mjs --with-user-token
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);
const nn = (number) => String(number).padStart(2, '0');

const PAGES = {issue: 'issue-00-delus', title: 'Salted Waters: Cooking, Land and Resistance', from: '10', to: '8'};

const empty = (image) => image && typeof image === 'object' && image._key && !image.asset?._ref;
const plain = (title) =>
  typeof title === 'string' ? title : (title ?? []).map((b) => (b.children ?? []).map((s) => s.text).join('')).join(' ');

const docs = await client.fetch(`*[_type in ["issue", "post"] && !(_id in path("drafts.**")) && !(_id in path("versions.**"))] | order(_id)`);
let changes = 0;
for (const doc of docs) {
  // (all in one unset: a second unset on the same patch replaces the first)
  const unset = [];
  const set = {};
  const lines = [];
  if (doc._type === 'issue') {
    for (const c of doc.contributions ?? []) {
      for (const s of c.spreads ?? []) {
        if (!empty(s)) continue;
        unset.push(`contributions[_key=="${c._key}"].spreads[_key=="${s._key}"]`);
        lines.push(`Issue ${nn(doc.number)}, ${c.title}: an empty slot removed from Spreads`);
      }
      if (doc._id === PAGES.issue && c.title === PAGES.title && c.pages === PAGES.from) {
        set[`contributions[_key=="${c._key}"].pages`] = PAGES.to;
        lines.push(`Issue ${nn(doc.number)}, ${c.title}: Pages ${PAGES.from} → ${PAGES.to}`);
      }
    }
  } else {
    for (const image of doc.images ?? []) {
      if (!empty(image)) continue;
      unset.push(`images[_key=="${image._key}"]`);
      lines.push(`${plain(doc.title)}: an empty slot removed from Images`);
    }
  }
  if (!lines.length) continue;
  if (await client.getDocument(`drafts.${doc._id}`)) {
    say(`${doc._type === 'issue' ? `Issue ${nn(doc.number)}` : plain(doc.title)} has unpublished changes: publish or discard them in the Studio, then run this again. Left as it is:`);
    for (const line of lines) console.log(`  (not done) ${line}`);
    continue;
  }
  for (const line of lines) say(line);
  changes += lines.length;
  if (dry) continue;
  let patch = client.patch(doc._id).ifRevisionId(doc._rev);
  if (unset.length) patch = patch.unset(unset);
  if (Object.keys(set).length) patch = patch.set(set);
  await patch.commit({autoGenerateArrayKeys: false});
}
say(changes ? `${changes} ${changes === 1 ? 'change' : 'changes'}${dry ? ' would be made' : ' made'}.` : 'Nothing to do.');
