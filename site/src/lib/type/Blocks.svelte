<!--
  A text in blocks, as Sanity's rich text (fixtures.ts: `NewsBlock`), in
  the large type: a news text (events/NewsText.svelte) and the About text
  — one look for both (Marco, 15 Nov). All in Louize but the headings:
  - a paragraph (italics, links underlined, acronyms in small capitals;
    a line break typed with Shift+Enter is kept: a new line, no space);
  - a quote: indented as in an essay (3 columns; 3 units on Phone);
  - a heading: in small capitals, quiet, 2 units over what follows (as the
    sections of Imprint and Privacy);
  - a list: one item per line, each after an en dash, quiet, its text 3
    units in (wrapped lines too) — as a note's text after its number; a
    numbered list (Sanity: Numbered) the same, its numbers (1. 2. …)
    in the dash's place. Right after a paragraph, a list starts on the
    next line, without a line of space.
  An empty paragraph (an empty line left in the Studio) adds one line of
  space: above a list, it keeps the line of space (About's tiers).
  The blocks are placed by what holds them (a grid, one line — 4 units —
  between blocks).
-->
<script lang="ts">
  import type {NewsBlock} from '#lib/data/fixtures.ts';
  import Inlines from '#lib/article/Inlines.svelte';

  let {blocks}: {blocks: NewsBlock[]} = $props();

  // A paragraph (a plain string or inline pieces), not a quote, heading or list
  const paragraph = (block?: NewsBlock) => typeof block === 'string' || Array.isArray(block);
</script>

{#each blocks as block, i (i)}
  {#if typeof block === 'object' && 'quote' in block}
    <blockquote class="display"><Inlines parts={block.quote} /></blockquote>
  {:else if typeof block === 'object' && 'heading' in block}
    <h3 class="label">{block.heading}</h3>
  {:else if typeof block === 'object' && 'list' in block}
    <svelte:element this={block.numbered ? 'ol' : 'ul'} class="display" class:tight={paragraph(blocks[i - 1])}>
      {#each block.list as item, j (j)}
        <li><Inlines parts={item} /></li>
      {/each}
    </svelte:element>
  {:else}
    <p class="display"><Inlines parts={block} /></p>
  {/if}
{/each}

<style>
  /* A line break typed in the Studio (Shift+Enter): a new line, no space
     (as in an essay's text, ArticleBody) */
  p,
  blockquote,
  li {
    white-space: pre-line;
  }
  /* A heading: 2 units over what follows (as a label over its text) */
  h3 {
    margin: 0 0 calc(-2 * var(--u));
    font-weight: inherit;
    color: var(--ink-quiet);
  }
  /* A quote: indented as in an essay (ArticleBody), in the text's type */
  blockquote {
    margin: 0;
    padding-left: calc(3 * var(--col));
  }
  ul,
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  /* A list right after a paragraph: on the next line, without the line
     of space the holder puts between blocks (4 units: events/NewsText,
     about/+page) */
  .tight {
    margin-top: calc(-4 * var(--u));
  }
  li {
    position: relative;
    padding-left: calc(3 * var(--u));
  }
  li::before {
    content: '–';
    position: absolute;
    left: 0;
    color: var(--ink-quiet);
  }
  ol li::before {
    content: counter(list-item) '.';
  }

  @media (max-width: 767px) {
    blockquote {
      padding-left: calc(3 * var(--u));
    }
  }
</style>
