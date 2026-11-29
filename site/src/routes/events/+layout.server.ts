// (On the server — the contents are read only there: see #lib/data/fixtures.ts,
// THE CONTENTS STAY ON THE SERVER. What is returned is written into the page.)
// The news, newest first: the list and every text (the section shows
// them all, one under the other)
import {posts} from '#lib/data/fixtures.ts';

export const load = () => ({posts});
