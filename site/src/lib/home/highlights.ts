// What a highlight of the home page shows, from what it is (fixtures.ts:
// `Highlight`, as in the CMS — an issue, a news item or an article; nothing
// else can be one): a line of labels in small capitals, then a text in the
// large type (Marco, 15 Nov):
// - issue: its number, then Read (its page; not while forthcoming —
//   Marco, 10 Dec) and Buy ↗ (its Hatje Cantz link, as a pill), or
//   *forthcoming*; its abstract;
// - article: Read, then From Issue 01 (where it comes from); its abstract
//   (its title where it has none, as an editors' note);
// - news: its category, then its date (12.11.2026); its title.
// An issue or an article can have a shorter text of its own, chosen with
// it in the CMS (`text`, 8 Dec): shown instead of its abstract.
// Its image is a link to it (`href`; `name`: for those who can't see it).
// The image (`image`): an article's is its entry image, as on its issue's
// page (its Cover image in the CMS, else its first figure with a file:
// data/images.ts), in its own format; an issue's is its cover (its Cover in
// the CMS); a news item's is its first image (8 Dec), none: its box stays
// empty, in the proportions of the book cover.
// An issue's highlight can have a video (`video`, 10 Dec): played across
// the whole screen in place of the image, where videos play
// (lib/home/Film.svelte).
import {issues, posts, type Highlight, type Img, type Inline, type Video} from '#lib/data/fixtures.ts';
import {entryImage} from '#lib/data/images.ts';
import {articleHref, editorialHref, editorialTitle, fullDate, issueLabel, plainText} from '#lib/data/format.ts';

/** One label: plain; a link (`href`; `external`: to another site, with
 *  the arrow ↗; `pill`: Buy, drawn as a pill — styles.css, BUY);
 *  or in italics (`em`) */
export type Tag = {text: string; href?: string; external?: boolean; pill?: boolean; em?: boolean};

export type Shown = {
  kind: 'issue' | 'news' | 'article';
  tags: Tag[];
  text: string | Inline[];
  href?: string;
  name?: string;
  image?: {ratio: number; image: Img};
  video?: Video;
};

// (only an image that has its file: a box of its own format otherwise
// would stand for nothing)
const pictured = (entry: {ratio: number; image?: Img}) =>
  entry.image ? {ratio: entry.ratio, image: entry.image} : undefined;

export function shown(highlight: Highlight): Shown {
  if (highlight._type === 'newsHighlight') {
    const post = posts.find((x) => x.slug === highlight.post);
    return {
      kind: 'news',
      tags: post ? [{text: post.kind}, {text: fullDate(post.date)}] : [],
      text: post?.title ?? '',
      href: post && `/events/${post.slug}/`,
      name: post && plainText(post.title),
      image: post?.images?.[0] && pictured(post.images[0])
    };
  }
  const issue = issues.find((x) => x.slug === highlight.issue);
  if (!issue) return {kind: 'issue', tags: [], text: ''};
  const number = {text: issueLabel(issue.number)};
  if (highlight._type === 'articleHighlight') {
    const from = {text: `From ${number.text}`};
    if (highlight.article === 'editorial')
      return {
        kind: 'article',
        tags: [{text: 'Read'}, from],
        text: highlight.text ?? editorialTitle,
        href: editorialHref(issue),
        name: editorialTitle,
        image: pictured(entryImage(issue, 0))
      };
    const place = issue.contributions.findIndex((x) => x.slug === highlight.article);
    const contribution = issue.contributions[place];
    return {
      kind: 'article',
      tags: [{text: 'Read'}, from],
      text: highlight.text ?? contribution?.abstract ?? contribution?.title ?? '',
      href: contribution && articleHref(issue, contribution),
      name: contribution?.title,
      image: contribution && pictured(entryImage(issue, place + 1))
    };
  }
  const {buyUrl, forthcoming} = issue.publication;
  return {
    kind: 'issue',
    tags: [
      number,
      ...(forthcoming ? [] : [{text: 'Read', href: `/issues/${issue.slug}/`}]),
      ...(buyUrl
        ? [{text: 'Buy', href: buyUrl, external: true, pill: true}]
        : forthcoming
          ? [{text: 'forthcoming', em: true}]
          : [])
    ],
    text: highlight.text ?? issue.abstract,
    image: issue.cover && {ratio: Math.round((issue.cover.width / issue.cover.height) * 1000) / 1000, image: issue.cover},
    ...(highlight.video && {video: highlight.video}),
    href: `/issues/${issue.slug}/`,
    name: `${number.text}, ${issue.title}`
  };
}
