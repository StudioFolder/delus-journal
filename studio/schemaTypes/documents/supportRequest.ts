import {defineField, defineType} from 'sanity'

// A SUPPORT REQUEST: what someone sent with the Support page's form, kept
// for the editors. Written only by the site's form (the Worker, with a
// token), never made in the Studio. Its ID has a dot
// (supportRequest.<uuid>): Sanity lets anonymous readers see only
// documents whose ID has none, so these stay private although the dataset
// is public (and the site never reads them). What was sent can't be
// changed here; the status and the notes are the editors'. Edits are saved
// as they're made (no Publish).

export const statuses = [
  {title: 'New', value: 'new'},
  {title: 'Invoiced', value: 'invoiced'},
  {title: 'Paid', value: 'paid'},
]

const kinds = [
  {title: 'Donation', value: 'donation'},
  {title: 'Sponsorship', value: 'sponsorship'},
]

const sent = (name: string, title: string, type = 'string') =>
  defineField({name, title, type, readOnly: true, fieldset: 'request'})

export const supportRequest = defineType({
  name: 'supportRequest',
  title: 'Support request',
  type: 'document',
  liveEdit: true,
  fieldsets: [{name: 'request', title: 'What was sent'}],
  fields: [
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      options: {list: statuses, layout: 'radio', direction: 'horizontal'},
      initialValue: 'new',
    }),
    defineField({name: 'notes', title: 'Notes', type: 'text', rows: 3, description: 'For the editors only.'}),
    defineField({
      name: 'kind',
      title: 'Type',
      type: 'string',
      options: {list: kinds, layout: 'radio', direction: 'horizontal'},
      readOnly: true,
      fieldset: 'request',
    }),
    sent('received', 'Received', 'datetime'),
    sent('amount', 'Amount', 'number'),
    sent('currency', 'Currency'),
    sent('tier', 'Tier'),
    sent('organisation', 'Organisation'),
    sent('vat', 'VAT number'),
    sent('name', 'Name'),
    sent('surname', 'Surname'),
    sent('email', 'Email'),
    sent('address', 'Invoice address'),
    sent('postcode', 'Postcode'),
    sent('city', 'City'),
    sent('country', 'Country'),
    sent('region', 'State / Province'),
    sent('web', 'Website'),
    sent('message', 'Message', 'text'),
  ],
  orderings: [{title: 'Received, newest first', name: 'receivedDesc', by: [{field: 'received', direction: 'desc'}]}],
  preview: {
    select: {
      name: 'name',
      surname: 'surname',
      organisation: 'organisation',
      amount: 'amount',
      currency: 'currency',
      kind: 'kind',
      received: 'received',
    },
    prepare: ({name, surname, organisation, amount, currency, kind, received}) => ({
      title: organisation || [name, surname].filter(Boolean).join(' ') || 'Support request',
      subtitle: [
        kinds.find((k) => k.value === kind)?.title,
        amount === undefined ? '' : `${amount} ${currency ?? ''}`.trim(),
        received ? new Date(received).toLocaleDateString('en-GB') : '',
      ]
        .filter(Boolean)
        .join(' · '),
    }),
  },
})
