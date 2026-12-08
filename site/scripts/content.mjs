// Fetches the published contents of the CMS and writes them to
// src/lib/data/cms.generated.json, as the CMS has them: the issues (with
// their contributions), the people, the news, About, Imprint, Privacy and
// Site settings; and the images and files they use (address, size, and
// for an image its pixels and whether it has a transparency) — and, for
// the contributions' spreads only, the tiny blurred copy Sanity makes of
// each image (its lqip: the Contributors page writes them into itself);
// and the logos themselves (About, Imprint), as data addresses: the site draws
// them as CSS masks, which a browser may only load from another site that
// allows it (Sanity's image server doesn't) — written into the page, they
// need no request (an SVG as it is; a PNG at 160 px high).
// src/lib/data/cms.server.ts turns them into the site's shapes.
//
// Run before every build and every `npm run dev` (package.json:
// prebuild, predev), or by hand: npm run content.
// It asks the API itself, not its cache (apicdn), so that a build started
// by a publish has what was just published.
// It never stops a build: if the CMS can't be reached, the file stays as
// it was (it is kept in git for that) and a line says so.
import {writeFileSync} from 'node:fs';

const PROJECT = '485esptu';
const DATASET = 'production';
const TYPES = ['issue', 'person', 'post', 'about', 'support', 'imprint', 'privacy', 'siteSettings'];
const query = `{
  "docs": *[_type in ${JSON.stringify(TYPES)} && !(_id in path("drafts.**"))] | order(_id),
  "images": *[_type == "sanity.imageAsset"] | order(_id) {_id, url, "width": metadata.dimensions.width, "height": metadata.dimensions.height, "alpha": metadata.hasAlpha},
  "files": *[_type == "sanity.fileAsset"] | order(_id) {_id, url, size},
  "previews": *[_type == "sanity.imageAsset" && _id in *[_type == "issue" && !(_id in path("drafts.**"))].contributions[].spreads[].asset._ref] | order(_id) {_id, "lqip": metadata.lqip},
  "logos": *[_type == "sanity.imageAsset" && (_id in *[_type == "imprint" && !(_id in path("drafts.**"))].text[_type == "logos"].items[].image.asset._ref || _id in *[_type == "about" && !(_id in path("drafts.**"))].supporters.logos.items[].image.asset._ref)] | order(_id) {_id, url, extension}
}`;
const out = new URL('../src/lib/data/cms.generated.json', import.meta.url);

// What the site doesn't need: the CMS's own bookkeeping (but the day a
// page was last published: Privacy's "Last updated")
const clean = (value) =>
  Array.isArray(value)
    ? value.map(clean)
    : value && typeof value === 'object'
      ? Object.fromEntries(
          Object.entries(value)
            .filter(([k]) => !['_rev', '_system', '_createdAt'].includes(k))
            .map(([k, v]) => [k, clean(v)])
        )
      : value;

try {
  const url = `https://${PROJECT}.api.sanity.io/v2025-01-01/data/query/${DATASET}?query=${encodeURIComponent(query)}`;
  const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  const {result} = await response.json();
  result.logos = (
    await Promise.all(
      result.logos.map(async ({_id, url, extension}) => {
        const svg = extension === 'svg';
        const file = await fetch(svg ? url : `${url}?h=160&fm=png`, {signal: AbortSignal.timeout(30000)});
        if (!file.ok) return console.warn(`content: logo ${_id} could not be fetched (${file.status})`);
        const data = Buffer.from(await file.arrayBuffer()).toString('base64');
        return {_id, data: `data:image/${svg ? 'svg+xml' : 'png'};base64,${data}`};
      })
    )
  ).filter(Boolean);
  writeFileSync(out, JSON.stringify(clean(result)) + '\n');
  const count = (type) => result.docs.filter((d) => d._type === type).length;
  console.log(
    `content: ${count('issue')} issues, ${count('person')} people, ${count('post')} news items, ${result.images.length} images from the CMS`
  );
} catch (error) {
  console.warn(`content: the CMS could not be reached (${error.message}) — the contents stay as they were`);
}
