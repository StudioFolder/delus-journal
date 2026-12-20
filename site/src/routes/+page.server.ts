// (On the server — the contents are read only there: see #lib/data/fixtures.ts,
// THE CONTENTS STAY ON THE SERVER. What is returned is written into the page.)
// The home page: its statement, and its highlights as they are shown
// (lib/home/highlights.ts: an article's reads its abstract and its image).
import {home, issues} from '#lib/data/fixtures.ts';
import {shown} from '#lib/home/highlights.ts';
import {described} from '#lib/head/descriptions.server.ts';
import {homeHead} from '#lib/head/scholarly.server.ts';

// (`head`: what the journal is, for search engines — scholarly.server.ts)
export const load = () => ({statement: home.statement, highlights: home.highlights.map(shown), head: homeHead(issues, described)});
