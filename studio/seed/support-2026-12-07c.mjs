// One-off (7 Dec 2026): the Support page's list of current sponsors, as
// the editors sent it — only if the list is still empty: it never
// overwrites the Studio's work.
//
//   cd studio
//   npx sanity exec seed/support-2026-12-07c.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

const support = await client.getDocument('support');
if (!support) throw new Error('No Support page: run seed/support-2026-12-07.mjs first');
if (support.sponsors?.list?.length) {
  say('Support: the sponsors are already there — nothing done.');
  process.exit(0);
}

// The names first, then the affiliation (Marco, 7 Dec)
const list = [
  ['Philip Ursprung', 'Chair of History of Art and Architecture'],
  ['Tom Avermaete', 'Chair of the History and Theory of Urban Design'],
  ['Aisling O’Carroll', 'Chair of Landscape Architecture and Geohistorical Practice'],
  ['Milica Topalović', 'Chair of Architecture and Territorial Planning'],
  ['Martina Voser', 'Chair of Landscape Architecture'],
  ['Matthias Krebs, Stephan Herde', 'Krebs & Herde'],
  ['Lucius und Annemarie Burckhardt Stiftung'],
  ['Momoyo Kaijima'],
  ['Daniel Rea', 'Periscope'],
].map(([name, affiliation], i) => ({_type: 'sponsor', _key: `sponsor${i}`, name, ...(affiliation && {affiliation})}));
say(`Support: Current Sponsors, ${list.length} lines`);
if (!dry) {
  await client.patch('support').set({sponsors: {title: 'Current Sponsors', list}}).commit();
  console.log('Done.');
}
