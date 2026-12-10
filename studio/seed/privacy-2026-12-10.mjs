// One-off (10 Dec 2026, Marco): the Privacy page gets a section on the
// newsletter's field (the About page) — what it sends, where the address
// is kept and how to be taken off the list. Inserted before "Other
// sites" (after Support Requests); the rest of the text is left as it
// is. Does nothing if the section is already there, or if Privacy has
// unpublished changes (publish or discard them in the Studio first).
// Prints what it adds. To rewrite when a newsletter service is chosen:
// the addresses will then be passed on to it.
//
//   cd studio
//   npx sanity exec seed/privacy-2026-12-10.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

const span = (key, text, marks = []) => ({_type: 'span', _key: key, text, marks});
const block = (key, style, children, markDefs = []) => ({_type: 'block', _key: key, style, children, markDefs});
const HEADING = 'Newsletter';

const SECTION = [
  block('newsletter0', 'h3', [span('newsletter0s0', HEADING)]),
  block('newsletter1', 'normal', [
    span(
      'newsletter1s0',
      'Subscribing to the newsletter sends DELUS the email address typed in the field on the About page, and nothing else. It is used only to send the journal’s newsletter.'
    )
  ]),
  block('newsletter2', 'normal', [
    span(
      'newsletter2s0',
      'The address is kept by Sanity (see Images and Files), in a part of its database that only the editors can read, on servers in the European Union (Belgium), until the subscription is cancelled: to be taken off the list at any time, write to delus@arch.ethz.ch. The field is protected by Cloudflare Turnstile, as the forms of the Support page are (see Support Requests).'
    )
  ])
];

const plain = (b) => (b.children ?? []).map((c) => c.text).join('');
const [doc, draft] = await Promise.all([client.getDocument('privacy'), client.getDocument('drafts.privacy')]);
if (!doc) {
  say('No Privacy document: nothing done.');
  process.exit(1);
}
if (draft) {
  say('Privacy has unpublished changes: publish or discard them in the Studio, then run this again.');
  process.exit(1);
}
if ((doc.text ?? []).some((b) => b.style === 'h3' && plain(b) === HEADING)) {
  say(`“${HEADING}” is already there: nothing to change.`);
  process.exit(0);
}
const before = (doc.text ?? []).find((b) => b.style === 'h3' && plain(b) === 'Other sites');
say(`Adding to Privacy, ${before ? 'before “Other sites”' : 'at the end'}:`);
for (const b of SECTION) say(`  ${b.style === 'h3' ? '[heading] ' : ''}${plain(b)}`);
if (!dry) {
  const patch = client.patch('privacy').ifRevisionId(doc._rev);
  if (before) patch.insert('before', `text[_key=="${before._key}"]`, SECTION);
  else patch.setIfMissing({text: []}).append('text', SECTION);
  await patch.commit();
  say('Done.');
}
