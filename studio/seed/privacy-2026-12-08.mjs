// One-off (8 Dec 2026, Marco): the Privacy page gets a section on the
// Support page's forms — what they send, where it is kept and for how
// long — and on Cloudflare Turnstile, with the link to its Privacy
// Addendum (a condition of Turnstile's invisible mode). Inserted before
// "Other sites"; the rest of the text is left as it is. Does nothing if
// the section is already there, or if Privacy has unpublished changes
// (publish or discard them in the Studio first). Prints what it adds.
//
//   cd studio
//   npx sanity exec seed/privacy-2026-12-08.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

const ADDENDUM = 'https://www.cloudflare.com/en-gb/turnstile-privacy-policy/';
const span = (key, text, marks = []) => ({_type: 'span', _key: key, text, marks});
const block = (key, style, children, markDefs = []) => ({_type: 'block', _key: key, style, children, markDefs});
const HEADING = 'Support Requests';

const SECTION = [
  block('support0', 'h3', [span('support0s0', HEADING)]),
  block('support1', 'normal', [
    span(
      'support1s0',
      'The forms of the Support page send DELUS what is needed to issue an invoice: name, surname, email address, invoice address and the amount chosen — for a sponsorship also the organisation and, if given, its VAT number — and any message written in the form. This data is used only to deal with the request and its invoice.'
    )
  ]),
  block('support2', 'normal', [
    span(
      'support2s0',
      'A request is kept by Sanity (see Images and Files), in a part of its database that only the editors can read, on servers in the European Union (Belgium). It is deleted once it has been dealt with, and at the latest one year after it was received; invoices are kept as long as the law requires.'
    )
  ]),
  block(
    'support3',
    'normal',
    [
      span(
        'support3s0',
        'To keep the forms free of spam, they are protected by Cloudflare Turnstile, which checks in the background, with no test to solve, that they are sent by a person and not by a program. It starts only once a form is used, and processes technical data such as the IP address and the browser to do so. How Cloudflare handles this data is described in its '
      ),
      span('support3s1', 'Turnstile Privacy Addendum', ['support3link0']),
      span('support3s2', '.')
    ],
    [{_key: 'support3link0', _type: 'link', href: ADDENDUM}]
  )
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
say(`  (link: Turnstile Privacy Addendum → ${ADDENDUM})`);
if (!dry) {
  const patch = client.patch('privacy');
  if (before) patch.insert('before', `text[_key=="${before._key}"]`, SECTION);
  else patch.setIfMissing({text: []}).append('text', SECTION);
  await patch.commit();
  say('Done.');
}
