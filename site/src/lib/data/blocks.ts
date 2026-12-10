// The figures of a block of a text: a figure's, a gallery's (its images,
// in their order), or none — for the page, its text and the issue's
// contents alike (no data is read here: safe in the browser)
import type {Block, Figure} from './fixtures.ts';

export const figuresOf = (b: Block): Figure[] =>
  typeof b !== 'object' || Array.isArray(b) ? [] : 'figure' in b ? [b.figure] : 'gallery' in b ? b.gallery : [];
