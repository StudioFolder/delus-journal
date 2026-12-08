<!--
  SUPPORT — the Medium band, as About. On the band, under the menu: the
  page's text, then the two forms to choose from, as the entries of an
  issue's contents (a title, who it is for under it; quiet → full ink,
  the one chosen lit): Make a Donation (For individuals), Become a
  Sponsor (For organisations). To the right of the band, as
  a legal text (same place, width and spacing): the form chosen — its
  title, its text, its fields (lib/support/SupportForm.svelte). Choosing
  the other one, what is there fades out, changes, fades in; the name,
  email and address typed stay (lib/support/draft.svelte.ts). Once sent,
  the thank-you text in the form's place. The third entry, under them:
  the list of current sponsors (the CMS; names first, then their
  affiliation, quiet), there only when it has anyone in it.

  ON THE FOOTER'S LINE, under a form: the button that sends it
  (Submit, quiet until everything is filled in) and, two columns after it,
  the note on what follows — the invoice (the CMS) — as DELUS and the
  tagline in the footer. The form scrolls under them, fading out above
  their line. Not once the form is sent, nor by the sponsors' list.

  The address follows the form chosen (/support/#sponsor), so a link can
  lead straight to either.

  PHONE — one column under the header: the text, the three entries, the
  form. Nothing under the entries until one is chosen (Marco, 8 Dec): no
  entry lit, no view (unless the address names one: /support/#sponsor);
  chosen, its view fades in under them and, where the entries are lower
  down the screen, the page scrolls them up to its top, so what was
  chosen is in sight. (Before, the view was always there, mostly below
  the screen's edge: choosing changed it out of sight.)
-->
<script lang="ts">
  import {onMount, tick, untrack} from 'svelte';
  import {MediaQuery} from 'svelte/reactivity';
  import {still} from '#lib/motion/still.ts';
  import {page} from '$app/state';
  import {replaceState} from '$app/navigation';
  import Panel from '#lib/grid/Panel.svelte';
  import {TEXT_COLUMNS} from '#lib/grid/layouts.ts';
  import {leave} from '#lib/motion/leave.ts';
  import {time} from '#lib/motion/time.ts';
  import Blocks from '#lib/type/Blocks.svelte';
  import Inlines from '#lib/article/Inlines.svelte';
  import SupportForm from '#lib/support/SupportForm.svelte';
  import Send from '#lib/support/Send.svelte';
  import {clear, draft, type Kind} from '#lib/support/draft.svelte.ts';
  import Note from '#lib/support/Note.svelte';
  import {reset, status} from '#lib/support/request.svelte.ts';
  import {place} from '#lib/support/turnstile.ts';

  let {data} = $props();
  const support = $derived(data.support);

  // The band's entries: the two forms, then the list of current sponsors
  // (when it has anyone in it)
  type Tab = Kind | 'sponsors';
  const tabs = $derived<Tab[]>(
    support.sponsors.list.length ? ['donation', 'sponsorship', 'sponsors'] : ['donation', 'sponsorship']
  );
  const HASH: Record<Tab, string> = {donation: '#donation', sponsorship: '#sponsor', sponsors: '#sponsors'};
  const titleOf = (tab: Tab) => (tab === 'sponsors' ? support.sponsors.title : support[tab].title);
  const subtitleOf = (tab: Tab) => (tab === 'sponsors' ? '' : support[tab].subtitle);
  let tab = $state<Tab>(untrack(() => draft.kind));

  // What is asked for (a form, the thanks once sent, the sponsors), and
  // what is written: the change follows a moment later — what is there
  // fades out, changes, fades in (as an issue's contents and colophon)
  let sent = $state(false);
  type View = Tab | 'thanks';
  const view = $derived<View>(tab === 'sponsors' ? 'sponsors' : sent ? 'thanks' : tab);
  let shown = $state<View>(untrack(() => draft.kind));
  let hidden = $state(false);
  let switched = $state(false); // true once the view has changed
  let column: HTMLElement;
  let thanks = $state<HTMLElement>();
  let complete = $state(false); // everything filled in
  // Phone: an entry chosen (or named by the address) — until then nothing
  // under the entries and none lit (`unpicked`: the CSS, so that the page
  // is so from its first paint; the other screens always show a view)
  const phone = new MediaQuery('(max-width: 767px)');
  let picked = $state(false);
  const lit = (t: Tab) => tab === t && (picked || !phone.current);
  let entries = $state<HTMLElement>(); // Phone's entries

  onMount(() => {
    reset();
    const at = tabs.find((t) => location.hash === HASH[t]);
    if (!at) return;
    picked = true;
    tab = shown = at;
    if (at !== 'sponsors') draft.kind = at;
  });

  async function choose(to: Tab) {
    sent = false;
    reset();
    if (phone.current && !picked) switched = true; // (it appears at once, not after the band's move)
    picked = true;
    tab = to;
    if (to !== 'sponsors') draft.kind = to;
    replaceState(HASH[to], page.state);
    // Phone: the entries up to the top of the screen (their scroll margin,
    // --pad, under it: the header goes away as the page scrolls down), if
    // they are lower
    if (!phone.current || !entries) return;
    await tick();
    const list = entries.querySelector('.tabs') as HTMLElement;
    const by = list.getBoundingClientRect().top - parseFloat(getComputedStyle(list).scrollMarginTop);
    if (by > 1) column.scrollBy({top: by, behavior: still() ? 'auto' : 'smooth'});
  }

  $effect(() => {
    const target = view;
    if (target === untrack(() => shown)) return void (hidden = false);
    switched = true;
    hidden = true;
    const timer = setTimeout(() => {
      // unseen: the new view starts at the top
      column.closest('.panel')?.scrollTo({top: 0});
      shown = target;
      hidden = false;
    }, time('--fade-out-time'));
    return () => clearTimeout(timer);
  });

  function done() {
    sent = true;
    clear();
  }
  // The thanks, once written, take the focus (read out by a screen reader)
  $effect(() => {
    if (shown === 'thanks') thanks?.focus({preventScroll: true});
  });
</script>

{#snippet choice(start: number)}
  <ul class="tabs" class:unpicked={!picked}>
    {#each tabs as t, i (t)}
      <li class="hover fade" class:active={tab === t} style:--i={start + i} out:leave|global>
        <button type="button" aria-pressed={lit(t)} onclick={() => choose(t)}>
          <span class="title">{titleOf(t)}</span>
          {#if subtitleOf(t)}<span class="by"><Inlines parts={subtitleOf(t)} /></span>{/if}
        </button>
      </li>
    {/each}
  </ul>
{/snippet}

<Panel area="band" inset class="on-band from-top">
  <div class="intro band">
    <div class="blocks fade" style:--i={0} out:leave|global>
      <Blocks blocks={support.text} />
    </div>
    {@render choice(1)}
  </div>
</Panel>

<Panel area="rest" class="on-ground from-top">
  <div class="column" style:--text-cols={TEXT_COLUMNS} bind:this={column}>
    <!-- Phone only: on the other screens they are on the band -->
    <div class="intro phone">
      <div class="blocks fade" style:--i={0} out:leave|global>
        <Blocks blocks={support.text} />
      </div>
      <div class="entries" bind:this={entries}>{@render choice(1)}</div>
    </div>

    <div class="view fade" class:unpicked={!picked} class:now={switched} class:is-hidden={hidden} style:--i={3} out:leave|global>
      {#if shown === 'thanks'}
        <div class="blocks" tabindex="-1" bind:this={thanks}>
          <Blocks blocks={support.thanks} />
        </div>
      {:else if shown === 'sponsors'}
        <h2 class="display">{support.sponsors.title}</h2>
        <ul class="sponsors">
          {#each support.sponsors.list as sponsor, i (i)}
            <li class="display">
              <span><Inlines parts={sponsor.name} /></span>
              {#if sponsor.affiliation}<span class="affiliation"><Inlines parts={sponsor.affiliation} /></span>{/if}
            </li>
          {/each}
        </ul>
      {:else}
        {@const part = support[shown]}
        <h2 class="display">{part.title}</h2>
        {#if part.text.length}
          <div class="blocks"><Blocks blocks={part.text} /></div>
        {/if}
        <div class="form">
          <SupportForm
            kind={shown}
            amounts={support.donation.amounts}
            tiers={support.sponsorship.tiers}
            currency={support.currency}
            note={support.note}
            bind:complete
            onsent={done}
          />
        </div>
      {/if}
    </div>
  </div>
</Panel>

<Panel area="rest" class="send-bar">
  <div
    class="bar fade"
    class:next={switched}
    class:is-hidden={view === 'thanks' || view === 'sponsors'}
    style:--i={4}
    style:--text-cols={TEXT_COLUMNS}
    out:leave|global
  >
    <Send ready={complete} outside busy={status.sending} />
    <p class="note"><Note note={support.note} /></p>
  </div>
</Panel>

<!-- Turnstile's widget (invisible: nothing shows), once the form is used -->
<div class="turnstile" use:place></div>

<style>
  .intro {
    width: 100%;
    display: grid;
  }
  /* One line (4 units) between blocks, as in a news text */
  .blocks {
    display: grid;
    gap: calc(4 * var(--u));
  }
  .blocks:focus {
    outline: none;
  }
  /* The three, as an issue's contents (Marco, 7 Dec: further apart, with
     who each is for): the title in Styrene (--type-band-title), on the
     next line who it is for, in Louize (--type-text); a line (4 units)
     between them, two lines (8 units) under the text. Quiet, the one on
     view in ink; the whole entry is the button */
  .tabs {
    margin-top: calc(8 * var(--u));
    display: grid;
    justify-items: start;
    gap: calc(4 * var(--u));
  }
  .tabs button {
    display: grid;
    text-align: start;
    cursor: pointer;
  }
  .title {
    font: var(--type-band-title);
  }
  .by {
    font: var(--type-text);
  }

  /* As a legal text (LegalText.svelte): one column after the band, its
     width, from --edge; after the last line, room for the footer's line
     with the button (16 units: the button's line may take two) */
  .column {
    width: 100%;
    padding: var(--edge) 0 calc(16 * var(--u)) var(--col);
  }
  .view {
    width: calc(var(--text-cols) * var(--col));
    display: grid;
    gap: calc(4 * var(--u));
  }
  h2 {
    margin: 0;
    font-weight: inherit;
  }
  /* The sponsors: the names in ink, the affiliation (if any) on the line
     below, quiet; 2 units between sponsors (as a label over its text) */
  .sponsors {
    display: grid;
    gap: calc(2 * var(--u));
  }
  .sponsors li {
    display: grid;
  }
  .affiliation {
    color: var(--ink-quiet);
  }

  /* The fields: two lines under the text */
  .form {
    margin-top: calc(4 * var(--u));
  }
  .phone {
    display: none;
  }

  /* THE BUTTON AND THE NOTE, on the footer's line (its text 5 units from
     the bottom, in its type). Over the form, which scrolls under them:
     the ground behind them, fading in over the 4 units above. As wide as
     the form, so as not to reach the tone switch */
  :global(.panel.send-bar) {
    z-index: 1;
    pointer-events: none;
  }
  .bar {
    position: absolute;
    left: 0;
    bottom: 0;
    width: calc((var(--text-cols) + 1) * var(--col));
    padding: calc(4 * var(--u)) 0 calc(4 * var(--u)) var(--col); /* (the pill's unit under the word: the word on the footer's line) */
    display: grid;
    /* the note two columns after the button (Marco, 7 Dec) */
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: calc(2 * var(--col));
    /* the word on the note's last line: on the footer's line, however
       many lines the note takes */
    align-items: last baseline;
    font: var(--type-ui);
    background: linear-gradient(to bottom, transparent, var(--bg) calc(4 * var(--u)));
  }
  /* (the line lets the pointer through to the form under it; only what
     is on it catches it — the button is another component's) */
  .bar > :global(*) {
    pointer-events: auto;
  }
  /* It leaves with the form, at once (back with a form, it comes as the
     form does: .next) */
  .bar.is-hidden {
    transition-delay: 0s;
  }
  .note {
    margin: 0;
    color: var(--ink-quiet);
  }
  .turnstile {
    position: absolute;
  }

  /* Narrow: as the footer there, on two lines (DELUS, the tagline under
     it, Marco 7 Dec) — the button's word on the line of DELUS, the note
     under it from the tagline's first line: the bar as tall as the
     footer (--foot) above its 5 units, the note in the room left under
     the button. (The pill reaches its unit and line below the word, a
     unit being the footer's gap: so the note comes up by that line,
     -1px.) A note longer than the tagline ends on the footer's line,
     the button going up with it. The form keeps room for the taller
     line after its last field */
  @media (min-width: 768px) and (max-width: 1199px) {
    .bar {
      grid-template-columns: minmax(0, 1fr);
      justify-items: start;
      grid-template-rows: auto 1fr;
      align-items: start;
      padding-bottom: calc(5 * var(--u));
      /* its 4 units of fade, the pill's unit and line above the word, the
         footer, its 5 units */
      min-height: calc(10 * var(--u) + 1px + var(--foot, 2 * var(--u)));
    }
    .note {
      margin-top: -1px;
    }
    .column {
      padding-bottom: calc(20 * var(--u));
    }
  }

  @media (max-width: 767px) {
    .bar {
      display: none;
    }
    .band {
      display: none;
    }
    .phone {
      display: grid;
      margin-bottom: calc(8 * var(--u));
    }
    .column {
      padding-left: 0;
      padding-bottom: calc(12 * var(--u));
    }
    .view {
      width: 100%;
    }
    /* Nothing chosen yet: no view, no entry lit */
    .view.unpicked {
      display: none;
    }
    .tabs.unpicked li.active {
      --lit: 0;
    }
    .entries .tabs {
      scroll-margin-top: var(--pad);
    }
  }
</style>
