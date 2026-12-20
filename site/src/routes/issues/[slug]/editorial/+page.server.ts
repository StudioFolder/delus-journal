import {error} from '@sveltejs/kit';
import {issues, journal, lean, type Contribution} from '#lib/data/fixtures.ts';
import {previewsOf} from '#lib/data/images.ts';
import {citationOf, editorialHref, editorialTitle, editorsOf, issueLabel, surnameFirst} from '#lib/data/format.ts';
import {entryImage} from '#lib/data/images.ts';
import {brief, opening} from '#lib/head/head.ts';
import {articleHead} from '#lib/head/scholarly.server.ts';
import type {EntryGenerator, PageServerLoad} from './$types';

// Which URLs to generate (placeholder list until Sanity is connected)
export const entries: EntryGenerator = () => issues.map((x) => ({slug: x.slug}));

// The editorial of an issue, shaped as a contribution (so that its page
// is the article's): its own title (editorialTitle) and the
// issue's editors as its people, and its text and notes when the
// issue has them (Issue 01, from the print; CMS: the issue's Editorial
// field).
export const load: PageServerLoad = ({params}) => {
  const issue = issues.find((x) => x.slug === params.slug);
  if (!issue) error(404);
  const authors = editorsOf(issue);
  const contribution: Contribution = {
    title: editorialTitle,
    slug: 'editorial',
    people: [],
    page: issue.editorial?.page,
    doi: issue.editorial?.doi,
    pdf: issue.editorial?.pdf,
    pdfSize: issue.editorial?.pdfSize,
    body: issue.editorial?.body,
    notes: issue.editorial?.notes
  };
  // Surname first, for the citation
  const by = authors.map((name) => ({name, sortName: surnameFirst(name)}));
  const citation = citationOf(issue, contribution, by, journal);
  // The page's head: "A Note from the Editors, Issue 01", and how the text opens
  const title = `${editorialTitle}, ${issueLabel(issue.number)}`;
  // Google Scholar's tags, structured data and the image of a link shared (scholarly.server.ts)
  const head = articleHead(issue, contribution, by, editorialHref(issue), entryImage(issue, 0).image);
  return {contribution, authors, issue: lean(issue), citation, previews: previewsOf(contribution.body), title, description: brief(opening(contribution.body)), head};
};
