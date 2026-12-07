// (On the server — the contents are read only there: see #lib/data/fixtures.ts.
// What is returned is written into the page.)
import {support} from '#lib/data/fixtures.ts';

export const load = () => ({support});
