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
    in), each under its title, as a section of the About text — side by
    side from Medium up, each half the text's width, a column apart;
    one under the other on Narrow and Phone (Marco, 8 Dec) (the date
    above the title is the day the news was published, not the event's);
  - IMAGE — the first image, under the title, centred on the text, with two
    lines below it. It fits a square box half as wide as the text: a
    horizontal image takes the box's width, a vertical one its height, so
    both weigh about the same. For now an empty frame in its proportions.
-->
<script lang="ts">
  import type {Post} from '#lib/data/fixtures.ts';
  import {fullDate} from '#lib/data/format.ts';
  import Inlines from '#lib/article/Inlines.svelte';
  import Blocks from '#lib/type/Blocks.svelte';

  let {post}: {post: Post} = $props();
  const image = $derived(post.images?.[0]);
  // When and Where, each under its title (an event's)
  const facts = $derived(
    [
      {label: 'When', text: post.time},
      {label: 'Where', text: post.place}
    ].filter((f) => f.text)
  );
</script>

<article data-slug={post.slug}>
  <header class="labelled">
    <time class="label" datetime={post.date}>{fullDate(post.date)}</time>
    <h2 class="display"><Inlines parts={post.title} /></h2>
  </header>
  {#if image}
    <div class="image" role="img" aria-label="Image" style:--ratio={image.width / image.height}></div>
  {/if}
  <Blocks blocks={post.body ?? []} />
  {#if facts.length}
    <dl class="facts">
      {#each facts as fact (fact.label)}
        <div>
          <dt class="label">{fact.label}</dt>
          <dd class="display"><Inlines parts={fact.text!} /></dd>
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
  /* Inside a square box half the text's width: the width is the box's for
     a horizontal image, less for a vertical one (--ratio = width / height) */
  .image {
    justify-self: center;
    width: calc(50% * min(1, var(--ratio)));
    aspect-ratio: var(--ratio);
    margin-bottom: calc(4 * var(--u)); /* two lines in all before the text */
    background: var(--band);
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
