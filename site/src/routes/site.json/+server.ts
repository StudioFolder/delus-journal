// The few things every page needs from the contents, as one small file
// written when the site is built: the tagline, the site's address, its
// description, the issues' names (for "Issue 01" on the band) and the
// titles of Imprint and Privacy (menu, footer). Read by the root layout's
// `load` (+layout.ts) — a file and not a server `load`, so that the page
// shown for an address that doesn't exist (404.html) can read it too.
import {json} from '@sveltejs/kit';
import {home, issues, legal, site} from '#lib/data/fixtures.ts';
import {brief} from '#lib/head/head.ts';

export const prerender = true;

const whole = {
  tagline: site.tagline,
  url: site.url,
  description: brief(home.statement) ?? '',
  issues: issues.map(({slug, number}) => ({slug, number})),
  legal: legal.map(({slug, title}) => ({slug, title}))
};
export type Whole = typeof whole;

export const GET = () => json(whole);
