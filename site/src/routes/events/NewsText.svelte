<!--
  One news text, in the column of texts (+layout.svelte): a page as tall
  as the screen, snapping to its top, so the next text begins just out of
  sight. The text starts at the height of the list (--edge from the top)
  and is 18 columns wide (--text-cols), one column after the band; the
  page takes the whole width, so scrolling works anywhere on it.
  - LONG TEXTS scroll inside their page, like a normal page, and end with
    12 units of space after the last line (as the space above). Once at
    the end, the next scroll gesture moves the column to the next text.
    (A single snap item taller than the screen would do the same in
    Chrome, but Safari jumps over its middle.)
  - the date (12.11.2026) in small capitals, quiet, above the title, as the
    issue number above an abstract; title and text in the display type;
    one line (4 units) between blocks;
  - the text (Sanity's rich text): paragraphs, quotes, headings, lists —
    drawn by lib/type/Blocks.svelte, as the About text;
  - then an event's When and Where (Sanity: When, Where; when filled
    in), and any item's Related issue (its number and title — the title
    in italics, Marco, 8 Dec — a link to its page) and Link (the site's name, a link to the page), each under
    its title, as a section of the About text — two side by side from
    Medium up, each half the text's width, a column apart; one under the
    other on Narrow and Phone (Marco, 8 Dec) (the date above the title is
    the day the news was published, not the event's);
  - IMAGE — the first image, under the title, centred on the text, with two
    lines below it. It fits a square box half as wide as the text — on
    Phone as wide as the text (Marco, 8 Dec: bigger, less margin at the
    sides): a horizontal image takes the box's width, a vertical one its
    height, so both weigh about the same. Its box first, the image fading in over it
    (#lib/image/Picture.svelte).
  - GALLERY (Marco, 8 Dec) — an item with several images shows them one at
    a time in that place, as the article's gallery does large: beside the
    image the pointer says Previous (left) or Next (right), and a click
    there fades the image out and the other one in, round and round; on
    the image it says Open, and a click opens the gallery itself
    (#lib/article/ArticleLightbox.svelte, the article's: grows from the
    image, Previous / Next / Close, the grid; given by the layout), which
    closes back onto this image, now the one last seen there. An item
    with one image opens too. The space is as tall as the tallest of the
    item's images, each centred in it: nothing below moves while browsing.
    The keyboard: the image takes the focus, Enter opens, the arrow keys
    browse; on touch screens a swipe browses, a tap opens.
  - While the gallery is open (`hidden`), the text fades out.
-->
<script lang="ts" module>
  // The image's width on the screen: half the text's at most (a quarter
  // of the screen; on Phone the text's, the whole screen less its margins)
  // — the gallery's `first` too (+layout)
  export const IMAGE_SIZES = '(max-width: 767px) 100vw, 25vw';
</script>

<script lang="ts">
  import {tick} from 'svelte';
  import type {Figure, Inline, Post} from '#lib/data/fixtures.ts';
  import {fullDate, issueLabel} from '#lib/data/format.ts';
  import Inlines from '#lib/article/Inlines.svelte';
  import Blocks from '#lib/type/Blocks.svelte';
  import Picture from '#lib/image/Picture.svelte';
  import Acronyms from '#lib/type/Acronyms.svelte';
  import {word} from '#lib/pointer/word.svelte.ts';
  import {time} from '#lib/motion/time.ts';

  let {
    post,
    hidden = false,
    onopen
  }: {
    post: Post;
    hidden?: boolean; // the gallery is open: the text is out of the way
    // opens the gallery on `figure`, from `box`; `land` puts a figure in the box and gives it back
    onopen?: (figures: Figure[], figure: Figure, box: HTMLElement, land: (figure: Figure) => HTMLElement) => void;
  } = $props();

  const figures = $derived(post.images ?? []);
  let at = $state(0); // the image on view
  const image = $derived(figures[at]);
  // The tallest image's proportions: the space kept for all of them
  const tallest = $derived(Math.min(...figures.map((f) => f.ratio)));
  let box = $state<HTMLElement>();
  let changing = $state(false);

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
  // When and Where (an event's), Related issue and Link: each under its title
  const site = (href: string) => {
    try {
      return new URL(href).hostname.replace(/^www\./, '');
    } catch {
      return href;
    }
  };
  type Fact = {label: string; parts?: string | Inline[]; issue?: Post['issue']};
  const facts = $derived(
    (
      [
        {label: 'When', parts: post.time},
        {label: 'Where', parts: post.place},
        {label: 'Related issue', parts: post.issue && [], issue: post.issue},
        {label: 'Link', parts: post.link && [{link: site(post.link), href: post.link}]}
      ] as Fact[]
    ).filter((f): f is Required<Fact> => !!f.parts)
  );
</script>

<article data-slug={post.slug} class:shut={hidden}>
  <header class="labelled">
    <time class="label" datetime={post.date}>{fullDate(post.date)}</time>
    <h2 class="display"><Inlines parts={post.title} /></h2>
  </header>
  {#if image}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="gallery" style:--tallest={tallest} onpointerdown={press} onpointerup={release}>
      {#if figures.length > 1}
        <button
          type="button"
          class="beside"
          aria-label="Previous image"
          tabindex="-1"
          onclick={tap(() => step(-1))}
          use:word={'Previous'}
        ></button>
      {/if}
      <button
        type="button"
        class="image"
        class:changing
        bind:this={box}
        style:--ratio={image.ratio}
        aria-label={(image.alt || 'Image') + (figures.length > 1 ? ` (${at + 1} of ${figures.length})` : '') + ' — see it larger'}
        use:word={'Open'}
        onclick={(e) => {
          if (e.detail) e.currentTarget.blur(); // (a click leaves no focus behind; the keyboard keeps it)
          tap(open)();
        }}
        onkeydown={keys}
      >
        {#key image}<Picture image={image.image} sizes={IMAGE_SIZES} />{/key}
      </button>
      {#if figures.length > 1}
        <button
          type="button"
          class="beside"
          aria-label="Next image"
          tabindex="-1"
          onclick={tap(() => step(1))}
          use:word={'Next'}
        ></button>
      {/if}
    </div>
  {/if}
  <Blocks blocks={post.body ?? []} />
  {#if facts.length}
    <dl class="facts">
      {#each facts as fact (fact.label)}
        <div>
          <dt class="label">{fact.label}</dt>
          <dd class="display">
            {#if fact.issue}
              <!-- (as a link in text, Inlines.svelte, with the title in italics) -->
              <span class="underlined"
                ><a href="/issues/{fact.issue.slug}/">{issueLabel(fact.issue.number)}, <em><Acronyms text={fact.issue.title} /></em></a
                ></span
              >
            {:else}
              <Inlines parts={fact.parts} />
            {/if}
          </dd>
        </div>
      {/each}
    </dl>
  {/if}
</article>

<style>
  article {
    height: 100%;
    overflow-y: auto;
    scrollbar-width: none;
    scroll-snap-align: start;
    scroll-snap-stop: always; /* one item per scroll gesture */
    padding: var(--edge) 0 calc(12 * var(--u)) var(--col);
    display: grid;
    grid-template-columns: calc(var(--text-cols) * var(--col));
    align-content: start;
    gap: calc(4 * var(--u));
  }
  time {
    color: var(--ink-quiet);
  }
  h2 {
    margin: 0;
    font-weight: inherit;
  }
  /* When and Where: side by side, each half the text's width, a column
     apart; each title 2 units over its text (as a heading, Blocks.svelte) */
  .facts {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: var(--col);
  }
  .facts div {
    display: grid;
    align-content: start;
    gap: calc(2 * var(--u));
  }
  dt {
    color: var(--ink-quiet);
  }
  dd {
    margin: 0;
    white-space: pre-line; /* a line break typed in the Studio, kept */
  }
  /* While the gallery is open the text fades out */
  article {
    transition: opacity var(--fade-time) ease;
  }
  article.shut {
    opacity: 0;
    pointer-events: none;
    transition-duration: var(--fade-out-time);
  }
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
    margin-bottom: calc(4 * var(--u)); /* two lines in all before the text */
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
    article {
      padding-left: 0;
      grid-template-columns: 100%;
    }
    /* Phone: the square box as wide as the text (the sides, Previous and
       Next, are the swipe's there), so the space as tall as that */
    .gallery {
      aspect-ratio: max(1, var(--tallest));
    }
    .image {
      width: calc(100cqw * min(1, var(--ratio)));
    }
  }
  /* Narrow and Phone: one under the other */
  @media (max-width: 1199px) {
    .facts {
      grid-template-columns: 100%;
      row-gap: calc(4 * var(--u));
    }
  }
</style>
