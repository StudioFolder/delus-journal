import {defineArrayMember, defineField, defineType} from 'sanity'
import {alt} from './alt'

// The URL name made from a title — the same rule as the site's
// (site/src/lib/data/format.ts, slugOf): lower case, accents dropped,
// anything that is not a letter or a figure becomes one hyphen
const slugOf = (title: string) =>
  title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// One entry in an issue's table of contents
export const contribution = defineType({
  name: 'contribution',
  title: 'Contribution',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string', validation: (r) => r.required()}),
    // The article's address: /issues/<issue>/<this>/
    defineField({
      name: 'slug',
      title: 'URL name',
      type: 'slug',
      description: 'Generated from the title; can be shortened. The article is at /issues/<issue>/<URL name>/.',
      options: {
        source: (_doc: any, context: any) => context.parent?.title ?? '',
        slugify: slugOf,
        // Unique within its issue only
        isUnique: (value: string, context: any) =>
          (context.document?.contributions ?? []).filter((c: any) => c?.slug?.current === value).length <= 1,
      },
      validation: (r) =>
        r.required().custom((slug) =>
          slug?.current === 'editorial' ? 'This name is taken by the issue\u2019s editorial page' : true,
        ),
    }),
    defineField({
      name: 'people',
      title: 'Contributor(s)',
      type: 'array',
      of: [defineArrayMember({type: 'reference', to: [{type: 'person'}]})],
      validation: (r) => r.required().min(1),
    }),
    defineField({
      name: 'kind',
      title: 'Type',
      type: 'string',
      description:
        'A photo essay — images first — is shown with all its images together in a grid after the text, instead of small beside the text. A conversation (an interview) has its speakers’ names in the sans serif: write each name in capitals at the start of the paragraph, followed by an em space — in full the first time (JOHANNA JUST), then as initials (JJ).',
      options: {
        list: [
          {title: 'Essay', value: 'essay'},
          {title: 'Photo essay', value: 'photoEssay'},
          {title: 'Conversation', value: 'conversation'},
        ],
        layout: 'radio',
      },
      initialValue: 'essay',
    }),
    defineField({
      name: 'cover',
      title: 'Cover image',
      type: 'image',
      description:
        'The image that stands for the piece in the issue’s contents (the gallery and grid of the issue page). Empty: its first image. To use one of its images: Select → Browse, and pick it (it is not uploaded twice).',
      fields: [alt],
    }),
    defineField({
      name: 'spreads',
      title: 'Spreads',
      type: 'array',
      of: [{type: 'image', options: {hotspot: true}}],
      options: {layout: 'grid'},
      description:
        'Scans of spreads of the piece in print, cut to the pages (no book edge). One of them, at random, is shown full screen behind the Contributors list while the pointer is on its people’s names. The screen cuts their edges: set the hotspot on what must stay in view (the crop is not used).',
    }),
    defineField({name: 'pages', title: 'Pages', type: 'string', description: 'e.g. 15–17'}),
    defineField({name: 'doi', title: 'DOI', type: 'string', description: 'As registered by the publisher, without https://doi.org/ — e.g. 10.61608/9783775758758-001'}),
    defineField({
      name: 'citation',
      title: 'Citation (override)',
      type: 'text',
      rows: 3,
      description:
        'Leave empty to generate it (Chicago style: people, title, journal, issue, season, pages, DOI). Plain text: the journal is set in italics on the site.',
    }),
    defineField({name: 'abstract', title: 'Abstract', type: 'simpleText'}),
    defineField({
      name: 'text',
      title: 'Text',
      type: 'richText',
      description: 'The full text, when it is published on the website: paragraphs, chapter titles (Heading), quotes, footnotes.',
    }),
    defineField({
      name: 'pdf',
      title: 'PDF',
      type: 'file',
      options: {accept: 'application/pdf'},
      description: 'The article as a PDF, for "Download" on its page. Its size is shown with it, from the file.',
    }),
    defineField({
      name: 'images',
      title: 'Images',
      type: 'array',
      of: [defineArrayMember({type: 'figure'})],
      options: {layout: 'grid'},
    }),
  ],
  preview: {
    select: {title: 'title', p0: 'people.0.name', p1: 'people.1.name', pages: 'pages', media: 'cover'},
    prepare: ({title, p0, p1, pages, media}) => ({
      title,
      subtitle: [[p0, p1].filter(Boolean).join(', '), pages && `pp. ${pages}`].filter(Boolean).join(' · '),
      media,
    }),
  },
})
