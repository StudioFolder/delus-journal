import {defineArrayMember, defineField, defineType} from 'sanity'
import {ArticlePicker} from '../../components/ArticlePicker'

// A link to a page of the journal: an issue and, in it, a contribution
// (by its key), the editors' note ("editorial") or nothing (the issue's
// own page). Chosen from one list (components/ArticlePicker.tsx); the
// site turns it into the page's address.
export const articleLink = defineType({
  name: 'articleLink',
  title: 'Article of the journal',
  type: 'object',
  fields: [
    defineField({name: 'issue', type: 'reference', to: [{type: 'issue'}], weak: true}),
    defineField({name: 'key', type: 'string'}),
  ],
  components: {input: ArticlePicker},
})

// A link on some words of a text: to an article of the journal, picked
// from the list, or to a web address — one of the two.
const link = {
  name: 'link',
  title: 'Link',
  type: 'object',
  fields: [
    defineField({
      name: 'article',
      title: 'Article of the journal',
      type: 'articleLink',
      description: 'To link to an article, an editors’ note or an issue of the journal: choose it here.',
    }),
    defineField({
      name: 'href',
      title: 'or a web address',
      type: 'url',
      description: 'For any other link: https://… (or mailto:… for an email address).',
      validation: (r: any) => r.uri({scheme: ['http', 'https', 'mailto']}),
    }),
  ],
  validation: (r: any) =>
    r.custom((value?: {article?: {issue?: unknown}; href?: string}) => {
      const article = Boolean(value?.article?.issue)
      const address = Boolean(value?.href)
      if (article && address) return 'Choose an article or write a web address, not both'
      return article || address || 'Choose an article of the journal or write a web address'
    }),
}

// Short formatted text: italics, bold, links. For abstracts, bios, credits, intros.
export const simpleText = defineType({
  name: 'simpleText',
  title: 'Text',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [{title: 'Normal', value: 'normal'}],
      lists: [],
      marks: {
        decorators: [
          {title: 'Italic', value: 'em'},
        ],
        annotations: [link],
      },
    }),
  ],
})

// A title that can have words in italics (the title of an issue or of a
// work, in a news title): one line, italics only. `plainTitle` gives its
// words alone — for the URL name and for the Studio's lists.
export const titleText = defineType({
  name: 'titleText',
  title: 'Title',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [{title: 'Normal', value: 'normal'}],
      lists: [],
      marks: {decorators: [{title: 'Italic', value: 'em'}], annotations: []},
    }),
  ],
})
export const plainTitle = (title?: {children?: {text?: string}[]}[] | string) =>
  typeof title === 'string'
    ? title
    : (title ?? []).map((block) => (block.children ?? []).map((span) => span.text ?? '').join('')).join(' ').trim()

// Long formatted text with headings, quotes, lists and footnotes. For the
// editorial, the text of a contribution, posts, About.
// A footnote is attached to the word it follows: select the last word
// before the note's number, then Footnote. The site numbers them in order.
// The text itself: paragraphs, headings, quotes, lists; italics, links,
// footnotes
const textBlock = defineArrayMember({
  type: 'block',
  styles: [
    {title: 'Normal', value: 'normal'},
    {title: 'Heading', value: 'h3'},
    {title: 'Quote', value: 'blockquote'},
  ],
  lists: [
    {title: 'Bullet', value: 'bullet'},
    {title: 'Numbered', value: 'number'},
  ],
  marks: {
    decorators: [
      {title: 'Italic', value: 'em'},
    ],
    annotations: [
      link,
      {
        name: 'footnote',
        title: 'Footnote',
        type: 'object',
        fields: [
          // Formatted (italics for titles, links), not plain text
          defineField({
            name: 'text',
            title: 'Footnote text',
            type: 'simpleText',
            validation: (r) => r.required(),
          }),
        ],
      },
    ],
  },
})
// A GALLERY (Marco, 10 Dec): several images in one place of the text,
// shown one at a time, large, between the paragraphs (always in the text,
// never in the margin) — for a piece with more images than its margin
// holds. Each image as a figure: its alternative text, letter, caption,
// credit (its Place doesn't apply here).
const gallery = defineArrayMember({
  type: 'object',
  name: 'gallery',
  title: 'Gallery',
  fields: [
    defineField({
      name: 'images',
      title: 'Images',
      type: 'array',
      of: [defineArrayMember({type: 'figure'})],
      options: {layout: 'grid'},
      description: 'Shown one at a time, large, between the paragraphs; the reader goes from one to the next. Drag several files onto the list to add them at once.',
      validation: (r) => r.min(2).warning('A gallery is for two images or more (one image: add it as an image)'),
    }),
  ],
  preview: {
    select: {images: 'images', media: 'images.0.asset'},
    // (a selected array comes as an object: its keys are its items)
    prepare: ({images, media}) => {
      const n = Object.keys(images ?? {}).length
      return {title: 'Gallery', subtitle: `${n} image${n === 1 ? '' : 's'}`, media}
    },
  },
})
const richMembers = [textBlock, defineArrayMember({type: 'figure'}), gallery]
export const richText = defineType({
  name: 'richText',
  title: 'Text',
  type: 'array',
  of: richMembers,
})

// A text the site lays out as a news text (What's On, Privacy, Support):
// as richText but with no images in it — the site shows none there (a
// news item's images are its own field, between title and text).
export const newsText = defineType({
  name: 'newsText',
  title: 'Text',
  type: 'array',
  of: [textBlock],
})

// The Imprint's text: as newsText, and rows of logos (e.g. the funders',
// under Funding) wherever the editors put them — only there, not in the
// articles' editor. (About has its logos in a field of their own.)
export const pageText = defineType({
  name: 'pageText',
  title: 'Text',
  type: 'array',
  of: [textBlock, defineArrayMember({type: 'logos'})],
})

// A row of logos. The site draws each in the text's colour (so it follows
// the dark and light tone): the file's shapes count, not its colours.
export const logos = defineType({
  name: 'logos',
  title: 'Logos',
  type: 'object',
  fields: [
    defineField({
      name: 'items',
      title: 'Logos',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'logo',
          title: 'Logo',
          type: 'object',
          fields: [
            defineField({
              name: 'image',
              title: 'File',
              type: 'image',
              options: {accept: 'image/svg+xml,image/png'},
              description:
                'SVG (best) or PNG with a transparent background. Drawn in the text’s colour: its shapes count, not its colours.',
              validation: (r) => r.required(),
            }),
            defineField({
              name: 'name',
              title: 'Name',
              type: 'string',
              description: 'Read out by screen readers, e.g. Swiss National Science Foundation.',
              validation: (r) => r.required(),
            }),
            defineField({name: 'link', title: 'Link', type: 'url', description: 'Optional: the site the logo leads to.'}),
          ],
          preview: {select: {title: 'name', subtitle: 'link', media: 'image'}},
        }),
      ],
      validation: (r) => r.min(1),
    }),
  ],
  preview: {
    select: {a: 'items.0.name', b: 'items.1.name', c: 'items.2.name', media: 'items.0.image'},
    prepare: ({a, b, c, media}) => ({title: 'Logos', subtitle: [a, b, c].filter(Boolean).join(' · '), media}),
  },
})
