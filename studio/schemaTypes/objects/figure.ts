import {defineField, defineType} from 'sanity'

// An image with caption and credit — used everywhere images appear
export const figure = defineType({
  name: 'figure',
  title: 'Image',
  type: 'image',
  options: {hotspot: true},
  fields: [
    defineField({
      name: 'alt',
      title: 'Alternative text',
      type: 'string',
      description: 'Short description for screen readers and search engines.',
    }),
    defineField({
      name: 'label',
      title: 'Figure letter',
      type: 'string',
      description: 'In an article: the letter the text refers to, e.g. A for (FIG. A). Leave empty when the text doesn’t refer to the image, and elsewhere.',
    }),
    // Only in the text of an article or an editors' note (not in a photo
    // essay's grid, a cover, a news item)
    defineField({
      name: 'place',
      title: 'Place',
      type: 'string',
      description:
        'In the margin: small, beside the text, level with the line that names it (FIG. A). In the text: large, across the column, between the paragraphs — for images that need to be seen bigger, or when there are too many for the margin. (A photo essay ignores this: its images are all in the grid.)',
      options: {
        list: [
          {title: 'In the margin', value: 'margin'},
          {title: 'In the text', value: 'text'},
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'margin',
      hidden: ({path}) => !['contributions', 'editorial'].includes(String(path[0])) || !path.includes('text'),
    }),
    // Formatted (italics for titles, links), not plain text
    defineField({name: 'caption', title: 'Caption', type: 'simpleText'}),
    defineField({name: 'credit', title: 'Credit', type: 'string'}),
  ],
  preview: {
    select: {label: 'label', caption: 'caption', subtitle: 'credit', media: 'asset'},
    prepare: ({label, caption, subtitle, media}) => ({
      title: [label, (caption?.[0]?.children ?? []).map((c: any) => c.text).join('')].filter(Boolean).join(' — '),
      subtitle,
      media,
    }),
  },
})
