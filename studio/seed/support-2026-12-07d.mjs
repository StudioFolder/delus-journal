// One-off (7 Dec 2026): the Support page's subtitles on the band (For
// individuals, For organisations) and the foundation's Sort as
// (Burckhardt) — only where still empty: it never overwrites the
// Studio's work.
//
//   cd studio
//   npx sanity exec seed/support-2026-12-07d.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

const support = await client.getDocument('support');
if (!support) throw new Error('No Support page: run seed/support-2026-12-07.mjs first');

const set = {};
if (!support.donation?.subtitle) set['donation.subtitle'] = 'For individuals';
if (!support.sponsorship?.subtitle) set['sponsorship.subtitle'] = 'For organisations';
const foundation = support.sponsors?.list?.find((s) => /Burckhardt Stiftung/.test(s.name ?? ''));
if (foundation && !foundation.sortAs) set[`sponsors.list[_key=="${foundation._key}"].sortAs`] = 'Burckhardt';

if (!Object.keys(set).length) {
  say('Support: subtitles and Sort as already there — nothing done.');
  process.exit(0);
}
say(`Support: ${Object.entries(set).map(([k, v]) => `${k} = ${v}`).join('; ')}`);
if (!dry) {
  await client.patch('support').setIfMissing({donation: {}, sponsorship: {}}).set(set).commit();
  console.log('Done.');
}
