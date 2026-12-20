import {error} from '@sveltejs/kit';
import {issues, journal, lean, peopleOf} from '#lib/data/fixtures.ts';
import {previewsOf} from '#lib/data/images.ts';
import {articleHref, citationOf} from '#lib/data/format.ts';
import {entryImage} from '#lib/data/images.ts';
import {brief, opening} from '#lib/head/head.ts';
import {articleHead} from '#lib/head/scholarly.server.ts';
import type {EntryGenerator, PageServerLoad} from './$types';

// Which URLs to generate (placeholder list until Sanity is connected)
export const entries: EntryGenerator = () =>
  issues.flatMap((issue) => issue.contributions.map((c) => ({slug: issue.slug, contribution: c.slug})));

// The contribution, its issue, the names of its people, in their order,
// and how to cite it
export const load: PageServerLoad = ({params}) => {
  const issue = issues.find((x) => x.slug === params.slug);
  const contribution = issue?.contributions.find((c) => c.slug === params.contribution);
  if (!issue || !contribution) error(404);
  const by = peopleOf(contribution);
  const authors = by.map((x) => x.name);
  const citation = citationOf(issue, contribution, by, journal);
  // The page's head: the title, and the abstract (or how the text opens)
  const description = brief(contribution.abstract ?? opening(contribution.body));
  // Google Scholar's tags, structured data and the image of a link shared (scholarly.server.ts)
  const head = articleHead(issue, contribution, by, articleHref(issue, contribution), entryImage(issue, issue.contributions.indexOf(contribution) + 1).image);
  // (`previews`: the images of the articles its text links to — the miniature in the margin)
  return {contribution, authors, issue: lean(issue), citation, previews: previewsOf(contribution.body), title: contribution.title, description, head};
};
