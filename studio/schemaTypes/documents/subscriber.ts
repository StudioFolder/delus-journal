import {defineField, defineType} from 'sanity'

// A NEWSLETTER SUBSCRIBER: an address typed in the newsletter's field (the
// About page), kept for the editors — there is no newsletter service yet
// (10 Dec 2026): the list is only collected here. Written only by the site
// (the Worker, with a token), never made in the Studio. Its ID has a dot
// (subscriber.<the address's SHA-256>): Sanity lets anonymous readers see
// only documents whose ID has none, so the list stays private although the
// dataset is public (and the site never reads it); made from the address,
// so an address sent twice is kept once. Nothing to edit: to take someone
// off the list, delete their document.

export const subscriber = defineType({
  name: 'subscriber',
  title: 'Newsletter subscriber',
  type: 'document',
  liveEdit: true,
  fields: [
    defineField({name: 'email', title: 'Email', type: 'string', readOnly: true}),
    defineField({name: 'received', title: 'Subscribed', type: 'datetime', readOnly: true}),
  ],
  orderings: [{title: 'Subscribed, newest first', name: 'receivedDesc', by: [{field: 'received', direction: 'desc'}]}],
  preview: {
    select: {email: 'email', received: 'received'},
    prepare: ({email, received}) => ({
      title: email || 'Subscriber',
      subtitle: received ? new Date(received).toLocaleDateString('en-GB') : '',
    }),
  },
})
