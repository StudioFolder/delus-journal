// (On the server — the contents are read only there: see #lib/data/fixtures.ts,
// THE CONTENTS STAY ON THE SERVER. What is returned is written into the page.)
import {error} from '@sveltejs/kit';
import {legal} from '#lib/data/fixtures.ts';
import {describe} from '#lib/head/descriptions.server.ts';

export const load = () => {
  const text = legal.find((x) => x.slug === 'privacy');
  if (!text) error(404);
  return {text, description: describe('privacy')};
};
