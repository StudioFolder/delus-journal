// (On the server — the contents are read only there: see #lib/data/fixtures.ts,
// THE CONTENTS STAY ON THE SERVER. What is returned is written into the page.)
// The issues, newest first, without their articles' texts
import {lean, newestFirst} from '#lib/data/fixtures.ts';
import {describe} from '#lib/head/descriptions.server.ts';

export const load = () => ({issues: newestFirst.map(lean), description: describe('issues')});
