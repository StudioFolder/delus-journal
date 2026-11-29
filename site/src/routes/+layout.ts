import type {Whole} from './site.json/+server.ts';
import type {LayoutLoad} from './$types';

// What every page needs from the contents (routes/site.json): read once,
// when the site is opened
export const load: LayoutLoad = async ({fetch}) => ({site: (await (await fetch('/site.json')).json()) as Whole});

// Every page is generated in advance as static HTML
export const prerender = true;
// /about/ → about/index.html: works on any host without server rules
export const trailingSlash = 'always';
