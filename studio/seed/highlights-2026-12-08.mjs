// One-off (8 Dec 2026, Marco): an issue highlight (Home and Settings →
// Highlights) becomes an object — the issue, and a Shorter text of its own —
// instead of the bare reference it was. Turns each old one into the new
// shape, same issue, same place; nothing else changes. Does nothing if Home
// and Settings has unpublished changes (publish or discard them in the
// Studio first). Prints every change. Run it after deploying the Studio.
//
//   cd studio
//   npx sanity exec seed/highlights-2026-12-08.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

const settings = await client.fetch(`*[_type == "siteSettings" && !(_id in path("drafts.**"))][0]`);
if (!settings) {
  say('No Home and Settings document.');
} else if (await client.getDocument(`drafts.${settings._id}`)) {
  say('Home and Settings has unpublished changes: publish or discard them in the Studio, then run this again.');
} else {
  const old = (settings.highlights ?? []).filter((h) => h._type === 'issueHighlight' && h._ref);
  if (!old.length) {
    say('No issue highlight in the old shape: nothing to do.');
  } else {
    const highlights = settings.highlights.map((h) =>
      old.includes(h) ? {_key: h._key, _type: 'issueHighlight', issue: {_type: 'reference', _ref: h._ref}} : h
    );
    for (const h of old) say(`Highlight ${h._key}: the issue ${h._ref}, now in its Issue field`);
    if (!dry) await client.patch(settings._id).ifRevisionId(settings._rev).set({highlights}).commit();
    say('Done.');
  }
}
