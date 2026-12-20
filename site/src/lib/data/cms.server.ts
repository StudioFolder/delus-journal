/**
 * THE CONTENTS FROM THE CMS — what scripts/content.mjs fetched from
 * Sanity (cms.generated.json), in the site's own shapes (the types of
 * fixtures.ts), so that no page or component has to know where they come
 * from.
 *
 * Rich text (Sanity's Portable Text) → the site's blocks and inline
 * pieces: a paragraph is a string, or pieces where it has italics, links
 * or notes; Italic → {em}; a Link → {link, href} (to an article of the
 * journal: its address on the site); a Footnote on a word → {note: n}
 * after it, n counted through the text, its text in `notes`; Bold has no
 * place on the site and is dropped (its words stay). Quote → {quote},
 * Heading → {heading}, a run of Bullet items → one {list}, of Numbered
 * items → one {list, numbered}. An image in
 * a text → {figure}: its file, proportions, letter, caption and Place.
 */
import raw from './cms.generated.json' with {type: 'json'};
import type {
  Block,
  Contribution,
  CreditLine,
  Figure,
  Highlight,
  Img,
  Inline,
  Issue,
  LegalPage,
  Logo,
  NewsBlock,
  Post,
  Spread
} from './fixtures.ts';
import type {Credit} from './format.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Doc = Record<string, any>;
type Span = {_type: 'span'; text: string; marks?: string[]};
type PtBlock = {_type: 'block'; _key: string; style?: string; listItem?: string; children?: Span[]; markDefs?: Doc[]};
type Pt = (PtBlock | Doc)[] | undefined;

const docs: Doc[] = raw.docs;
const byType = (type: string) => docs.filter((d) => d._type === type);
const one = (type: string) => docs.find((d) => d._type === type);
const issueDocs = byType('issue').toSorted((a, b) => a.number - b.number);

// Files: an image's address, pixels and transparency; a file's address and size
const images = new Map<string, Img>(
  raw.images.map((i: Doc) => [i._id, {url: i.url, width: i.width, height: i.height, ...(i.alpha && {alpha: true})}])
);
const files = new Map<string, {url: string; size: number}>(
  raw.files.map((f: Doc) => [f._id as string, {url: f.url as string, size: f.size as number}])
);
const img = (image?: Doc) => (image?.asset?._ref ? images.get(image.asset._ref) : undefined);
const ratioOf = (i: Img) => Math.round((i.width / i.height) * 1000) / 1000;
// (the file of a figure or of a cover, with what it shows: its Alternative text)
const shown = (image?: Doc): Img | undefined => {
  const file = img(image);
  const alt = typeof image?.alt === 'string' ? image.alt.trim() : '';
  return file && alt ? {...file, alt} : file;
};

// Logos (About, Imprint): their files (content.mjs) and what the editors gave
const logoFiles = new Map<string, string>(((raw as Doc).logos ?? []).map((l: Doc) => [l._id, l.data]));
const logosOf = (b: Doc): Logo[] =>
  (b.items ?? []).flatMap((i: Doc) => {
    const ref = i.image?.asset?._ref;
    const mask = ref && logoFiles.get(ref);
    const file = ref && images.get(ref);
    return mask && file && i.name ? [{name: i.name, ...(i.link && {href: i.link}), mask, ratio: ratioOf(file)}] : [];
  });

// A contribution's spreads: each its image, its tiny copy (content.mjs
// fetches them for the spreads only) and its hotspot
const previews = new Map<string, string>(((raw as Doc).previews ?? []).map((p: Doc) => [p._id, p.lqip]));
function spreadOf(image?: Doc): Spread | undefined {
  const file = img(image);
  if (!file) return undefined;
  const preview = previews.get(image!.asset._ref);
  const spot = image!.hotspot;
  return {
    ...file,
    ...(preview && {preview}),
    ...(spot && {focus: {x: spot.x, y: spot.y}})
  };
}

// The site's address of an article of the journal (a Link's "Article of
// the journal"; a highlight): its issue, its editors' note or a contribution
function articleHref(link?: Doc) {
  const issue = issueDocs.find((i) => i._id === link?.issue?._ref);
  if (!issue) return undefined;
  const base = `/issues/${issue.slug.current}/`;
  if (!link?.key) return base;
  if (link.key === 'editorial') return `${base}editorial/`;
  const c = issue.contributions?.find((x: Doc) => x._key === link.key);
  return c ? `${base}${c.slug.current}/` : base;
}

// A string or a list of pieces, as the site writes them: plain text alone
// is a string
const tidy = (parts: Inline[]): string | Inline[] =>
  parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : parts.length ? parts : '';

// The inline pieces of a block. `notes`: where the footnotes go (a text's);
// without it, a footnote's mark is ignored.
// TYPOGRAPHIC QUOTES (Marco, 8 Dec) — the editors may type straight quotes,
// or by keyboard habit an opening quote where a closing one is meant
// (“…“, as German „…“): on the site straight ' and " become ‘ ’ “ ” by
// where they stand — opening at the start, after a space, a bracket, a
// dash or a slash; closing elsewhere (an apostrophe in a word, or before a
// figure as in ’90s, is a closing one) — and an opening “ or ‘ that ends a
// word (before a space, punctuation or the end) is turned round, unless a
// German „ or ‚ opened it. Over a whole block, across its italics and
// links; one character for one, so the spans keep their lengths. The CMS
// keeps what was typed.
const OPENS_AFTER = /[\s([{\u2013\u2014/]/u;
const ENDS_BEFORE = /[\s.,;:!?)\]}…\u2013\u2014]/u;
function quotes(texts: string[]): string[] {
  const s = [...texts.join('')];
  const low = {'“': false, '‘': false}; // a German „ or ‚ is open
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const before = s[i - 1];
    const after = s[i + 1];
    const opening = before === undefined || OPENS_AFTER.test(before);
    if (ch === '„') low['“'] = true;
    else if (ch === '‚') low['‘'] = true;
    else if (ch === '"') s[i] = opening ? '“' : '”';
    else if (ch === "'") s[i] = opening && !/\d/.test(after ?? '') ? '‘' : '’';
    else if (ch === '“' || ch === '‘') {
      if (low[ch]) low[ch] = false;
      else if (!opening && (after === undefined || ENDS_BEFORE.test(after))) s[i] = ch === '“' ? '”' : '’';
    }
  }
  let at = 0;
  return texts.map((t) => {
    const n = [...t].length;
    const part = s.slice(at, at + n).join('');
    at += n;
    return part;
  });
}
const quoted = (text: string) => quotes([text])[0];

function inlines(block: PtBlock, notes?: Inline[][]): Inline[] {
  const out: Inline[] = [];
  const push = (part: Inline) => {
    const last = out.at(-1);
    if (typeof part === 'string') {
      if (!part) return;
      if (typeof last === 'string') out[out.length - 1] = last + part;
      else out.push(part);
    } else if ('em' in part && last && typeof last === 'object' && 'em' in last) last.em += part.em;
    else out.push(part);
  };
  const defs = new Map((block.markDefs ?? []).map((d) => [d._key, d]));
  const spans = block.children ?? [];
  const texts = quotes(spans.map((span) => span.text ?? ''));
  spans.forEach((span, i) => {
    const marks = span.marks ?? [];
    const link = marks.map((m) => defs.get(m)).find((d) => d?._type === 'link');
    const href = link && (link.href ?? articleHref(link.article));
    if (href) push({link: texts[i], href});
    else if (marks.includes('em')) push({em: texts[i]});
    else push(texts[i]);
    // a note: after the last span that carries it
    for (const m of marks) {
      const note = defs.get(m);
      if (note?._type !== 'footnote' || !notes || (spans[i + 1]?.marks ?? []).includes(m)) continue;
      notes.push(simpleParts(note.text));
      push({note: notes.length});
    }
  });
  return out;
}
// Short text (an abstract, a caption, a note): its paragraphs as one, a
// line break between them
function simpleParts(text: Pt): Inline[] {
  const blocks = (text ?? []).filter((b): b is PtBlock => b._type === 'block');
  return blocks.flatMap((b, i) => [...(i ? ['\n'] : []), ...inlines(b)]).reduce<Inline[]>((out, part) => {
    const last = out.at(-1);
    if (typeof part === 'string' && typeof last === 'string') out[out.length - 1] = last + part;
    else out.push(part);
    return out;
  }, []);
}
const simple = (text: Pt) => (text?.length ? tidy(simpleParts(text)) : undefined);
const plain = (block: PtBlock) => quotes((block.children ?? []).map((s) => s.text ?? '')).join('');
// A caption's line breaks (Enter or Shift+Enter in the Studio; Marco, 10
// Dec): each one as typed — two in a row, an empty line —, none at its
// start or end
function lineBreaks(parts: Inline[]): Inline[] {
  const lines = (t: string) => t.replace(/[^\S\n]*\n[^\S\n]*/g, '\n');
  const out = parts.map((p) => (typeof p === 'string' ? lines(p) : 'em' in p ? {em: lines(p.em)} : p));
  const [first, last] = [out[0], out.at(-1)];
  if (typeof first === 'string') out[0] = first.trimStart();
  if (typeof last === 'string') out[out.length - 1] = last.trimEnd();
  return out.filter((p) => p !== '');
}

// An image in a text
function figureOf(f: Doc): Figure | undefined {
  const image = shown(f);
  if (!image) return undefined; // (an image without its file: nothing to show)
  return {
    ...(f.label && {label: f.label}),
    ...(f.alt && {alt: f.alt}),
    ratio: ratioOf(image),
    caption: lineBreaks(simpleParts(f.caption)),
    image,
    ...(f.place === 'text' && {inText: true})
  };
}

// A long text (a contribution's, an editors' note's): its blocks and its notes
function textOf(text: Pt): {body: Block[]; notes: Inline[][]} {
  const notes: Inline[][] = [];
  const body: Block[] = [];
  for (const b of text ?? []) {
    if (b._type === 'figure') {
      const figure = figureOf(b);
      if (figure) body.push({figure});
    } else if (b._type === 'gallery') {
      // (always in the text; its images that have their file)
      const gallery = (((b as Doc).images ?? []) as Doc[])
        .map(figureOf)
        .filter((f): f is Figure => !!f)
        .map((f) => ({...f, inText: true}));
      if (gallery.length) body.push({gallery});
    } else if (b._type === 'block') {
      const block = b as PtBlock;
      if (block.style === 'h3') body.push({heading: plain(block)});
      else if (block.style === 'blockquote') body.push({quote: tidy(inlines(block, notes))});
      else body.push(tidy(inlines(block, notes)));
    }
  }
  return {body, notes};
}

// A text of the news, About, Imprint, Privacy: as a long text, with lists
// (a run of list items → one list), without figures and notes
function newsText(text: Pt): NewsBlock[] {
  const out: NewsBlock[] = [];
  for (const b of text ?? []) {
    // a row of logos (Logos blocks one after the other: one row)
    if (b._type === 'logos') {
      const logos = logosOf(b);
      const last = out.at(-1);
      if (last && typeof last === 'object' && 'logos' in last) last.logos.push(...logos);
      else if (logos.length) out.push({logos});
      continue;
    }
    if (b._type !== 'block') continue;
    const block = b as PtBlock;
    const parts = tidy(inlines(block));
    const last = out.at(-1);
    if (block.listItem) {
      const numbered = block.listItem === 'number';
      if (last && typeof last === 'object' && !Array.isArray(last) && 'list' in last && !!last.numbered === numbered)
        last.list.push(parts);
      else out.push({list: [parts], ...(numbered && {numbered})});
    } else if (block.style === 'h3') out.push({heading: plain(block)});
    else if (block.style === 'blockquote') out.push({quote: parts});
    else out.push(parts);
  }
  return out;
}

// Lines of a credit (one per line, Shift+Enter): a name, or a name with
// its site's address
function lines(text: Pt): CreditLine[] {
  const out: CreditLine[] = [];
  let line: Inline[] = [];
  const end = () => {
    const link = line.find((p) => typeof p === 'object' && 'link' in p) as {link: string; href: string} | undefined;
    const words = line.map((p) => (typeof p === 'string' ? p : 'em' in p ? p.em : 'link' in p ? p.link : '')).join('').trim();
    if (words) out.push(link ? {text: words, href: link.href} : words);
    line = [];
  };
  for (const part of simpleParts(text)) {
    if (typeof part !== 'string') {
      line.push(part);
      continue;
    }
    const [first, ...rest] = part.split('\n');
    line.push(first);
    for (const piece of rest) {
      end();
      line.push(piece);
    }
  }
  end();
  return out;
}

// The people: their URL names by their ids in the CMS
const personSlug = new Map(byType('person').map((p) => [p._id, p.slug.current as string]));

function contributionOf(c: Doc): Contribution {
  const text = c.text?.length ? textOf(c.text) : undefined;
  const page = parseInt(c.pages);
  const pdf = c.pdf?.asset?._ref && files.get(c.pdf.asset._ref);
  return {
    title: quoted(c.title),
    slug: c.slug.current,
    people: (c.people ?? []).map((r: Doc) => personSlug.get(r._ref) ?? r._ref),
    ...((c.kind === 'photoEssay' || c.kind === 'conversation') && {kind: c.kind}),
    ...(shown(c.cover) && {cover: shown(c.cover)}),
    ...(c.spreads?.length && {spreads: (c.spreads as Doc[]).map(spreadOf).filter(Boolean) as Spread[]}),
    ...(page && {page}),
    ...(pdf && {pdf: pdf.url, pdfSize: pdf.size}),
    ...(c.doi && {doi: c.doi}),
    ...(c.abstract?.length && {abstract: simple(c.abstract)}),
    ...(text && {body: text.body, notes: text.notes})
  };
}

const CREDITS = ['projectManagement', 'copyediting', 'proofreading', 'production', 'reproductions', 'printing'] as const;

function issueOf(i: Doc): Issue {
  const e = i.editorial;
  const editorial = e?.text?.length ? textOf(e.text) : undefined;
  const page = parseInt(e?.pages);
  const pdf = i.pdf?.asset?._ref && files.get(i.pdf.asset._ref);
  const notePdf = e?.pdf?.asset?._ref && files.get(e.pdf.asset._ref);
  return {
    slug: i.slug.current,
    number: i.number,
    title: quoted(i.title),
    date: i.season ?? '',
    abstract: simple(i.abstract) ?? '',
    ...(shown(i.cover) && {cover: shown(i.cover)}),
    ...(e && {
      editorial: {
        ...(page && {page}),
        ...(e.doi && {doi: e.doi}),
        ...(editorial && {body: editorial.body, notes: editorial.notes}),
        ...(shown(e.cover) && {cover: shown(e.cover)}),
        ...(notePdf && {pdf: notePdf.url, pdfSize: notePdf.size})
      }
    }),
    publication: {
      editedBy: i.editedBy ?? '',
      designedBy: i.designedBy ?? '',
      ...(i.designedByUrl && {designedByUrl: i.designedByUrl}),
      ...(i.publisher && {publisher: i.publisher}),
      ...(i.publisherPlace && {publisherPlace: i.publisherPlace}),
      ...Object.fromEntries(CREDITS.filter((k) => i[k]?.length).map((k) => [k, lines(i[k])])),
      pages: i.pageCount ? String(i.pageCount) : '',
      format: i.format ?? '',
      ...(i.language && {language: i.language}),
      ...(i.isbn && {isbn: i.isbn}),
      ...(i.doi && {doi: i.doi}),
      ...(i.buyUrl && {buyUrl: i.buyUrl}),
      ...((i.pdfUrl || pdf) && {pdfUrl: i.pdfUrl ?? pdf.url}),
      forthcoming: i.availability === 'forthcoming'
    },
    contributions: (i.contributions ?? []).map(contributionOf)
  };
}

const KINDS: Record<string, string> = {news: 'News', event: 'Event', openCall: 'Open call'};

// A caption with a credit after it: "The opening. Photographs by …"
function credited(caption: Inline[], credit: string): Inline[] {
  const last = caption.at(-1);
  const end = typeof last === 'string' ? last : last && 'em' in last ? last.em : last && 'link' in last ? last.link : '';
  if (!end.trim()) return [...caption, credit];
  return [...caption, (/[.!?…:]\s*$/.test(end) ? ' ' : '. ') + credit];
}

function postOf(p: Doc): Post {
  const related = p.relatedIssue?._ref && issueDocs.find((i) => i._id === p.relatedIssue._ref);
  // each image with its credit after its caption, in the gallery: its own,
  // else the item's Image credit (one line for all; Marco, 8 Dec)
  const credit = typeof p.imageCredit === 'string' ? p.imageCredit.trim() : '';
  const images = (p.images ?? []).flatMap((f: Doc) => {
    const figure = figureOf(f);
    const line = (typeof f.credit === 'string' && f.credit.trim()) || credit;
    return !figure ? [] : [line ? {...figure, caption: credited(figure.caption, quoted(line)), credit: quoted(line)} : figure];
  });
  return {
    slug: p.slug.current,
    kind: KINDS[p.kind] ?? 'News',
    date: p.date,
    title: simple(p.title) ?? '',
    ...(p.text?.length && {body: newsText(p.text)}),
    ...(p.time?.trim() && {time: p.time.trim()}),
    ...(p.place?.trim() && {place: p.place.trim()}),
    ...(related && {issue: {number: related.number, title: quoted(related.title), slug: related.slug.current}}),
    ...(p.link && {link: p.link}),
    ...(images.length && {images})
  };
}

function highlightOf(h: Doc): Highlight | undefined {
  const issue = (ref?: string) => issueDocs.find((i) => i._id === ref)?.slug.current;
  // its own text, in place of the abstract (an issue's, an article's: 8 Dec)
  const text = simple(h.text);
  const own = text ? {text} : {};
  if (h._type === 'issueHighlight') {
    // (`h._ref`: until 8 Dec an issue highlight was the bare reference)
    const slug = issue(h.issue?._ref ?? h._ref);
    // its video, in place of its cover (10 Dec): the standard file is
    // the one needed, the sharp one comes with it — unless switched off
    // (the highlight's "Show the cover instead": the files stay in the CMS)
    const small = h.video?.off ? undefined : files.get(h.video?.small?.asset?._ref)?.url;
    const large = files.get(h.video?.large?.asset?._ref)?.url;
    const video = small ? {video: {small, ...(large && {large})}} : {};
    return slug ? {_type: 'issueHighlight', issue: slug, ...own, ...video} : undefined;
  }
  if (h._type === 'newsHighlight') {
    const post = docs.find((d) => d._id === h._ref)?.slug?.current;
    return post ? {_type: 'newsHighlight', post} : undefined;
  }
  const href = articleHref(h.article)?.split('/').filter(Boolean); // ['issues', issue, article]
  return href?.length === 3 ? {_type: 'articleHighlight', issue: href[1], article: href[2], ...own} : undefined;
}

const legalOf = (d: Doc | undefined, slug: string): LegalPage | undefined =>
  d && {
    slug,
    title: d.title ?? '',
    body: newsText(d.text) as LegalPage['body'],
    ...(slug === 'privacy' && {updated: String(d._updatedAt).slice(0, 10)})
  };

const settings = one('siteSettings');
const about = one('about');
// About's With the support of: its logos (a field of its own, shown at the
// bottom of the page)
const supportedBy = about?.supporters?.logos ? logosOf(about.supporters.logos) : [];
const support = one('support');

// Everything, or nothing when the CMS has never been reached
export const cms = issueDocs.length
  ? {
      issues: issueDocs.map(issueOf),
      people: byType('person')
        .map((p) => ({
          slug: p.slug.current as string,
          name: p.name as string,
          sortName: (p.sortName ?? p.name) as string,
          issues: issueDocs
            .filter((i) => (i.contributions ?? []).some((c: Doc) => (c.people ?? []).some((r: Doc) => r._ref === p._id)))
            .map((i) => i.number as number)
        }))
        .toSorted((a, b) => a.sortName.localeCompare(b.sortName, 'en')),
      posts: byType('post').map(postOf).toSorted((a, b) => b.date.localeCompare(a.date)),
      about: {
        text: newsText(about?.text),
        supporters: supportedBy.length
          ? {title: about?.supporters?.title?.trim() || 'With the support of', logos: supportedBy}
          : undefined,
        credits: (about?.credits ?? []).map(
          (r: Doc): Credit => ({
            label: r.label ?? '',
            value: lines(r.value).map((l) => (typeof l === 'string' ? {text: l} : l))
          })
        )
      },
      legal: [legalOf(one('imprint'), 'imprint'), legalOf(one('privacy'), 'privacy')].filter(Boolean) as LegalPage[],
      // Support: its texts in blocks (a short text too: its paragraphs
      // stay paragraphs), the sponsorship's tiers
      support: support && {
        text: newsText(support.text),
        donation: {
          title: (support.donation?.title ?? '') as string,
          subtitle: (support.donation?.subtitle ?? '') as string,
          text: newsText(support.donation?.text),
          amounts: (support.donation?.amounts ?? []) as number[]
        },
        sponsorship: {
          title: (support.sponsorship?.title ?? '') as string,
          subtitle: (support.sponsorship?.subtitle ?? '') as string,
          text: newsText(support.sponsorship?.text),
          tiers: (support.sponsorship?.tiers ?? []).map((t: Doc) => ({label: (t.label ?? '') as string, amount: (t.amount ?? 0) as number}))
        },
        sponsors: {
          title: (support.sponsors?.title ?? '') as string,
          list: (support.sponsors?.list ?? [])
            .filter((s: Doc) => s.name)
            .map((s: Doc) => ({
              name: s.name as string,
              ...(s.affiliation && {affiliation: s.affiliation as string}),
              ...(s.sortAs && {sortAs: s.sortAs as string})
            }))
        },
        currency: (support.currency ?? 'CHF') as string,
        note: simple(support.note) ?? '',
        thanks: newsText(support.thanks)
      },
      home: {
        statement: (settings?.statement ?? '') as string,
        highlights: (settings?.highlights ?? []).map(highlightOf).filter(Boolean) as Highlight[]
      },
      tagline: (settings?.footer ?? '') as string,
      // What the site and its sections say of themselves in a search
      // engine's result and in a link shared (Home and Settings → Search &
      // sharing): only the fields filled in (#lib/head/descriptions.server.ts)
      seo: {
        description: typeof settings?.seo?.description === 'string' ? settings.seo.description.trim() : '',
        sections: Object.fromEntries(
          Object.entries((settings?.seo?.sections ?? {}) as Doc).flatMap(([section, text]) =>
            typeof text === 'string' && text.trim() && !section.startsWith('_') ? [[section, text.trim()]] : []
          )
        ) as Record<string, string>
      }
    }
  : undefined;
