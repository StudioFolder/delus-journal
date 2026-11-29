import {defineField} from 'sanity'

// The Alternative text of an image — the same field wherever an image has
// one (an Image, a Cover image). It is never shown on the page: screen
// readers read it, search engines index it. An image without one gets a
// warning in the Studio, which doesn't stop publishing.
export const alt = defineField({
  name: 'alt',
  title: 'Alternative text',
  type: 'string',
  description:
    'What is seen in the image, in one short sentence — e.g. “Two reservoirs of green water held by dry stone walls.” Read aloud by screen readers and used by search engines; never shown on the page. Don’t repeat the caption.',
  validation: (rule) =>
    rule
      .custom((value, context) =>
        !value?.trim() && (context.parent as {asset?: unknown} | undefined)?.asset
          ? 'No alternative text: screen readers will skip this image.'
          : true,
      )
      .warning(),
})
