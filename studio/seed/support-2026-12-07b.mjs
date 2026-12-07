// One-off (7 Dec 2026): the Support page's new fields — the donation's
// amounts (5, 10, 25, 50) and the note by the button — only where still
// empty: it never overwrites the Studio's work.
//
//   cd studio
//   npx sanity exec seed/support-2026-12-07b.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

const support = await client.getDocument('support');
if (!support) throw new Error('No Support page: run seed/support-2026-12-07.mjs first');

const note = 'An invoice with payment details will be sent by email.';
const set = {};
if (!support.donation?.amounts?.length) set['donation.amounts'] = [5, 10, 25, 50];
if (!support.note?.length)
  set.note = [
    {_type: 'block', _key: 'note0', style: 'normal', markDefs: [], children: [{_type: 'span', _key: 'note0s0', text: note, marks: []}]},
  ];

if (!Object.keys(set).length) {
  say('Support: amounts and note already there — nothing done.');
  process.exit(0);
}
say(`Support: ${Object.keys(set).join(', ')}`);
if (!dry) {
  await client.patch('support').setIfMissing({donation: {}}).set(set).commit();
  console.log('Done.');
}
