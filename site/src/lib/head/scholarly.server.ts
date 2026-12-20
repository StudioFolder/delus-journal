/**
 * WHAT SEARCH ENGINES READ BESIDES THE PAGE (Marco, 20 Dec) — never
 * shown. Each page's `load` returns it as `head`; the root layout writes
 * it into the page's head (with `ld` from head.ts).
 *
 * - GOOGLE SCHOLAR (`meta`): an article and an editors' note carry
 *   Google Scholar's tags (Highwire Press, citation_…): title, authors
 *   (surname first), year, journal, issue, pages, DOI, the PDF, the
 *   publisher, the ISBN of the printed issue, the page's own address.
 * - STRUCTURED DATA (`data`, schema.org as JSON-LD: Google, Bing and the
 *   AI answers built on them): the home says what the journal is (a
 *   Periodical, its editors, the institute it comes from) and the site;
 *   an issue is a PublicationIssue with its contents; an article or an
 *   editors' note a ScholarlyArticle in its issue, with its DOI.
 * - THE IMAGE OF A LINK SHARED (`image`, og:image): an article's entry
 *   image (its Cover image, else its first figure: images.ts), an issue's
 *   cover, a news item's first image — from Sanity's image server at
 *   1200 × 630, the whole picture on the light ground (a drawing on
 *   white, as on the page). Anywhere else, the site's own (og-image.png).
 * A forthcoming issue says no date.
 */
import {journal, site, type Contribution, type Img, type Issue} from '#lib/data/fixtures.ts';
import {doiUrl, editorsOf, issueLabel, pagesOf, plainText} from '#lib/data/format.ts';
import type {Head} from './head.ts';
type Person = {name: string; sortName: string};

/** A picture as the image of a link shared: 1200 × 630, whole, on the light ground (a drawing: white) */
export const shareImage = (image?: Img) =>
  image &&
  `${image.url}?w=1200&h=630&fit=fill&bg=${image.url.endsWith('.svg') ? 'ffffff' : 'f0efea'}&fm=jpg&q=85`;

// Where the journal comes from (the About text)
const INSTITUTE = {
  '@type': 'Organization',
  name: 'Institute for Landscape and Urban Studies (LUS), ETH Zürich',
  url: 'https://lus.arch.ethz.ch/'
};
const home = `${site.url}/`;
const year = (issue: Issue) => (issue.publication.forthcoming ? undefined : issue.date.match(/\d{4}/)?.[0]);
const language = (issue: Issue) => (issue.publication.language === 'English' ? 'en' : undefined);
const people = (names: string[]) => names.map((name) => ({'@type': 'Person', name}));
// (fields left empty are left out)
const filled = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ''));

const periodical = () => ({'@type': 'Periodical', '@id': `${home}#journal`, name: 'DELUS', alternateName: journal, url: home});

function issueOf(issue: Issue) {
  const {publisher, isbn, doi} = issue.publication;
  return filled({
    '@type': 'PublicationIssue',
    '@id': `${site.url}/issues/${issue.slug}/`,
    url: `${site.url}/issues/${issue.slug}/`,
    issueNumber: String(issue.number),
    name: issue.title === 'DELUS' ? issueLabel(issue.number) : `${issueLabel(issue.number)}, ${issue.title}`,
    datePublished: year(issue),
    isbn,
    sameAs: doi && doiUrl(doi),
    publisher: publisher && {'@type': 'Organization', name: publisher},
    isPartOf: periodical()
  });
}

/** The home: the journal and the site */
export function homeHead(issues: Issue[], description: string): Head {
  const latest = issues.find((x) => !x.publication.forthcoming);
  return {
    data: {
      '@context': 'https://schema.org',
      '@graph': [
        filled({
          ...periodical(),
          description,
          inLanguage: latest && language(latest),
          editor: latest && people(editorsOf(latest)),
          sourceOrganization: INSTITUTE,
          hasPart: issues.filter((x) => !x.publication.forthcoming).map((x) => ({'@id': `${site.url}/issues/${x.slug}/`}))
        }),
        {'@type': 'WebSite', '@id': `${home}#site`, name: 'DELUS', url: home, about: {'@id': `${home}#journal`}}
      ]
    }
  };
}

/** An issue's page: the issue and its contents (each with its address and people) */
export function issueHead(issue: Issue, contents: {title: string; href: string; by: string}[]): Head {
  return {
    data: {
      '@context': 'https://schema.org',
      ...issueOf(issue),
      description: plainText(issue.abstract),
      image: shareImage(issue.cover),
      hasPart: contents.map((row) =>
        filled({'@type': 'ScholarlyArticle', name: row.title, url: `${site.url}${row.href}`, author: row.by ? people(row.by.split(', ')) : undefined})
      )
    },
    image: shareImage(issue.cover)
  };
}

/** An article or an editors' note: Google Scholar's tags and the article in its issue */
export function articleHead(issue: Issue, piece: Contribution, authors: Person[], href: string, image?: Img): Head {
  const url = `${site.url}${href}`;
  const {first, last} = pagesOf(issue, piece);
  const {publisher, isbn} = issue.publication;
  const tags: [string, string | number | undefined][] = [
    ['citation_title', piece.title],
    ...authors.map((a): [string, string] => ['citation_author', a.sortName]),
    ['citation_publication_date', year(issue)],
    ['citation_journal_title', journal],
    ['citation_issue', issue.number],
    ['citation_firstpage', first],
    ['citation_lastpage', last],
    ['citation_doi', piece.doi],
    ['citation_pdf_url', piece.pdf],
    ['citation_publisher', publisher],
    ['citation_isbn', isbn],
    ['citation_language', language(issue)],
    ['citation_abstract_html_url', url],
    ['citation_fulltext_html_url', url]
  ];
  const shared = shareImage(image ?? issue.cover);
  return {
    meta: tags.filter((t): t is [string, string | number] => t[1] !== undefined && t[1] !== '').map(([k, v]) => [k, String(v)]),
    data: filled({
      '@context': 'https://schema.org',
      '@type': 'ScholarlyArticle',
      '@id': url,
      url,
      headline: piece.title,
      name: piece.title,
      author: people(authors.map((a) => a.name)),
      datePublished: year(issue),
      abstract: piece.abstract && plainText(piece.abstract),
      pageStart: first,
      pageEnd: last,
      identifier: piece.doi && {'@type': 'PropertyValue', propertyID: 'DOI', value: piece.doi},
      sameAs: piece.doi && doiUrl(piece.doi),
      associatedMedia: piece.pdf && {'@type': 'MediaObject', contentUrl: piece.pdf, encodingFormat: 'application/pdf'},
      image: shared,
      inLanguage: language(issue),
      isAccessibleForFree: true,
      isPartOf: issueOf(issue)
    }),
    image: shared
  };
}
