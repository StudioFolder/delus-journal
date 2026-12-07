import type {StructureResolver} from 'sanity/structure'
import {statuses} from './schemaTypes/documents/supportRequest'

const singleton = (S: any, type: string, title: string) =>
  S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type).title(title))

// What the Support form sent: three lists by status, newest first. Nothing
// can be made here (no + button): requests come only from the site.
const requests = (S: any) =>
  S.listItem()
    .title('Support requests')
    .id('supportRequests')
    .child(
      S.list()
        .title('Support requests')
        .items(
          statuses.map(({title, value}) =>
            S.listItem()
              .title(title)
              .id(value)
              .child(
                S.documentList()
                  .title(title)
                  .schemaType('supportRequest')
                  .filter(
                    value === 'new'
                      ? '_type == "supportRequest" && (status == "new" || !defined(status))'
                      : '_type == "supportRequest" && status == $status'
                  )
                  .params({status: value})
                  .defaultOrdering([{field: 'received', direction: 'desc'}])
                  .initialValueTemplates([])
                  .menuItems([])
              )
          )
        )
    )

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.documentTypeListItem('issue').title('Issues'),
      S.documentTypeListItem('post').title('Events / News'),
      S.documentTypeListItem('person').title('People'),
      S.divider(),
      singleton(S, 'about', 'About'),
      singleton(S, 'support', 'Support'),
      requests(S),
      singleton(S, 'shop', 'Shop'),
      S.divider(),
      singleton(S, 'imprint', 'Imprint'),
      singleton(S, 'privacy', 'Privacy'),
      S.divider(),
      singleton(S, 'siteSettings', 'Home and Settings'),
    ])
