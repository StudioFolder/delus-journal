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
    (#lib/image/Gallery.svelte, shared with the articles' galleries, 10 Dec.)
  - CREDIT (Marco, 20 Dec) — the image's credit (its own, else the item's
    Image credit) two units under the image, centred, in a caption's type, quiet,
    only while the pointer is on the image or beside it (or the keyboard
    on it), fading in and out; it changes with the image. It takes no
    room (in the two lines before the text): nothing moves. Not on touch
    screens — the large view has it, after the caption.
  - While the gallery is open (`hidden`), the text fades out.
-->
<script lang="ts" module>
  // The image's width on the screen: half the text's at most (a quarter
  // of the screen; on Phone the text's, the whole screen less its margins)
  // — the gallery's `first` too (+layout)
  export const IMAGE_SIZES = '(max-width: 767px) 100vw, 25vw';
</script>

<script lang="ts">
  import type {Figure, Inline, Post} from '#lib/data/fixtures.ts';
  import {fullDate, issueLabel} from '#lib/data/format.ts';
  import Inlines from '#lib/article/Inlines.svelte';
  import Blocks from '#lib/type/Blocks.svelte';
  import Gallery from '#lib/image/Gallery.svelte';
  import Acronyms from '#lib/type/Acronyms.svelte';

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
  let changing = $state(false); // one image giving way to another
  const credit = $derived(figures[at]?.credit);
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
  {#if figures.length}
    <div class="images">
      <Gallery {figures} sizes={IMAGE_SIZES} {onopen} bind:at bind:changing />
      {#if credit}<p class="credit" class:changing style:--ratio={figures[at].ratio}><span><Inlines parts={credit} /></span></p>{/if}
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
  /* The images (the gallery: #lib/image/Gallery.svelte): two lines in all
     before the text */
  .images {
    position: relative; /* holds the credit */
    container-type: inline-size; /* (the credit's place: cqw) */
    margin-bottom: calc(4 * var(--u));
  }
  /* The credit: two units under the image on view (Marco, 20 Dec: more air) — centred in the space,
     in a square box half its width (the whole width on Phone; Gallery):
     its height is that box's, less for a horizontal one (--ratio = width
     / height) — centred on it (a long one stays on one line, reaching
     out on both sides); unseen but on the gallery */
  .credit {
    --box: 50cqw;
    position: absolute;
    top: calc(50% + var(--box) / 2 * min(1, 1 / var(--ratio)) + 2 * var(--u));
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    margin: 0;
    font: var(--type-note);
    color: var(--ink-quiet);
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--hover);
  }
  @media (hover: hover) {
    .images:hover .credit {
      opacity: 1;
    }
  }
  .images:has(:focus-visible) .credit {
    opacity: 1;
  }
  .images .credit.changing {
    opacity: 0;
  }
  @media (max-width: 767px) {
    .credit {
      --box: 100cqw;
    }
  }

  @media (max-width: 767px) {
    article {
      padding-left: 0;
      grid-template-columns: 100%;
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
