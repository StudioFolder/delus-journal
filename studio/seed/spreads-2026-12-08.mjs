// One-off (8 Dec 2026, Marco): a contribution's Spread (one image) became
// Spreads (a list). Four pieces still hold the old Spread, unknown to the
// Studio, beside their Spreads. Removes it — only where the same image is
// already in Spreads (else it says so and leaves it). Does nothing to an
// issue with unpublished changes (publish or discard them in the Studio
// first). Prints every change.
//
//   cd studio
//   npx sanity exec seed/spreads-2026-12-08.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

const issues = await client.fetch(`*[_type == "issue" && !(_id in path("drafts.**"))]{_id, number, contributions}`);
let removed = 0;
for (const issue of issues) {
  const old = (issue.contributions ?? []).filter((c) => c.spread);
  if (!old.length) continue;
  if (await client.getDocument(`drafts.${issue._id}`)) {
    say(`Issue ${issue.number} has unpublished changes: publish or discard them in the Studio, then run this again.`);
    continue;
  }
  // (all in one unset: a second unset on the same patch replaces the first)
  const paths = [];
  for (const c of old) {
    const ref = c.spread.asset?._ref;
    if (ref && !(c.spreads ?? []).some((s) => s.asset?._ref === ref)) {
      say(`Issue ${issue.number}, ${c.title}: its old Spread is not in Spreads — left as it is`);
      continue;
    }
    paths.push(`contributions[_key=="${c._key}"].spread`);
    say(`Issue ${issue.number}, ${c.title}: old Spread removed (the image stays in Spreads)`);
    removed++;
  }
  if (paths.length && !dry) await client.patch(issue._id).unset(paths).commit();
}
say(removed ? `${removed} removed.` : 'Nothing to remove.');
