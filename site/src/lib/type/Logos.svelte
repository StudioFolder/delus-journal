<!--
  A row of logos (Sanity: Logos, in the text of About and the Imprint —
  e.g. the funders' under Funding; Marco, 8 Dec), in the place of a
  paragraph of the text that holds it (Blocks.svelte, LegalText.svelte).
  Each logo as large as fits a box of 20 by 6 units (four columns wide at
  1440: a wide logo fills the width, a compact one the height — at one
  height they looked unequal), centred on the row, a column apart,
  wrapping only where the row is too narrow. Drawn in the ink from its
  file's shapes (as the icons: a mask; the file is written into the page,
  scripts/content.mjs), so it follows the tone and the contrast. One with
  a link turns quiet under the pointer, softly. Its name is read out.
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
    background: color-mix(in srgb, var(--ink-quiet) calc(var(--lit, 0) * 100%), var(--ink));
    mask: var(--mask) center / contain no-repeat;
    transition: --lit var(--hover);
  }
  a:hover .logo,
  a:focus-visible .logo {
    --lit: 1;
  }
  .wire .logo {
    mask: none;
    background: var(--band);
  }
</style>
