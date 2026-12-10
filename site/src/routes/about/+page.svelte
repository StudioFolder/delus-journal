<!--
  About. The Medium band (set in #lib/grid/layouts.ts), as the other
  sections: the colophon (Credits) at the top of the band, under the
  menu, and the newsletter at its bottom (Newsletter.svelte). The text
  sits in the space to the right of the band, set as a news text: 18
  columns, one column after the band, starting at the height of the
  colophon, in the large type; a long text scrolls the whole height of
  the screen. It is in blocks as a news text (lib/type/Blocks.svelte):
  the description, then further chapters, each opening with a heading. Everything appears in a cascade, as on the other pages:
  the text, then the colophon row by row, then the newsletter.

  WITH THE SUPPORT OF (Marco, 8 Dec; this page only; a field of its own
  in the CMS): its title (quiet small capitals, as a heading of the
  text) over a row of logos (lib/type/Logos.svelte), at the bottom of the
  text's column, the logos standing on the footer's line (the baseline
  of DELUS), the title level with the newsletter's title on the band
  (Marco, 8 Dec, afternoon). It stays there: a text longer than the screen scrolls under
  it, fading out over the 4 units above it (as the Support form under
  its line).

  MOBILE — one column under the header: the text, With the support of,
  the colophon, then the newsletter (not at the bottom of the screen).
-->
<script lang="ts">
  import Panel from '#lib/grid/Panel.svelte';
  import {TEXT_COLUMNS} from '#lib/grid/layouts.ts';
  import {leave} from '#lib/motion/leave.ts';

  let {data} = $props();
  const about = $derived(data.about);
  import Blocks from '#lib/type/Blocks.svelte';
  import Logos from '#lib/type/Logos.svelte';
  import Credits from '#lib/type/Credits.svelte';
  import Newsletter from '#lib/newsletter/Newsletter.svelte';
  import {place} from '#lib/support/turnstile.ts';
</script>

{#snippet supporters(by: NonNullable<typeof about.supporters>)}
  <h3 class="label">{by.title}</h3>
  <!-- (a line of the footer's type, the logos standing on its baseline) -->
  <div class="on-line"><div class="row"><Logos logos={by.logos} /></div></div>
{/snippet}

<Panel area="band" inset class="on-band from-top above-newsletter">
  <div class="about">
    <!-- Mobile only: on desktop the text is on the right -->
    <div class="blocks mobile fade" style:--i={0} out:leave|global>
      <Blocks blocks={about.text} />
    </div>
    <Credits rows={about.credits} cascade start={1} />
    <!-- Phone only: the newsletter after the colophon -->
    <Newsletter i={1 + about.credits.length} inline />
    <!-- Phone only: With the support of, last of all (Marco, 10 Dec) -->
    {#if about.supporters}
      <section class="supporters mobile fade" style:--i={2 + about.credits.length} out:leave|global>
        {@render supporters(about.supporters)}
      </section>
    {/if}
  </div>
</Panel>

<Panel area="rest" class="on-ground from-top">
  <div class="text" class:supported={!!about.supporters} style:--text-cols={TEXT_COLUMNS}>
    <div class="blocks fade" style:--i={0} out:leave|global>
      <Blocks blocks={about.text} />
    </div>
    {#if about.supporters}
      <section class="supporters at-bottom fade" style:--i={1} out:leave|global>
        {@render supporters(about.supporters)}
      </section>
    {/if}
  </div>
</Panel>

<Newsletter i={1 + about.credits.length} />

<!-- Turnstile's widget for the newsletter's field (invisible: nothing
     shows), once the field is used — as on the Support page -->
<div class="turnstile" use:place></div>

<style>
  .turnstile {
    position: absolute;
  }
  .about {
    width: 100%;
    display: grid;
    gap: calc(8 * var(--u));
  }
  /* One line (4 units) between blocks, as in a news text */
  .blocks {
    display: grid;
    gap: calc(4 * var(--u));
  }
  .mobile {
    display: none;
  }

  /* As a news text (events/NewsText.svelte): one column after the band,
     18 columns wide, starting at --edge; 12 units after the last line */
  .text {
    width: 100%;
    padding: var(--edge) 0 calc(12 * var(--u)) var(--col);
  }
  .text .blocks {
    width: calc(var(--text-cols) * var(--col));
  }
  /* With the support of: its title 2 units over the logos (as a heading of
     the text over its paragraph) */
  .supporters {
    display: grid;
    gap: calc(2 * var(--u));
  }
  /* (the copy for Phone, last of all: hidden here, as .mobile — .supporters
     above would show it) */
  .supporters.mobile {
    display: none;
  }
  .supporters h3 {
    margin: 0;
    font-weight: inherit;
    color: var(--ink-quiet);
  }
  /* At the bottom of the column (the column as tall as the screen), the
     logos on the footer's line (Marco, 8 Dec): the footer is 5 units from
     the bottom, DELUS on its first line (--foot: its lines, one, or two
     on Narrow screens) — so a line of the same type ending 3 units + --foot
     above the bottom has its baseline on DELUS's, and the logos stand on
     it (an inline block that clips sits on the baseline by its bottom
     edge), each on that line, not centred. The text scrolls under it,
     fading out over the 4 units above */
  .text.supported {
    min-height: 100%;
    display: flex;
    flex-direction: column;
    padding-bottom: 0;
  }
  .at-bottom {
    width: calc(var(--text-cols) * var(--col));
    margin-top: auto;
    position: sticky;
    bottom: 0;
    padding: calc(4 * var(--u)) 0 calc(3 * var(--u) + var(--foot, 2 * var(--u)));
    background: linear-gradient(to bottom, transparent, var(--bg) calc(4 * var(--u)));
  }
  .on-line {
    font: var(--type-ui);
  }
  .row {
    display: inline-block;
    width: 100%;
    overflow: hidden;
  }
  .at-bottom :global(.logos) {
    align-items: flex-end;
  }
  /* Its title level with the newsletter's (Newsletter.svelte: the same
     type; above the footer's room, the field — 3 units, 1 under it, its
     1px line — and 1 unit between them), however tall the logos; the
     section reaches 4 units above it, for the fade */
  .at-bottom {
    display: grid;
    align-content: end;
    min-height: calc(var(--foot-room) + 5 * var(--u) + 1px + 2 * var(--u) + 4 * var(--u));
  }
  .at-bottom h3 {
    position: absolute;
    left: 0;
    bottom: calc(var(--foot-room) + 5 * var(--u) + 1px);
  }

  @media (max-width: 767px) {
    .mobile {
      display: grid;
    }
    /* With the support of: 3 units from its title to the first logo
       (Marco, 10 Dec; 2 elsewhere) */
    .supporters.mobile {
      display: grid;
      gap: calc(3 * var(--u));
    }
    .text,
    .text.supported {
      display: none;
    }
  }
</style>
