<!--
  Credits: rows of a label and one or more lines, some of them links
  (the About colophon, an issue's publication details).
  - label in --type-ui, quiet (as the column titles of the tables),
    1 unit above its lines; lines in --type-text; rows 3 units apart;
  - links stay in full ink, marked by the arrow of `.link` (styles.css);
    links to other sites open in a new tab (links.ts);
  - `cascade`: the rows appear one after another and fade out when the
    page is left (FADE in styles.css); otherwise they follow the block
    they sit in. `start`: the cascade's place of the first row, when
    something on the page comes before it (default 0);
  - `compact` (an issue's colophon): everything in the small Styrene B
    (--type-ui, on a 20px line), the label quiet and its lines in full ink beside it —
    labels in a column three grid columns wide — rows 1 unit apart. On
    phones the label column is 12 units wide.
-->
<script lang="ts">
  import type {Credit} from '#lib/data/format.ts';
  import {leave} from '#lib/motion/leave.ts';
  import {opens} from './links.ts';

  let {
    rows,
    cascade = false,
    start = 0,
    compact = false
  }: {rows: Credit[]; cascade?: boolean; start?: number; compact?: boolean} = $props();
</script>

{#snippet row(credit: Credit)}
  <dt>{credit.label}</dt>
  {#each credit.value as line (line.text)}
    {#if line.href}
      <dd class="link"><a href={line.href} {...opens(line.href)}>{line.text}</a></dd>
    {:else}
      <dd>{#if line.em}<em>{line.text}</em>{:else}{line.text}{/if}</dd>
    {/if}
  {/each}
{/snippet}

<dl class="credits" class:compact>
  {#each rows as credit, i (credit.label)}
    {#if cascade}
      <div class="fade" style:--i={start + i} out:leave|global>{@render row(credit)}</div>
    {:else}
      <div>{@render row(credit)}</div>
    {/if}
  {/each}
</dl>

<style>
  .credits {
    display: grid;
    gap: calc(3 * var(--u));
  }
  dt {
    font: var(--type-ui);
    color: var(--ink-quiet);
    margin-bottom: var(--u);
  }

  /* Compact: label and lines side by side, all in the small Styrene, on
     a taller line than the menu's: 2.5 units, 20px (Marco, 29 Nov; off
     the 8px grid on purpose — 24 was too airy) */
  .compact {
    gap: var(--u);
    font: var(--type-ui);
    line-height: calc(2.5 * var(--u));
  }
  .compact > div {
    display: grid;
    /* the label 5 columns wide (3 until 15 Nov: "Project management" took
       two lines) */
    grid-template-columns: calc(5 * var(--col)) 1fr;
  }
  .compact dt {
    margin-bottom: 0;
    line-height: inherit; /* (its own font would bring back the menu's line) */
  }
  .compact dd {
    grid-column: 2;
  }
  /* Narrow (Marco, 15 Nov): the band is too narrow for the two columns —
     each label on its own line, its lines under it, rows 2 units apart */
  @media (min-width: 768px) and (max-width: 1199px) {
    .compact {
      gap: calc(2 * var(--u));
    }
    .compact > div {
      grid-template-columns: 1fr;
    }
    .compact dd {
      grid-column: 1;
    }
  }
  /* Phone: the two columns, the labels' 16 units (12 until 15 Nov: too
     few for "Reproductions"; then 14, Marco: a little more air) */
  @media (max-width: 767px) {
    .compact > div {
      grid-template-columns: calc(16 * var(--u)) 1fr;
    }
  }
</style>
