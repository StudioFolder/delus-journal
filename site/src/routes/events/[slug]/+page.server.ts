import {error} from '@sveltejs/kit';
import {posts, type Inline} from '#lib/data/fixtures.ts';
import {brief} from '#lib/head/head.ts';
import {plainText} from '#lib/data/format.ts';
import {shareImage} from '#lib/head/scholarly.server.ts';
import type {EntryGenerator, PageServerLoad} from './$types';

// Which URLs to generate (placeholder list until Sanity is connected)
export const entries: EntryGenerator = () => posts.map((x) => ({slug: x.slug}));

// (On the server — the contents are read only there: see #lib/data/fixtures.ts,
// THE CONTENTS STAY ON THE SERVER. What is returned is written into the page.)
// (The item's text is the section's: +layout.server.ts. Here only its head.)
export const load: PageServerLoad = ({params}) => {
  const post = posts.find((x) => x.slug === params.slug);
  if (!post) error(404);
  // The page's head: the item's title, and how its text opens
  const opening = post.body?.find((b): b is string | Inline[] => typeof b === 'string' || Array.isArray(b));
  // (`head`: its first image, for a link shared — scholarly.server.ts)
  return {title: plainText(post.title), description: brief(opening), head: {image: shareImage(post.images?.[0]?.image)}};
};
