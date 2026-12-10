import {defineArrayMember, defineField, defineType} from 'sanity'

export const about = defineType({
  name: 'about',
  title: 'About',
  type: 'document',
  fields: [
    defineField({name: 'text', title: 'Text', type: 'newsText'}),
    defineField({
      name: 'supporters',
      title: 'With the support of',
      type: 'object',
      description: 'At the bottom of the page, under the text: a title and a row of logos.',
      fields: [
        defineField({name: 'title', title: 'Title', type: 'string', initialValue: 'With the support of'}),
        defineField({name: 'logos', title: 'Logos', type: 'logos'}),
      ],
    }),
    defineField({
      name: 'credits',
      title: 'Credits',
      type: 'array',
      description: 'Rows such as Editors, Graphic design, Publisher, Contact',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'creditRow',
          fields: [
            defineField({name: 'label', title: 'Label', type: 'string'}),
            defineField({name: 'value', title: 'Value', type: 'simpleText'}),
          ],
          preview: {select: {title: 'label'}},
        }),
      ],
    }),
  ],
  preview: {prepare: () => ({title: 'About'})},
})

// Support: the page that asks readers to support DELUS. Its text, then two
// forms — a donation (amounts to choose from, or another) and a
// sponsorship (fixed tiers) — the note by their button, the text shown
// once a form is sent, and the list of current sponsors. What people send is kept apart, as
// Support requests.
export const support = defineType({
  name: 'support',
  title: 'Support',
  type: 'document',
  fields: [
    defineField({name: 'text', title: 'Text', type: 'newsText', description: 'Opens the page, above the two forms.'}),
    defineField({
      name: 'donation',
      title: 'Donation',
      type: 'object',
      fields: [
        defineField({name: 'title', title: 'Title', type: 'string', initialValue: 'Make a Donation'}),
        defineField({
          name: 'subtitle',
          title: 'Subtitle',
          type: 'string',
          description: 'Under the title, on the band (e.g. For individuals)',
        }),
        defineField({name: 'text', title: 'Text', type: 'simpleText'}),
        defineField({
          name: 'amounts',
          title: 'Amounts',
          type: 'array',
          description: 'The amounts offered, in this order. Anyone can also type another.',
          of: [defineArrayMember({type: 'number', validation: (r) => r.required().integer().positive()})],
          initialValue: [5, 10, 25, 50],
        }),
      ],
    }),
    defineField({
      name: 'sponsorship',
      title: 'Sponsorship',
      type: 'object',
      fields: [
        defineField({name: 'title', title: 'Title', type: 'string', initialValue: 'Become a Sponsor'}),
        defineField({
          name: 'subtitle',
          title: 'Subtitle',
          type: 'string',
          description: 'Under the title, on the band (e.g. For organisations)',
        }),
        defineField({name: 'text', title: 'Text', type: 'simpleText'}),
        defineField({
          name: 'tiers',
          title: 'Tiers',
          type: 'array',
          description: 'The amounts a sponsor chooses from, in this order.',
          of: [
            defineArrayMember({
              type: 'object',
              name: 'tier',
              fields: [
                defineField({
                  name: 'label',
                  title: 'For',
                  type: 'string',
                  description: 'e.g. Offices with less than 10 employees',
                  validation: (r) => r.required(),
                }),
                defineField({
                  name: 'amount',
                  title: 'Amount',
                  type: 'number',
                  validation: (r) => r.required().integer().positive(),
                }),
              ],
              preview: {
                select: {title: 'label', amount: 'amount'},
                prepare: ({title, amount}) => ({title, subtitle: amount === undefined ? '' : String(amount)}),
              },
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'sponsors',
      title: 'Sponsors',
      type: 'object',
      description: 'The list of current sponsors: the third item on the band. Added by hand once a sponsorship is paid.',
      fields: [
        defineField({name: 'title', title: 'Title', type: 'string', initialValue: 'Current Sponsors'}),
        defineField({
          name: 'list',
          title: 'List',
          type: 'array',
          description:
            'Shown in alphabetical order by surname, whatever the order here. The names first, then the affiliation (if any).',
          of: [
            defineArrayMember({
              type: 'object',
              name: 'sponsor',
              fields: [
                defineField({
                  name: 'name',
                  title: 'Name',
                  type: 'string',
                  description: 'A person, people, or the office when no one is named (e.g. Daniel Rea)',
                  validation: (r) => r.required(),
                }),
                defineField({
                  name: 'affiliation',
                  title: 'Affiliation',
                  type: 'string',
                  description: 'Optional (e.g. Periscope)',
                }),
                defineField({
                  name: 'sortAs',
                  title: 'Sort as',
                  type: 'string',
                  description:
                    'Only where the surname is not the last word of the (first) name: e.g. Burckhardt for the Lucius und Annemarie Burckhardt Stiftung',
                }),
              ],
              preview: {select: {title: 'name', subtitle: 'affiliation'}},
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'currency',
      title: 'Currency',
      type: 'string',
      initialValue: 'CHF',
      description: 'Of every amount on the page.',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'note',
      title: 'Note by the button',
      type: 'simpleText',
      description: 'One line, beside the button that sends the form: what follows (the invoice, how to pay it).',
    }),
    defineField({
      name: 'thanks',
      title: 'Thank-you text',
      type: 'simpleText',
      description: 'Shown in place of the form once it is sent.',
    }),
  ],
  preview: {prepare: () => ({title: 'Support'})},
})

export const shop = defineType({
  name: 'shop',
  title: 'Shop',
  type: 'document',
  description: 'The grid of issues is generated from the issues themselves.',
  fields: [defineField({name: 'intro', title: 'Intro', type: 'simpleText'})],
  preview: {prepare: () => ({title: 'Shop'})},
})

// Imprint and Privacy: reached from the footer (desktop) and the menu
// (phone), laid out as News. The text's headings (style Heading) open
// its sections.
export const imprint = defineType({
  name: 'imprint',
  title: 'Imprint',
  type: 'document',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string', initialValue: 'Imprint'}),
    defineField({
      name: 'text',
      title: 'Text',
      type: 'pageText',
      description:
        'Each section opens with a Heading (e.g. Published by, Contact, Rights). For a row of logos (e.g. under Funding): + → Logos.',
    }),
  ],
  preview: {prepare: () => ({title: 'Imprint'})},
})

export const privacy = defineType({
  name: 'privacy',
  title: 'Privacy',
  type: 'document',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string', initialValue: 'Privacy'}),
    defineField({
      name: 'text',
      title: 'Text',
      type: 'newsText',
      description:
        'Each section opens with a Heading (e.g. Hosting, Visit statistics, Newsletter). "Last updated" is added by the site, with the day this page was last published.',
    }),
  ],
  preview: {prepare: () => ({title: 'Privacy'})},
})

// A highlight's own text, shown on the home page instead of the abstract
// of its issue or article (8 Dec)
const shorterText = {
  title: 'Shorter text',
  type: 'simpleText',
  description: 'Optional: shown on the home page instead of the abstract. Leave empty to show the abstract.',
} as const

// An issue highlight's video, played across the whole background of the
// home page in place of the issue's cover (10 Dec, Marco) — not on phones,
// which always show the cover. Two files, made from the filmed original
// by docs/sources/video-import/convert.py: the standard one (H.264,
// 1920 px), which every browser plays, and the sharp one (HEVC, 2560 px),
// used where the browser plays it and the screen needs it.
// A switch puts the cover back without removing the files (10 Dec).
const video = defineField({
  name: 'video',
  title: 'Video',
  type: 'object',
  description:
    'Optional: plays across the whole background of the home page, in place of the cover. Phones always show the cover. Upload the two files made by the conversion.',
  fields: [
    defineField({
      name: 'off',
      title: 'Show the cover instead',
      type: 'boolean',
      initialValue: false,
      description: 'On: the home page shows the cover, and the files stay here for later.',
    }),
    defineField({
      name: 'small',
      title: 'Standard file',
      type: 'file',
      options: {accept: 'video/mp4'},
      description: 'The file ending in _1080.mp4 — the one every browser plays.',
    }),
    defineField({
      name: 'large',
      title: 'Sharp file',
      type: 'file',
      options: {accept: 'video/mp4'},
      description: 'The file ending in _1440.mp4 — shown on large and dense screens.',
    }),
  ],
  validation: (r) =>
    r.custom((value?: {small?: {asset?: unknown}; large?: {asset?: unknown}}) =>
      value?.large?.asset && !value?.small?.asset
        ? 'Add the standard file too (_1080.mp4): without it the video is not shown'
        : true
    ),
})

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Home and Settings',
  type: 'document',
  fields: [
    defineField({name: 'statement', title: 'Homepage statement', type: 'text', rows: 3}),
    // What the home page shows, one at a time, in this order. Only three
    // kinds of content can be a highlight: an issue, a news item (a post)
    // or an article (picked inside its issue, as for a link). The site
    // shows each kind with its own block: an issue its number with Buy
    // (from its Publisher’s link) or "forthcoming", and its abstract.
    // An issue or an article can have a Shorter text of its own, shown
    // instead of its abstract (8 Dec, Marco). An issue can have a Video,
    // played behind the page in place of its cover (10 Dec, Marco).
    defineField({
      name: 'highlights',
      title: 'Highlights',
      type: 'array',
      description:
        'What the home page shows, one at a time, in this order: up to five. Only issues, news and articles can be highlights.',
      validation: (r) => r.max(5).error('Up to five highlights'),
      of: [
        defineArrayMember({
          type: 'object',
          name: 'issueHighlight',
          title: 'Issue',
          fields: [
            defineField({
              name: 'issue',
              title: 'Issue',
              type: 'reference',
              to: [{type: 'issue'}],
              validation: (r) => r.required().error('Choose an issue'),
            }),
            defineField({name: 'text', ...shorterText}),
            video,
          ],
          preview: {
            select: {number: 'issue.number', title: 'issue.title', season: 'issue.season', media: 'issue.cover'},
            prepare: ({number, title, season, media}) => ({
              title: number === undefined ? 'Issue' : `Issue ${String(number).padStart(2, '0')} — ${title ?? ''}`,
              subtitle: season,
              media,
            }),
          },
        }),
        defineArrayMember({type: 'reference', name: 'newsHighlight', title: 'News', to: [{type: 'post'}]}),
        defineArrayMember({
          type: 'object',
          name: 'articleHighlight',
          title: 'Article',
          fields: [
            defineField({
              name: 'article',
              title: 'Article',
              type: 'articleLink',
              validation: (r) =>
                r.custom((value?: {issue?: unknown; key?: string}) =>
                  value?.issue && value?.key
                    ? true
                    : 'Choose an article (for a whole issue, add an Issue instead)'
                ),
            }),
            defineField({name: 'text', ...shorterText}),
          ],
          preview: {
            select: {
              number: 'article.issue.number',
              key: 'article.key',
              contributions: 'article.issue.contributions',
            },
            prepare({number, key, contributions}) {
              const issue = `Issue ${String(number ?? 0).padStart(2, '0')}`
              const title =
                key === 'editorial'
                  ? 'A Note from the Editors'
                  : (contributions as {_key: string; title?: string}[] | undefined)?.find((c) => c._key === key)
                      ?.title
              return {title: title ?? 'Article', subtitle: number === undefined ? 'Article' : `Article · ${issue}`}
            },
          },
        }),
      ],
    }),
    defineField({name: 'footer', title: 'Footer text', type: 'string', initialValue: 'Journal for Landscape and Urban Studies'}),
    defineField({
      name: 'social',
      title: 'Social links',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'socialLink',
          fields: [
            defineField({name: 'label', title: 'Label', type: 'string'}),
            defineField({name: 'url', title: 'URL', type: 'url'}),
          ],
        }),
      ],
    }),
    defineField({
      name: 'seo',
      title: 'Search & sharing',
      type: 'object',
      description:
        'What search engines and shared links show under a page’s title. Never shown on the site itself.',
      fields: [
        defineField({name: 'title', title: 'Site title', type: 'string'}),
        defineField({
          name: 'description',
          title: 'Description',
          type: 'text',
          rows: 3,
          description:
            'The site as a whole (the home page). One or two sentences, up to about 155 characters. Empty: the opening of the homepage statement.',
          validation: (r) => r.max(160).warning('Longer than 160 characters: it will be cut at a word’s end'),
        }),
        defineField({name: 'image', title: 'Sharing image', type: 'image'}),
        defineField({
          name: 'sections',
          title: 'Descriptions of the sections',
          type: 'object',
          description:
            'One for each section’s page: one or two sentences, up to about 155 characters. Empty: the site’s own text. (An issue, an article and a news item take theirs from their abstract or opening.)',
          fields: (
            [
              ['about', 'About'],
              ['issues', 'Issues'],
              ['contributors', 'Contributors'],
              ['events', 'What’s On'],
              ['support', 'Support'],
              ['imprint', 'Imprint'],
              ['privacy', 'Privacy'],
            ] as const
          ).map(([name, title]) =>
            defineField({
              name,
              title,
              type: 'text',
              rows: 2,
              validation: (r) => r.max(160).warning('Longer than 160 characters: it will be cut at a word’s end'),
            }),
          ),
        }),
      ],
    }),
  ],
  preview: {prepare: () => ({title: 'Home and Settings'})},
})
