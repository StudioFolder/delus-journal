// One-off (8 Dec 2026, Marco): About's "With the support of" and its logos
// move out of the text into a field of their own (With the support of),
// shown at the bottom of the page. Takes the logos rows from the text (in
// order, merged into one) and the heading over them, puts them in the new
// field, and removes them from the text. Does nothing if About has
// unpublished changes (publish or discard them in the Studio first), or if
// the field is already filled. Prints every change.
//
//   cd studio
//   npx sanity exec seed/about-supporters-2026-12-08.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);
const plain = (block) => (block.children ?? []).map((c) => c.text ?? '').join('').trim();

const about = await client.fetch(`*[_type == "about" && !(_id in path("drafts.**"))][0]`);
if (!about) {
  say('No About document.');
} else if (await client.getDocument(`drafts.${about._id}`)) {
  say('About has unpublished changes: publish or discard them in the Studio, then run this again.');
} else if (about.supporters?.logos?.items?.length) {
  say('With the support of is already filled: nothing to do.');
} else {
  const text = about.text ?? [];
  const rows = text.filter((b) => b._type === 'logos');
  const items = rows.flatMap((r) => r.items ?? []);
  if (!items.length) {
    say('No logos in the About text: nothing to move.');
  } else {
    // the heading: the last heading before the first row of logos
    const first = text.indexOf(rows[0]);
    const heading = text.slice(0, first).findLast((b) => b._type === 'block' && b.style === 'h3');
    const title = (heading && plain(heading)) || 'With the support of';
    const gone = [...(heading ? [heading] : []), ...rows];
    say(`Logos: ${items.map((i) => i.name).join(', ')}`);
    say(`Title: ${title}`);
    say(`Removed from the text: ${gone.map((b) => (b._type === 'logos' ? 'a row of logos' : `the heading "${plain(b)}"`)).join(', ')}`);
    if (!dry) {
      await client
        .patch(about._id)
        .set({supporters: {title, logos: {_type: 'logos', items}}})
        .unset(gone.map((b) => `text[_key=="${b._key}"]`))
        .commit();
    }
    say('Done.');
  }
}
