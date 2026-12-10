<!--
  A GALLERY in an article's text (Sanity: a Gallery; Marco, 10 Dec):
  several images in one place, always in the text, between the
  paragraphs — as a figure "In the text" (ArticleFigure, `inText`): the
  same width, centred, a little narrower than the text (14 of its 16
  columns on Wide, 20 of 22 on Medium, 22 of 25 on Narrow, the whole
  column on Phone), the whole image within the screen's height (12 units
  kept free above and below). One image at a time: the news' gallery
  (#lib/image/Gallery.svelte, `large`), the pointer's words with where
  you are (Open 3/28, Previous 2/28, Next 4/28: `count`). The space is
  as tall as the tallest image at that size, each image at its top:
  nothing below moves.
  Its caption: the image's on view, right under it, as wide as it,
  always shown, as a figure's in the text (letter, then the caption in
  the notes' type, quiet); the captions of all its images lie in the
  same place as the images, each under its own, so the room is the
  tallest of image and caption together — and the one on view fades out
  and in with its image.
  A click on the image opens the large view, with all the article's
  figures (the page's ArticleLightbox): `onopen(figure, box)`; closing
  on one of this gallery's images, the page asks this gallery to show it
  (`land`) and lands on its box.
  `id`: the place of its first image among the article's figures
  (data-figure: where the search finds it).
-->
<script lang="ts">
  import type {Figure} from '#lib/data/fixtures.ts';
  import Gallery from '#lib/image/Gallery.svelte';
  import Acronyms from '#lib/type/Acronyms.svelte';

  let {
    figures,
    id,
    onopen
  }: {
    figures: Figure[];
    id: number;
    onopen?: (figure: Figure, box: HTMLElement) => void;
  } = $props();

  // The image on view, its box, and whether it is giving way to another
  let at = $state(0);
  let box = $state<HTMLElement>();
  let changing = $state(false);
  // Shows `figure` (one of its images): its box, where the large view lands
  export function land(figure: Figure) {
    at = Math.max(0, figures.indexOf(figure));
    return box;
  }
  const tallest = $derived(Math.min(...figures.map((f) => f.ratio)));

  // (as a figure in the text: ArticleFigure's SIZES.inText)
  const SIZES = '(max-width: 767px) 90vw, (max-width: 1199px) 70vw, 45vw';

  // A word on its own can't tell an article from a letter ("A Mapp"), so
  // only words with two capitals in a row go in small capitals (RA, UK) —
  // as a figure's caption (ArticleFigure)
  const acronym = /\p{Lu}{2,}/u;
  const wordsOf = (figure: Figure) =>
    figure.caption.flatMap((part) => {
      if (typeof part !== 'string' && !('em' in part)) return [];
      const em = typeof part !== 'string';
      return (em ? part.em : part).split(/(\s+)/).filter(Boolean).map((text) => ({text, em}));
    });
</script>

<figure class="gallery-figure" data-figure={id} style:--tallest={tallest}>
  <Gallery {figures} sizes={SIZES} large count bind:at bind:box bind:changing onopen={(_, figure, el) => onopen?.(figure, el)} />
  {#if figures.some((f) => f.label || f.caption.length)}
    <figcaption class="captions" class:changing>
      {#each figures as figure, i (i)}
        <span class="caption" class:shown={i === at} style:--ratio={figure.ratio} aria-hidden={i !== at}>
          {#if figure.label}<span class="n">{figure.label}</span>{/if}{#each wordsOf(figure) as word, w (w)}{#if !word.text.trim()}{' '}{:else}<span
                class:em={word.em}
                >{#if acronym.test(word.text)}<Acronyms text={word.text} />{:else}{word.text}{/if}</span
              >{/if}{/each}
        </span>
      {/each}
    </figcaption>
  {/if}
</figure>

<style>
  /* The sizes, as a figure in the text: --w the widest an image may be
     (the column, less --less columns), --h the space's height (the
     tallest image at that width, or the screen's height less 24 units)
     — measured on this box (a container), by the gallery and the
     captions inside it */
  .gallery-figure {
    --less: 2; /* Wide and Medium: 14 of 16, 20 of 22 */
    --w: calc(100cqw - var(--less) * var(--col));
    --h: min(var(--w) / var(--tallest), 100vh - 24 * var(--u));
    container-type: inline-size;
    margin: 0;
    width: 100%;
    display: grid;
    --gap: var(--u); /* image to caption */
  }
  @media (max-width: 1199px) {
    .gallery-figure {
      --less: 3; /* Narrow: 22 of 25 */
    }
  }
  @media (max-width: 767px) {
    .gallery-figure {
      --less: 0; /* Phone: the column */
      --gap: calc(2 * var(--u));
    }
  }
  /* The images and the captions in one place; each caption as wide as its
     image, centred, right under it (its height: the width over the
     proportions, at most --h); the one on view shown (with its image: out
     while it changes) */
  .gallery-figure > :global(*) {
    grid-area: 1 / 1;
  }
  .captions {
    display: grid;
    pointer-events: none; /* the gallery's, under it */
  }
  .caption {
    grid-area: 1 / 1;
    justify-self: center;
    width: min(var(--w), var(--h) * var(--ratio));
    padding-top: calc(min(var(--w) / var(--ratio), var(--h)) + var(--gap));
    font: var(--type-note);
    letter-spacing: normal;
    color: var(--ink-quiet);
    opacity: 0;
    visibility: hidden;
    transition:
      opacity var(--fade-out-time) ease,
      visibility 0s linear var(--fade-out-time);
  }
  .caption.shown {
    opacity: 1;
    visibility: visible;
    transition:
      opacity var(--fade-time) ease,
      visibility 0s;
  }
  .changing .caption.shown {
    opacity: 0;
    transition: opacity var(--fade-out-time) ease;
  }
  .em {
    font-style: italic;
  }
  .n {
    display: inline-block;
    width: calc(3 * var(--u)); /* as a note's number */
    font: var(--type-ui);
    color: var(--ink);
  }
</style>
