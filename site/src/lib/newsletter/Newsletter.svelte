<!--
  NEWSLETTER — a field to subscribe, at the bottom of the band, just above
  the footer (on mobile, just above the bottom zone). On the About page.

  - a title in small capitals ("Subscribe to our newsletter"), quiet;
  - one line: the email field over a single thin line, and on its right
    a return arrow (↵) that appears only once something has been typed;
  - field and title work and look as a field of the Support form
    (support/Field.svelte — Marco, 8 Dec): no placeholder; the title in
    full ink while typing; the line half the ink under the pointer, full
    ink while typing or when something is wrong; the address shown in
    small letters, kept so on leaving; what is wrong said under the line
    (moving nothing), on leaving the field or on sending, gone once right;
  - the line ends where the footer's tagline ends (DELUS, two columns,
    the tagline), so the two share their right edge; on mobile it takes
    the whole width.

  The band panel above it carries `above-newsletter`, so its content stops
  before the newsletter. `i`: the newsletter's place in the page's cascade.

  On Phone it is not at the bottom: it follows the page's content (the
  About page's credits). The page places a second one there, `inline`
  (no panel of its own), shown on Phone only; the one in its panel is
  shown on the other screens only.

  No newsletter service yet: the form only checks the address and sends
  nothing.
-->
<script lang="ts">
  import Panel from '#lib/grid/Panel.svelte';
  import {leave} from '#lib/motion/leave.ts';
  import {page} from '$app/state';

  let {i = 0, inline = false}: {i?: number; inline?: boolean} = $props();
  const id = $props.id(); // the page has two of them: each its own field id

  // What is wrong, as in the Support form (support/SupportForm.svelte)
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let value = $state('');
  const problem = $derived(
    !value.trim() ? 'Please fill this in' : EMAIL.test(value.trim()) ? '' : 'Please check this address'
  );
  let flagged = $state(false); // the problem is said
  let said = $state(''); // what was said last: stays while it fades out
  const flag = () => {
    flagged = !!problem;
    if (flagged) said = problem;
  };
  // typing: the problem said goes once solved — or changed
  const typed = () => flagged && problem !== said && (flagged = false);
  // leaving: small letters, no spaces at either end; what is wrong with
  // what was typed (not a field left empty)
  function left() {
    value = value.trim().toLowerCase();
    if (value) flag();
  }
  // sending: no service yet — only what is wrong is said
  function send(e: SubmitEvent) {
    e.preventDefault();
    flag();
  }
</script>

{#snippet form()}
  <form
    class="newsletter fade"
    class:inline
    class:wrong={flagged}
    style:--i={i}
    novalidate
    onsubmit={send}
    out:leave|global
  >
    <label class="label" for="{id}-email">Subscribe to our newsletter</label>
    <div class="field">
      <input
        id="{id}-email"
        type="email"
        name="email"
        bind:value
        oninput={typed}
        onblur={left}
        aria-invalid={flagged}
        aria-describedby={flagged ? `${id}-said` : undefined}
        inputmode="email"
        autocomplete="email"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="send"
      />
      <button type="submit" class:typed={value !== ''} aria-label="Subscribe"></button>
    </div>
    <div class="said" class:open={flagged}>
      <p id="{id}-said"><span>{said}</span></p>
    </div>
    <!-- Gives the form its width: two columns and the footer's tagline -->
    <span class="measure" aria-hidden="true">{page.data.site.tagline}</span>
  </form>
{/snippet}

{#if inline}
  {@render form()}
{:else}
  <Panel area="band" inset class="on-band from-bottom">
    {@render form()}
  </Panel>
{/if}

<style>
  /* Content above stops before the newsletter: the footer's room as every
     from-top panel, plus the newsletter (7 units: title 2, gap 1, field
     3 + 1) and 5 units of air (as between menu and content) */
  :global(.stage .on-band.from-top.above-newsletter) {
    padding-bottom: calc(var(--foot-room) + 12 * var(--u));
  }

  .newsletter {
    position: relative; /* holds what is said under the line */
    display: grid;
    width: max-content;
  }
  .newsletter.inline {
    display: none; /* Phone only (below) */
  }
  .measure {
    height: 0;
    overflow: hidden;
    visibility: hidden;
    padding-left: calc(2 * var(--col)); /* the tagline starts two columns after DELUS */
    font: var(--type-ui);
    white-space: nowrap;
  }
  /* The title: quiet, full ink while typing */
  .label {
    margin-bottom: var(--u);
    color: color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    transition: --lit var(--hover);
  }
  .newsletter:focus-within .label {
    --lit: 1;
  }
  .field {
    display: flex;
    align-items: center;
    gap: calc(2 * var(--u));
    padding-bottom: var(--u);
    border-bottom: 1px solid
      color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    cursor: text;
    transition: --lit var(--hover);
  }
  /* The line: half the ink under the pointer, full ink while typing or
     when something is wrong */
  .newsletter:hover .field {
    --lit: 0.5;
  }
  .field:focus-within,
  .wrong .field {
    --lit: 1;
  }
  input {
    flex: 1;
    width: 0; /* the width comes from the measure, not from the field */
    height: calc(3 * var(--u)); /* a line high, as the Support form's fields */
    padding: 0;
    border: 0;
    border-radius: 0;
    background: none;
    font: var(--type-text);
    color: var(--ink);
    caret-color: var(--ink);
    text-transform: lowercase;
    outline: none;
    appearance: none;
  }
  /* The browser's own colours for what it fills in itself: none */
  input:autofill,
  input:-webkit-autofill {
    -webkit-text-fill-color: var(--ink);
    -webkit-box-shadow: 0 0 0 100px var(--bg) inset;
    transition: background-color 1000000s;
  }
  /* The return arrow (↵, drawn: neither font has a plain one), 1.5 units
     square, quiet → full ink under the pointer; it fades in once something
     has been typed */
  button {
    flex: none;
    width: calc(1.5 * var(--u));
    height: calc(1.5 * var(--u));
    background: color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='none' stroke='black' stroke-width='1.25'%3E%3Cpath d='M10.5 1.5v5.5H2M5 4 2 7l3 3'/%3E%3C/svg%3E")
      center / contain no-repeat;
    cursor: pointer;
    transition:
      opacity var(--hover),
      --lit var(--hover);
  }
  button:hover {
    --lit: 1;
  }
  button:not(.typed) {
    opacity: 0;
    pointer-events: none;
  }

  /* What is wrong: under the line, moving nothing — it fades in and out
     where it is (as in the Support form) */
  .said {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--hover);
  }
  .said.open {
    opacity: 1;
  }
  .said span {
    display: block;
    padding-top: var(--u);
    font: var(--type-ui);
  }

  /* Phone: after the content, the whole width; the panel at the bottom
     is not shown, so the content above ends as on any page */
  @media (max-width: 767px) {
    :global(.stage .on-band.from-top.above-newsletter) {
      padding-bottom: 0;
    }
    .newsletter {
      display: none;
    }
    .newsletter.inline {
      display: grid;
      width: 100%;
    }
    .measure {
      display: none;
    }
  }
</style>
