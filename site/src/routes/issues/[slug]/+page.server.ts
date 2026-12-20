import {error} from '@sveltejs/kit';
import {issues, journal, lean, peopleOf} from '#lib/data/fixtures.ts';
import {
  articleHref,
  editorialHref,
  editorialTitle,
  editorsOf,
  issueCitationOf,
  issueLabel
} from '#lib/data/format.ts';
import {entryImage} from '#lib/data/images.ts';
import {brief} from '#lib/head/head.ts';
import {issueHead} from '#lib/head/scholarly.server.ts';
import type {EntryGenerator, PageServerLoad} from './$types';

// Which URLs to generate (placeholder list until Sanity is connected)
export const entries: EntryGenerator = () => issues.map((x) => ({slug: x.slug}));

// (On the server — the contents are read only there: see #lib/data/fixtures.ts,
// THE CONTENTS STAY ON THE SERVER. What is returned is written into the page.)
// The issue (without its articles' texts) and its table of contents: each contribution with its
// address and the names of its people. First comes the editorial, as in
// print: the editors' note (editorialTitle), by the issue's editors, at its own
// address (CMS: the issue's Editorial field).
// Each entry has a "cover image" (for now its first figure with a file,
// else an empty box: #lib/data/images.ts).
// A forthcoming issue has no table of contents (Marco, 24 Nov: its
// contributions are not published yet): the page shows its abstract and,
// to the right, its cover alone.
export const load: PageServerLoad = ({params}) => {
  const issue = issues.find((x) => x.slug === params.slug);
  if (!issue) error(404);
  const rows = [
    {title: editorialTitle, href: editorialHref(issue), by: editorsOf(issue).join(', ')},
    ...issue.contributions.map((c) => ({
      title: c.title,
      href: articleHref(issue, c),
      by: peopleOf(c)
        .map((x) => x.name)
        .join(', ')
    }))
  ];
  const contents = issue.publication.forthcoming ? [] : rows.map((row, i) => ({...row, image: entryImage(issue, i)}));
  // How to cite the issue (not before it is published): inline pieces
  const citation = issue.publication.forthcoming ? undefined : issueCitationOf(issue, journal);
  // The page's head: "Issue 01, Chasing Water" (Issue 00's title is the journal's name)
  const title = issue.title === 'DELUS' ? issueLabel(issue.number) : `${issueLabel(issue.number)}, ${issue.title}`;
  // Structured data (the issue and its contents) and the image of a link shared (scholarly.server.ts)
  const head = issueHead(issue, issue.publication.forthcoming ? [] : rows);
  return {issue: lean(issue), contents, citation, title, description: brief(issue.abstract), head};
};
