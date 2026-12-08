/**
 * DESCRIPTIONS — what the site and each of its sections say of themselves
 * outside the site: the lines under a page's title in a search engine's
 * result, and under it in a link shared (WhatsApp, Slack, LinkedIn…).
 * Never shown on a page. (On the server only: it reads the contents.)
 *
 * - The editors' own, from the CMS (Home and Settings → Search & sharing),
 *   cut at a word's end if longer than a search engine shows (`brief`).
 * - Where a field there is empty: for the site as a whole (the home page,
 *   and any page with nothing of its own) how the home page's statement
 *   opens; for a section the lines below.
 * - A page made from content (an issue, an article, a news item) gives
 *   its own, from its abstract or its opening (see head.ts).
 * A section's `load` returns it as `description` (the root layout writes
 * it into the head). A new section: a line here, a field in the Studio
 * (studio/schemaTypes/singletons/pages.ts, `seo.sections`), and
 * `description: describe('…')` in its `load`.
 */
import {home, seo} from '#lib/data/fixtures.ts';
import {brief} from './head.ts';

const own = {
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
export type Section = keyof typeof own;

/** A section's description: the editors', else the site's own */
export const describe = (section: Section): string => brief(seo.sections[section]) ?? own[section];

/** The site's: the editors', else how the home page's statement opens */
export const described: string = brief(seo.description) ?? brief(home.statement) ?? '';
