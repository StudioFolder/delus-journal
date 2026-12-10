<!--
  A GALLERY — several images in one place, one at a time (Marco, 8 Dec,
  for the news; 10 Dec, for the articles' texts too): beside the image
  the pointer says Previous (left) or Next (right), and a click there
  fades the image out and the other one in, round and round; on the image
  it says Open, and a click opens the large view (`onopen`: the page's
  ArticleLightbox), which closes back onto this image, now the one last
  seen there (`land`). One image opens too. The space is as tall as the
  tallest of the images (--tallest: its proportions), each centred in it:
  nothing below moves while browsing. The keyboard: the image takes the
  focus, Enter opens, the arrow keys browse; on touch screens a swipe
  browses, a tap opens.
  - As a news item's (routes/events/NewsText.svelte): each image fits a
    square box half as wide as the space (on Phone as wide), the two
    sides beside it.
  - `large` (an article's text, ArticleGallery): each image as large as a
    figure in the text — the sizes come from the holder (--w, the widest;
    --h, the space's height).
  - `count` (an article's): the pointer's words say where you are —
    Open 3/28 on the image (the one on view), Previous 2/28 and Next 4/28
    beside it (the one you would go to; Marco, 10 Dec).
  `at`, `box`, `changing` (bind): the image on view, its box, and whether
  one image is giving way to another (the holder's caption follows).
-->
<script lang="ts">
  import {tick} from 'svelte';
  import type {Figure} from '#lib/data/fixtures.ts';
  import Picture from '#lib/image/Picture.svelte';
  import {word} from '#lib/pointer/word.svelte.ts';
  import {time} from '#lib/motion/time.ts';

  let {
    figures,
    sizes,
    large = false,
    count = false,
    at = $bindable(0),
    box = $bindable(),
    changing = $bindable(false),
    onopen
  }: {
    figures: Figure[];
    sizes: string; // how wide the image is on the screen (Picture: which file to ask for)
    large?: boolean;
    count?: boolean;
    at?: number;
    box?: HTMLElement;
    changing?: boolean;
    // opens the large view on `figure`, from `box`; `land` puts a figure in the box and gives it back
    onopen?: (figures: Figure[], figure: Figure, box: HTMLElement, land: (figure: Figure) => HTMLElement) => void;
  } = $props();

  const image = $derived(figures[at]);
  // The tallest image's proportions: the space kept for all of them
  const tallest = $derived(Math.min(...figures.map((f) => f.ratio)));
  // The pointer's words: with where you are, or would go (`count`)
  const many = $derived(count && figures.length > 1);
  const nth = (by: number) => `${((at + by + figures.length) % figures.length) + 1}/${figures.length}`;

  // To the next image (1) or the one before (-1), round and round
  async function step(by: number) {
    if (changing || figures.length < 2) return;
    changing = true; // the image fades out…
    await new Promise((done) => setTimeout(done, time('--fade-out-time')));
    at = (at + by + figures.length) % figures.length;
    await tick();
    changing = false; // …and the other one fades in
  }
  function open() {
    if (!box || !image) return;
    onopen?.(figures, image, box, (figure) => {
      at = Math.max(0, figures.indexOf(figure));
      return box!;
    });
  }
  function keys(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
  }

  // SWIPE (touch screens): to the left the next image, to the right the
  // one before; the tap that ends a swipe doesn't open
  let down: number | undefined;
  let swiped = false;
  function press(e: PointerEvent) {
    down = e.pointerType === 'touch' ? e.clientX : undefined;
    swiped = false;
  }
  function release(e: PointerEvent) {
    if (down === undefined) return;
    const moved = e.clientX - down;
    down = undefined;
    if (Math.abs(moved) < 40) return;
    swiped = true;
    step(moved < 0 ? 1 : -1);
  }
  const tap = (act: () => void) => () => (swiped ? (swiped = false) : act());
</script>

{#if image}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="gallery" class:large style:--tallest={tallest} onpointerdown={press} onpointerup={release}>
    {#if figures.length > 1}
      <button
        type="button"
        class="beside"
        aria-label="Previous image"
        tabindex="-1"
        onclick={tap(() => step(-1))}
        use:word={many ? `Previous ${nth(-1)}` : 'Previous'}
      ></button>
    {/if}
    <button
      type="button"
      class="image"
      class:changing
      bind:this={box}
      style:--ratio={image.ratio}
      aria-label={(image.alt || 'Image') + (figures.length > 1 ? ` (${at + 1} of ${figures.length})` : '') + ' — see it larger'}
      use:word={many ? `Open ${nth(0)}` : 'Open'}
      onclick={(e) => {
        if (e.detail) e.currentTarget.blur(); // (a click leaves no focus behind; the keyboard keeps it)
        tap(open)();
      }}
      onkeydown={keys}
    >
      {#key image}<Picture image={image.image} {sizes} />{/key}
    </button>
    {#if figures.length > 1}
      <button
        type="button"
        class="beside"
        aria-label="Next image"
        tabindex="-1"
        onclick={tap(() => step(1))}
        use:word={many ? `Next ${nth(1)}` : 'Next'}
      ></button>
    {/if}
  </div>
{/if}

<style>
  /* The image and, beside it, the two sides (the whole width of the text);
     as tall as the tallest image of the item (--tallest: its proportions) */
  .gallery {
    container-type: inline-size;
    /* the tallest image's box: half the width high for a vertical one, less
       for a horizontal one — the width over that height */
    aspect-ratio: max(2, 2 * var(--tallest));
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    touch-action: pan-y; /* sideways the finger is ours: the swipe */
  }
  .beside {
    align-self: stretch;
  }
  .beside:first-child {
    grid-column: 1;
  }
  .beside:last-child {
    grid-column: 3;
  }
  /* Inside a square box half the text's width: the width is the box's for
     a horizontal image, less for a vertical one (--ratio = width / height) */
  .image {
    grid-column: 2;
    display: block;
    width: calc(50cqw * min(1, var(--ratio)));
    aspect-ratio: var(--ratio);
    position: relative;
    background: color-mix(in srgb, var(--ink) calc(var(--lit) * var(--lit-tint)), var(--band));
    transition: opacity var(--fade-time) ease;
  }
  .image.changing {
    opacity: 0;
    transition-duration: var(--fade-out-time);
  }
  /* Under the pointer, softly, a touch of ink on the box and the image a
     little dimmer (as an article's figure) */
  @media (hover: hover) {
    .image {
      transition:
        opacity var(--fade-time) ease,
        --lit var(--hover);
    }
    .image:hover,
    .image:focus-visible {
      --lit: 1;
    }
  }

  @media (max-width: 767px) {
    /* Phone: the square box as wide as the text (the sides, Previous and
       Next, are the swipe's there), so the space as tall as that */
    .gallery {
      aspect-ratio: max(1, var(--tallest));
    }
    .image {
      width: calc(100cqw * min(1, var(--ratio)));
    }
  }

  /* LARGE (an article's text): as tall as the tallest image at its size
     (--h), each image as wide as it can be within --w and --h — on every
     screen (the holder's sizes follow the screen) — and at the top, as a
     figure in the text: its caption (the holder's) right under it */
  .gallery.large {
    aspect-ratio: auto;
    height: var(--h);
  }
  .large .image {
    align-self: start;
    width: min(var(--w), var(--h) * var(--ratio));
  }
</style>
