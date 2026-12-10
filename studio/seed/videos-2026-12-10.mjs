// One-off (10 Dec 2026, Marco): deletes the two first test videos of
// Issue 00's highlight (12 seconds each, wrongly labelled as HDR), replaced
// since by the whole ones — the Studio's file list would not delete them.
// Only these two files, by their IDs, and only if no document uses them
// any more, drafts included (else it says so and leaves them). A deleted
// file can't be brought back. Prints what it does.
//
//   cd studio
//   npx sanity exec seed/videos-2026-12-10.mjs --with-user-token -- [--dry-run]
import {getCliClient} from 'sanity/cli';

const OLD = [
  'file-b04369c8acec7c8e2858db448c98afe4edccc2fa-mp4', // DELUS00_home_1080.mp4, 13.64 MB
  'file-be07b132cadaed98b89095407d3f69ba55717e0b-mp4', // DELUS00_home_1440.mp4, 21.63 MB
];

const dry = process.argv.includes('--dry-run');
const client = getCliClient({apiVersion: '2025-01-01'}).withConfig({perspective: 'raw'});
const say = (line) => console.log(`${dry ? '(dry run) ' : ''}${line}`);

let deleted = 0;
for (const id of OLD) {
  const file = await client.fetch(`*[_id == $id][0]{originalFilename, size, "usedBy": *[references(^._id)]._id}`, {id});
  if (!file) {
    say(`${id}: not there (already deleted)`);
    continue;
  }
  const name = `${file.originalFilename}, ${(file.size / 1e6).toFixed(2)} MB`;
  if (file.usedBy.length) {
    say(`${name}: still used by ${file.usedBy.join(', ')} — left as it is`);
    continue;
  }
  if (!dry) await client.delete(id);
  say(`${name}: deleted`);
  deleted++;
}
say(`${deleted} deleted.`);
