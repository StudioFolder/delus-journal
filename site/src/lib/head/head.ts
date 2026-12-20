/**
 * HEAD — what a page says about itself outside the page: its title (the
 * browser's tab, a search engine's result, a bookmark) and its
 * description (under the title in a search engine, in a link shared).
 * Written into the page's head by the root layout (routes/+layout.svelte).
 *
 * - A section's page takes its name from the list below, by its route.
 * - A page made from content (an issue, an article, a news item) gives
 *   its own from its `load`: `title` and, if it has one, `description`
 *   (its abstract or first paragraph). So a new issue, article or news
 *   item in the CMS has its head without anything to add here.
 * - A section's description comes from its `load` too: the editors' (the
 *   CMS), else the site's own (descriptions.server.ts).
 * - Anything else: the site's own (the journal's name; the site's
 *   description).
 * - `unlisted`: the pages search engines are asked to leave out.
 */
import type {Block, Inline} from '#lib/data/fixtures.ts';
import {plain} from '#lib/data/format.ts';

/** The sections, by route (the names of the menu, and of the legal pages) */
export const sections: Record<string, string> = {
  '/about': 'About',
  '/issues': 'Issues',
  '/contributors': 'Contributors',
  '/events': 'What’s On',
  '/search': 'Search',
  '/support': 'Support',
  '/(legal)/imprint': 'Imprint',
  '/(legal)/privacy': 'Privacy'
};

/**
 * The pages kept out of search engines (`noindex`, and no canonical
 * address), by route: the search — its results are not a page to find —
 * and a contributor's own page, still empty. Take a page off this
 * list once it is built, and add it to the sitemap (routes/sitemap.xml).
 */
export const unlisted = new Set(['/search', '/contributors/[slug]']);

/** The site's own title, and a page's: "Chasing Water — DELUS" */
export const pageTitle = (name?: string, tagline = '') => (name ? `${name} — DELUS` : `DELUS — ${tagline}`);

/** A text as a description: plain, on one line, cut at a word's end */
export function brief(text: string | Inline[] | undefined, max = 160): string | undefined {
  if (!text) return;
  const line = (typeof text === 'string' ? text : plain(text)).replace(/\s+/g, ' ').trim();
  if (line.length <= max) return line || undefined;
  const cut = line.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.–—-]+$/, '')}…`;
}

/** What a page tells search engines besides its title and description (scholarly.server.ts) */
export type Head = {meta?: [string, string][]; data?: Record<string, unknown>; image?: string};

/** Structured data (scholarly.server.ts) as the script search engines read: `<` written so that no text can end it */
export const ld = (data: object) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** The first paragraph of a text, for a page without an abstract */
export const opening = (body?: Block[]) =>
  body?.find((b): b is string | Inline[] => typeof b === 'string' || Array.isArray(b));
