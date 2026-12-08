<!--
  Imprint or Privacy, the page's text in the space to the right of the
  band, laid out as a news text (see events/NewsText.svelte — same
  place, width and spacing; no snapping: each is a page of its own):
  the title, then the text in the display type, one line (4 units)
  between blocks. A heading opens a
  section: in small capitals, quiet, over its first paragraph (as the
  date over a news title).
  LAST UPDATED (Privacy): the day the page was last published in the CMS,
  as a last section, written by the site (November 13, 2026).
  LOGOS (the Imprint's, e.g. the funders' under Funding; Marco, 8 Dec):
  a row where the editors put it, in the place of a paragraph — each logo
  as tall as a line of the text (4 units), a column apart, wrapping where
  the row is too narrow; drawn in the ink from its file's shapes (as the
  icons: a mask), so it follows the tone and the contrast. One with a link
  turns quiet under the pointer, softly. Its name is read out.
  Wireframe: each its box.
-->
<script lang="ts">
  import type {LegalPage} from '#lib/data/fixtures.ts';
  import Panel from '#lib/grid/Panel.svelte';
  import {TEXT_COLUMNS} from '#lib/grid/layouts.ts';
  import {leave} from '#lib/motion/leave.ts';
  import Inlines from '#lib/article/Inlines.svelte';
  import {longDate} from '#lib/data/format.ts';
  import {wire} from '#lib/image/wireframe.svelte.ts';

  let {text}: {text: LegalPage} = $props();

  // Each heading with the paragraphs that follow it, until the next heading
  type Paragraph = Exclude<LegalPage['body'][number], {heading: string}>;
  const sections = $derived(
    text.body.reduce<{heading?: string; paragraphs: Paragraph[]}[]>((all, block) => {
      if (typeof block === 'object' && 'heading' in block) all.push({heading: block.heading, paragraphs: []});
      else (all.at(-1) ?? all[all.push({paragraphs: []}) - 1]).paragraphs.push(block);
      return all;
    }, [])
  );
</script>

<Panel area="rest" class="on-ground from-top">
  <article class="fade" style:--text-cols={TEXT_COLUMNS} out:leave|global>
    <h2 class="display">{text.title}</h2>
    {#each sections as section, i (i)}
      <section>
        {#if section.heading}<h3 class="label">{section.heading}</h3>{/if}
        {#each section.paragraphs as paragraph, j (j)}
          {#if typeof paragraph === 'object' && 'logos' in paragraph}
            <ul class="logos" class:wire={wire.on}>
              {#each paragraph.logos as logo, k (k)}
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
          {:else}
            <p class="display"><Inlines parts={paragraph} /></p>
          {/if}
        {/each}
      </section>
    {/each}
    {#if text.updated}
      <section>
        <h3 class="label">Last updated</h3>
        <p class="display"><time datetime={text.updated}>{longDate(text.updated)}</time></p>
      </section>
    {/if}
  </article>
</Panel>

<style>
  article {
    width: 100%;
    padding: var(--edge) 0 calc(12 * var(--u)) var(--col);
    display: grid;
    grid-template-columns: calc(var(--text-cols) * var(--col));
    align-content: start;
    gap: calc(4 * var(--u));
  }
  section {
    display: grid;
    gap: calc(4 * var(--u));
  }
  h2,
  h3 {
    margin: 0;
    font-weight: inherit;
  }
  .logos {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: calc(2 * var(--u)) var(--col);
  }
  .logos li,
  .logos a {
    display: block;
    height: calc(4 * var(--u));
    aspect-ratio: var(--ratio);
  }
  .logo {
    display: block;
    height: 100%;
    background: color-mix(in srgb, var(--ink-quiet) calc(var(--lit, 0) * 100%), var(--ink));
    mask: var(--mask) center / contain no-repeat;
    transition: --lit var(--hover);
  }
  .logos a:hover .logo,
  .logos a:focus-visible .logo {
    --lit: 1;
  }
  .wire .logo {
    mask: none;
    background: var(--band);
  }
  /* 2 units over its paragraph, as a label over its text (.labelled) */
  h3 {
    color: var(--ink-quiet);
    margin-bottom: calc(-2 * var(--u));
  }

  @media (max-width: 767px) {
    article {
      padding-left: 0;
      grid-template-columns: 100%;
    }
  }
</style>
