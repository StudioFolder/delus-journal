/**
 * THE IMAGE SERVER — how an image of the CMS is asked for at a given
 * width (Sanity's image server: never wider than the file, in the format
 * the browser takes best). Used by Picture.svelte and Backdrop.svelte, so
 * that every image on the site is asked for in the same steps (and one
 * already loaded at a step is found again in the browser's memory).
 */

/** The widths asked of the image server: steps up to the file's own */
export const STEPS = [240, 320, 480, 640, 800, 1024, 1280, 1600, 2000, 2560, 3200, 4000];

/** Whether the image goes through the image server — an SVG (a drawing
 *  exported from the print PDF) is sharp at any size: it is loaded as it is */
export const served = (url: string) => url.includes('cdn.sanity.io') && !url.endsWith('.svg');

/** The image's address at a width */
export const at = (url: string, w: number) => `${url}?w=${w}&fit=max&auto=format&q=85`;
