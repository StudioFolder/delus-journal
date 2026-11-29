// (On the server — the contents are read only there: see #lib/data/fixtures.ts,
// THE CONTENTS STAY ON THE SERVER. What is returned is written into the page.)
import {about} from '#lib/data/fixtures.ts';

export const load = () => ({about});
