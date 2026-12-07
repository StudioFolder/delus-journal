// One-off (7 Dec 2026): creates the Support page in the CMS —
// the opening text, the two forms (donation; sponsorship, its text and
// tiers copied from About's "Sponsorship program") and a thank-you text.
// Only if the page doesn't exist yet: it never overwrites the Studio's work.
// About is left as it is (its sponsorship part goes once Support is online).
//
//   cd studio
//   npx sanity exec seed/support-2026-12-07.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);
const plain = (b) => (b.children ?? []).map((s) => s.text).join('');
const block = (key, text) => ({
  _type: 'block',
  _key: key,
  style: 'normal',
  markDefs: [],
  children: [{_type: 'span', _key: `${key}s0`, text, marks: []}],
});

if (await client.getDocument('support')) {
  say('Support exists already: nothing done.');
  process.exit(0);
}

// About's sponsorship: the paragraphs after its heading, then the tiers
// ("Offices with less than 10 employees: 500 CHF")
const about = await client.getDocument('about');
const start = about.text.findIndex((b) => b.style === 'h3' && plain(b) === 'Sponsorship program');
if (start < 0) throw new Error('About: no heading "Sponsorship program"');
const rest = about.text.slice(start + 1);
const paragraphs = rest.filter((b) => b._type === 'block' && !b.listItem && b.style === 'normal' && plain(b).trim());
const tiers = rest
  .filter((b) => b.listItem)
  .map((b, i) => {
    const m = plain(b).match(/^(.+?):\s*([\d’',.]+)\s*CHF\s*$/);
    if (!m) throw new Error(`About: a tier I can't read: "${plain(b)}"`);
    return {_type: 'tier', _key: `tier${i}`, label: m[1].trim(), amount: Number(m[2].replace(/[’',.]/g, ''))};
  });
if (!paragraphs.length || tiers.length !== 2) throw new Error(`About: ${paragraphs.length} paragraphs, ${tiers.length} tiers`);

const support = {
  _id: 'support',
  _type: 'support',
  text: [
    block(
      'intro0',
      'Your support contributes to the continued development and publication of DELUS and helps sustain a space for critical perspectives on architecture, landscape and urban topics. We are proud to make each issue of DELUS openly accessible one year after its publication, making the journal available to a broader readership.'
    ),
  ],
  donation: {title: 'Make a Donation'},
  sponsorship: {
    title: 'Become a Sponsor',
    text: paragraphs.map((b) => ({...b, markDefs: b.markDefs ?? []})),
    tiers,
  },
  currency: 'CHF',
  thanks: [block('thanks0', 'Thank you for your support. We have received your request and will send you an invoice.')],
};

say(`Support: text, Make a Donation, Become a Sponsor (${paragraphs.length} paragraphs from About; tiers ${tiers
  .map((t) => `${t.label} ${t.amount}`)
  .join(' · ')}), CHF, thank-you text`);
if (!dry) {
  await client.createIfNotExists(support);
  console.log('Done.');
}
