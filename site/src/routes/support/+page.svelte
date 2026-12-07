<!--
  SUPPORT — the Medium band, as About. On the band, under the menu: the
  page's text, then the two forms to choose from, one under the other
  (small capitals, quiet → full ink, the one chosen lit): Make a
  Donation, Become a Sponsor. To the right of the band, as
  a legal text (same place, width and spacing): the form chosen — its
  title, its text, its fields (lib/support/SupportForm.svelte). Choosing
  the other one, what is there fades out, changes, fades in; the name,
  email and address typed stay (lib/support/draft.svelte.ts). Once sent,
  the thank-you text in the form's place.

  ON THE FOOTER'S LINE, under the form: the button that sends it
  (Confirm, quiet until everything is filled in) and, two columns on,
  the note on what follows — the invoice (the CMS) — as DELUS and the
  tagline in the footer. The form scrolls under them, fading out above
  their line. Not once the form is sent.

  The address follows the form chosen (/support/#sponsor), so a link can
  lead straight to either.

  PHONE — one column under the header: the text, the two words, the form.
-->
<script lang="ts">
  import {onMount, untrack} from 'svelte';
  import {page} from '$app/state';
  import {replaceState} from '$app/navigation';
  import Panel from '#lib/grid/Panel.svelte';
  import {TEXT_COLUMNS} from '#lib/grid/layouts.ts';
  import {leave} from '#lib/motion/leave.ts';
  import {time} from '#lib/motion/time.ts';
  import Blocks from '#lib/type/Blocks.svelte';
  import Inlines from '#lib/article/Inlines.svelte';
  import SupportForm from '#lib/support/SupportForm.svelte';
  import {clear, draft, FORM_ID, SEND, type Kind} from '#lib/support/draft.svelte.ts';

  let {data} = $props();
  const support = $derived(data.support);

  const kinds: Kind[] = ['donation', 'sponsorship'];
  const HASH: Record<Kind, string> = {donation: '#donation', sponsorship: '#sponsor'};

  // What is asked for (a form, or the thanks once sent), and what is
  // written: the change follows a moment later — what is there fades
  // out, changes, fades in (as an issue's contents and colophon)
  let sent = $state(false);
  type View = Kind | 'thanks';
  const view = $derived<View>(sent ? 'thanks' : draft.kind);
  let shown = $state<View>(untrack(() => draft.kind));
  let hidden = $state(false);
  let switched = $state(false); // true once the view has changed
  let column: HTMLElement;
  let thanks = $state<HTMLElement>();
  let complete = $state(false); // everything filled in

  onMount(() => {
    const kind = kinds.find((k) => location.hash === HASH[k]);
    if (kind) draft.kind = shown = kind;
  });

  function choose(kind: Kind) {
    sent = false;
    draft.kind = kind;
    replaceState(HASH[kind], page.state);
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
  <p class="label tags words">
    {#each kinds as kind, i (kind)}
      <span class="hover fade" class:active={draft.kind === kind} style:--i={start + i} out:leave|global>
        <button type="button" aria-pressed={draft.kind === kind} onclick={() => choose(kind)}
          >{support[kind].title}</button
        >
      </span>
    {/each}
  </p>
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
      {@render choice(1)}
    </div>

    <div class="view fade" class:now={switched} class:is-hidden={hidden} style:--i={3} out:leave|global>
      {#if shown === 'thanks'}
        <div class="blocks" tabindex="-1" bind:this={thanks}>
          <Blocks blocks={support.thanks} />
        </div>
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
    class:is-hidden={shown === 'thanks'}
    style:--i={4}
    style:--text-cols={TEXT_COLUMNS}
    out:leave|global
  >
    <span class="hover" class:active={complete}><button type="submit" form={FORM_ID}>{SEND}</button></span>
    <p class="note"><Inlines parts={support.note} /></p>
  </div>
</Panel>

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
  /* The words: 2 units under the text (as under an issue's abstract),
     one under the other, 1 unit apart (as the legal pages' titles) */
  .words {
    margin-top: calc(2 * var(--u));
    display: grid;
    justify-items: start;
    gap: var(--u);
  }
  .words button {
    cursor: pointer;
  }
  .words > span {
    white-space: nowrap;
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
    padding: calc(4 * var(--u)) 0 calc(5 * var(--u)) var(--col);
    display: grid;
    /* the note two columns after the button's start, as the tagline
       after DELUS (at least a unit after the button) */
    grid-template-columns: minmax(calc(2 * var(--col)), max-content) minmax(0, 1fr);
    align-items: baseline;
    font: var(--type-ui);
    background: linear-gradient(to bottom, transparent, var(--bg) calc(4 * var(--u)));
  }
  .bar > * {
    pointer-events: auto;
  }
  .bar > .hover {
    padding-right: var(--u);
  }
  /* The button in capitals, as DELUS in the footer (Marco, 7 Dec) */
  .bar button {
    text-transform: uppercase;
    cursor: pointer;
  }
  .note {
    margin: 0;
    color: var(--ink-quiet);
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
  }
</style>
