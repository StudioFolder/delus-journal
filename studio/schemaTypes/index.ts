import {figure} from './objects/figure'
import {articleLink, newsText, pageText, logos, simpleText, richText, titleText} from './objects/text'
import {contribution} from './objects/contribution'
import {issue} from './documents/issue'
import {person} from './documents/person'
import {post} from './documents/post'
import {supportRequest} from './documents/supportRequest'
import {about, support, shop, imprint, privacy, siteSettings} from './singletons/pages'

export const singletonTypes = new Set(['about', 'support', 'shop', 'imprint', 'privacy', 'siteSettings'])

// Made only by the site's form, never in the Studio (a request made here would
// get an ID without a dot, readable by anyone: see supportRequest.ts)
export const formOnlyTypes = new Set(['supportRequest'])

export const schemaTypes = [
  figure,
  articleLink,
  simpleText,
  titleText,
  richText,
  newsText,
  pageText,
  logos,
  contribution,
  issue,
  person,
  post,
  supportRequest,
  about,
  support,
  shop,
  imprint,
  privacy,
  siteSettings,
]
