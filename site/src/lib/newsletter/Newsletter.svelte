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

  SENDING (10 Dec). No newsletter service yet (Johanna): the address is
  only kept, for the editors, in the Studio's Newsletter subscribers — sent
  to the site's Worker (worker/index.ts, /api/newsletter), with Turnstile's
  token (support/turnstile.ts: the page that shows the field places the
  widget's box, as About does) and the field no one sees (the bots').
  What the visitor sees (Marco, 10 Dec):
  - Enter, or the arrow: while the address is on its way it stands at half
    strength, and can't be changed;
  - kept: the arrow gives way to a check mark, drawn in its place (the
    mark of Cite.svelte's `tick`: same size, stroke and timing, --icon),
    while the address fades out (--fade-time), leaving the field empty;
    after a moment (--copied-time) the mark fades out too. Typing again
    sends it away at once. A screen reader hears "Thank you for
    subscribing";
  - not kept: no mark; the address stays, and under the line, where what
    is wrong is said, the Support form's words (FAILED) — gone at the next
    letter typed.
  Where there is no Worker (npm run dev) it always fails.
-->
<script lang="ts">
  import {onDestroy} from 'svelte';
  import Panel from '#lib/grid/Panel.svelte';
  import {leave} from '#lib/motion/leave.ts';
  import {time} from '#lib/motion/time.ts';
  import {FAILED} from '#lib/support/request.svelte.ts';
  import {renew, start, token} from '#lib/support/turnstile.ts';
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
  // The sending: on its way, kept (the mark stands), or not kept
  let phase = $state<'' | 'sending' | 'kept' | 'failed'>('');
  let leaving = $state(false); // the address kept is fading out
  let website = $state(''); // (the bots' field)
  let back: ReturnType<typeof setTimeout>;
  let empty: ReturnType<typeof setTimeout>;
  onDestroy(() => (clearTimeout(back), clearTimeout(empty)));
  const flag = () => {
    flagged = !!problem;
    if (flagged) {
      said = problem;
      if (phase === 'failed') phase = '';
    }
  };
  // typing: the problem said goes once solved — or changed; so does what
  // was said of the last sending, and its mark
  function typed() {
    if (phase === 'failed' || phase === 'kept') {
      clearTimeout(back);
      phase = '';
    }
    if (flagged && problem !== said) flagged = false;
  }
  // leaving: small letters, no spaces at either end; what is wrong with
  // what was typed (not a field left empty)
  function left() {
    value = value.trim().toLowerCase();
    if (value) flag();
  }
  // sending: what is wrong is said; else the address goes to the Worker
  async function send(e: SubmitEvent) {
    e.preventDefault();
    if (phase === 'sending' || leaving) return;
    value = value.trim().toLowerCase();
    flag();
    if (flagged) return;
    clearTimeout(back);
    phase = 'sending';
    let ok = false;
    try {
      const turnstile = await token();
      const r = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({email: value, website, turnstile})
      });
      ok = r.ok && ((await r.json()) as {ok?: boolean}).ok === true;
    } catch {
      ok = false;
    }
    renew();
    if (!ok) {
      said = FAILED;
      phase = 'failed';
      return;
    }
    // kept: the mark is drawn, the address fades out and is then gone
    phase = 'kept';
    leaving = true;
    empty = setTimeout(() => {
      value = '';
      leaving = false;
    }, time('--fade-time'));
    back = setTimeout(() => phase === 'kept' && (phase = ''), time('--copied-time'));
  }
</script>

{#snippet form()}
  <form
    class="newsletter fade"
    class:inline
    class:wrong={flagged || phase === 'failed'}
    class:sending={phase === 'sending'}
    class:kept={phase === 'kept'}
    style:--i={i}
    novalidate
    onsubmit={send}
    onfocusin={() => start().catch(() => {})}
    out:leave|global
  >
    <label class="label" for="{id}-email">Subscribe to our newsletter</label>
    <!-- (the bots' field: out of sight, out of the tab order) -->
    <input class="trap" name="extra" tabindex="-1" autocomplete="off" aria-hidden="true" bind:value={website} />
    <div class="field">
      <input
        id="{id}-email"
        class:leaving
        type="email"
        name="email"
        bind:value
        oninput={typed}
        onblur={left}
        readonly={phase === 'sending' || leaving}
        aria-invalid={flagged}
        aria-describedby={flagged || phase === 'failed' ? `${id}-said` : undefined}
        inputmode="email"
        autocomplete="email"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="send"
      />
      <!-- The arrow and the mark in one place -->
      <span class="end">
        <button
          type="submit"
          class:typed={value !== ''}
          aria-label="Subscribe"
          aria-disabled={phase === 'sending'}
        ></button>
        <svg class="mark" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M1.5 6.5 4.5 9.5 10.5 2.5" pathLength="1" />
        </svg>
      </span>
    </div>
    <div class="said" class:open={flagged || phase === 'failed'}>
      <p id="{id}-said"><span>{said}</span></p>
    </div>
    <span class="unseen" role="status">{phase === 'kept' ? 'Thank you for subscribing' : phase === 'failed' ? FAILED : ''}</span>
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
    transition: opacity var(--hover);
  }
  /* On its way: at half strength. Kept: it fades out (then the field is
     emptied: send()) */
  .sending input:not(.trap) {
    opacity: 0.5;
  }
  input.leaving {
    opacity: 0;
    transition: opacity var(--fade-time) ease;
  }
  /* (the bots' field, as the Support form's) */
  .trap {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    opacity: 0;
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
  .end {
    flex: none;
    display: grid;
    width: calc(1.5 * var(--u));
    height: calc(1.5 * var(--u));
  }
  button,
  .mark {
    grid-area: 1 / 1;
    width: 100%;
    height: 100%;
  }
  button {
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
  .sending button {
    pointer-events: none;
  }
  /* Kept: the arrow fades out at once and the check mark is drawn in its
     place (as Cite.svelte's `tick`: drawn in SVG — a mask can't be drawn
     stroke by stroke — stroke 1.25, as the other icons; --icon, as every
     icon that changes state), in full ink; when its moment is over it
     fades out, and is undrawn once faded */
  .kept button {
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--fade-out-time) ease 0s;
  }
  .mark {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.25;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--fade-out-time) ease 0s;
  }
  .mark path {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    transition: stroke-dashoffset 0s linear var(--fade-out-time);
  }
  .kept .mark {
    opacity: 1;
    transition: none;
  }
  .kept .mark path {
    stroke-dashoffset: 0;
    transition: stroke-dashoffset var(--icon) var(--fade-out-time);
  }
  /* Heard, not seen */
  .unseen {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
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
