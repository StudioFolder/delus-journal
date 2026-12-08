// One-off (8 Dec 2026, Marco): the descriptions that search engines and
// shared links show under a page's title — the site's own (the home page)
// and one for each section — written into Home and Settings → Search &
// sharing, so the editors can read and change them there. They are the
// texts the site already uses where a field is empty
// (site/src/lib/head/descriptions.server.ts), plus the site's own.
// Fills only what is empty: a description already written in the Studio
// is left as it is. Does nothing if Home and Settings has unpublished
// changes (publish or discard them in the Studio first). Prints every
// field it fills. Deploy the Studio first (npm run deploy), so the fields
// exist there.
//
//   cd studio
//   npx sanity exec seed/seo-2026-12-08.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

const SITE =
  'DELUS is a research-driven journal for landscape and urban studies, founded at ETH Zürich: essays, photo essays and conversations, in print and open access.';
const SECTIONS = {
  about:
    'DELUS was established in 2021 at ETH Zürich’s Institute for Landscape and Urban Studies by Sara Frikech and Johanna Just. About the journal and its team.',
  issues:
    'Every issue of DELUS, Journal for Landscape and Urban Studies, to read online and to download, openly accessible one year after publication.',
  contributors:
    'The authors, artists and researchers who have contributed to DELUS, Journal for Landscape and Urban Studies, each with a link to their piece.',
  events:
    'News, events and open calls from DELUS, Journal for Landscape and Urban Studies: launches, exhibitions, talks and calls for contributions.',
  support:
    'Support DELUS with a donation or as a sponsor, and help sustain an open-access journal for critical perspectives on architecture, landscape and urban topics.',
  imprint: 'Imprint of DELUS, Journal for Landscape and Urban Studies: publisher, editors, contact, rights and funding.',
  privacy:
    'How the DELUS website handles personal data: hosting, visit statistics and support requests. No cookies, no tracking across sites.'
};

const [doc, draft] = await Promise.all([client.getDocument('siteSettings'), client.getDocument('drafts.siteSettings')]);
if (!doc) {
  say('No Home and Settings document: nothing done.');
  process.exit(1);
}
if (draft) {
  say('Home and Settings has unpublished changes: publish or discard them in the Studio, then run this again.');
  process.exit(1);
}

const written = (text) => typeof text === 'string' && text.trim() !== '';
const seo = doc.seo ?? {};
const sections = seo.sections ?? {};
// (everything already there is kept: the site title, the sharing image, the descriptions written)
const next = {...seo, sections: {...sections}};
let filled = 0;
if (written(seo.description)) say('Description (the site): already written, left as it is.');
else {
  next.description = SITE;
  filled++;
  say(`Description (the site) ← ${SITE}`);
}
for (const [section, text] of Object.entries(SECTIONS)) {
  if (written(sections[section])) say(`${section}: already written, left as it is.`);
  else {
    next.sections[section] = text;
    filled++;
    say(`${section} ← ${text}`);
  }
}
if (!filled) {
  say('Every description is already written: nothing to change.');
  process.exit(0);
}
if (!dry) {
  // (only if the document is still as it was read)
  await client.patch('siteSettings').ifRevisionId(doc._rev).set({seo: next}).commit();
  say(`Done: ${filled} filled.`);
}
