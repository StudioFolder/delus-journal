// (On the server — the contents are read only there: see #lib/data/fixtures.ts.
// What is returned is written into the page.)
import {support} from '#lib/data/fixtures.ts';
import {describe} from '#lib/head/descriptions.server.ts';

// The sponsors always in alphabetical order (Marco, 7 Dec), by surname, as
// the contributors: the last word of the first name given (before a
// comma: "Matthias Krebs, Stephan Herde" → Krebs) — or its Sort as, where
// that isn't it (a foundation). Accents and case aside.
type Sponsor = (typeof support.sponsors.list)[number];
const key = (s: Sponsor) => s.sortAs?.trim() || s.name.split(',')[0].trim().split(/\s+/).at(-1) || s.name;
const byName = (a: Sponsor, b: Sponsor) =>
  key(a).localeCompare(key(b), 'en', {sensitivity: 'base'}) || a.name.localeCompare(b.name, 'en');

export const load = () => ({
  support: {...support, sponsors: {...support.sponsors, list: support.sponsors.list.toSorted(byName)}},
  description: describe('support')
});
