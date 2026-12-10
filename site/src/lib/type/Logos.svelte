<!--
  A row of logos (Sanity: Logos, in the text of About and the Imprint —
  e.g. the funders' under Funding; Marco, 8 Dec), in the place of a
  paragraph of the text that holds it (Blocks.svelte, LegalText.svelte).
  Each logo as large as fits a box of 20 by 6 units (four columns wide at
  1440: a wide logo fills the width, a compact one the height — at one
  height they looked unequal), centred on the row, a column apart,
  wrapping only where the row is too narrow. Drawn in the ink from its
  file's shapes (as the icons: a mask; the file is written into the page,
  scripts/content.mjs), so it follows the tone and the contrast. No hover
  effect, with a link or without (Marco, 8 Dec). Its name is read out.
  Wireframe: each its box.
-->
<script lang="ts">
  import type {Logo} from '#lib/data/fixtures.ts';
  import {wire} from '#lib/image/wireframe.svelte.ts';

  let {logos}: {logos: Logo[]} = $props();
</script>

<ul class="logos" class:wire={wire.on}>
  {#each logos as logo, i (i)}
    <li style:--ratio={logo.ratio}>
      {#if logo.href}
        <a href={logo.href} target="_blank" rel="noopener" aria-label={logo.name}>
          <span class="logo" aria-hidden="true" style:--mask="url({logo.mask})"></span>
        </a>
      {:else}
        <span class="logo" role="img" aria-label={logo.name} style:--mask="url({logo.mask})"></span>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .logos {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: calc(2 * var(--u)) var(--col);
  }
  li,
  a {
    display: block;
    width: min(20 * var(--u), 6 * var(--u) * var(--ratio));
    aspect-ratio: var(--ratio);
  }
  .logo {
    display: block;
    height: 100%;
    background: var(--ink);
    mask: var(--mask) center / contain no-repeat;
  }
  .wire .logo {
    mask: none;
    background: var(--band);
  }
  /* Phone (Marco, 10 Dec): one logo a line, always, a line (4 units)
     between them, and a little smaller — 5 units high at most (6
     elsewhere), 16 wide (20) */
  @media (max-width: 767px) {
    .logos {
      flex-direction: column;
      align-items: flex-start;
      gap: calc(4 * var(--u));
    }
    li,
    a {
      width: min(16 * var(--u), 5 * var(--u) * var(--ratio));
    }
  }
</style>
