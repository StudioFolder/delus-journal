<!--
  What a reader can do with an article — two words, pure text, in small
  capitals (.label), quiet → full ink under the pointer (.hover), one per
  line, one unit apart:
  - Download: a title (not a link: the link is its detail, below).
    Without a PDF it is there all the same.
  - Cite: a title; its detail, the citation, is what copies it to the
    clipboard (Marco, 29 Nov): under the pointer the citation turns to
    full ink and the title reads "Copy", lit; a click on either copies,
    and the title reads "Copied" for a moment (--copied-time), as Cite.svelte.
  DETAILS (`details`: while the pointer is over the band; always where
  nothing can hover): under Download, the file and its size ("PDF,
  3.1 MB"), which is the link that downloads it (Sanity's ?dl=: saved,
  not opened) — quiet, full ink under the pointer, and a small arrow
  pointing down fades in at its end (as the arrow of the links to other
  sites, at the size of the colophon's; Marco, 29 Nov); under Cite, the citation (ending with its DOI), the journal
  in italics (Styrene has no italic file yet: slanted by the browser). In
  the small Styrene (--type-ui), quiet, one unit under their word.
  Opening, once the notes above have faded out, the room is made (the
  words rise), then the details fade in; closing, the reverse — never two
  at once. The page brings the notes back after (.band-notes.waits).
-->
<script lang="ts">
  import Inlines from './Inlines.svelte';
  import {onDestroy} from 'svelte';
  import {time} from '#lib/motion/time.ts';
  import {copy} from './copy.ts';
  import type {Inline} from '#lib/data/fixtures.ts';
  import {megabytes, plain} from '#lib/data/format.ts';

  let {
    pdf,
    pdfSize,
    citation,
    details = false
  }: {pdf?: string; pdfSize?: number; citation: Inline[]; details?: boolean} = $props();

  // Cite: pointed at (the citation or its title, with a mouse), copied
  let pointed = $state(false);
  let copied = $state(false);
  let back: ReturnType<typeof setTimeout>;
  const point = (e: PointerEvent) => e.pointerType === 'mouse' && (pointed = true);
  async function cite() {
    try {
      await copy(plain(citation));
    } catch {
      return; // the browser refused: nothing was copied, so nothing is claimed
    }
    copied = true;
    clearTimeout(back);
    back = setTimeout(() => (copied = false), time('--copied-time'));
  }
  onDestroy(() => clearTimeout(back));
</script>

<div class="actions" class:details>
  <div class="action">
    <span class="label title">Download</span>
    <div class="more">
      <div>
        <div class="text">
          {#if pdf}
            <p><span class="hover file"><a href="{pdf}?dl=">{pdfSize ? `PDF, ${megabytes(pdfSize)}` : 'PDF'}</a></span></p>
          {:else}
            <p>{pdfSize ? `PDF, ${megabytes(pdfSize)}` : 'PDF'}</p>
          {/if}
        </div>
      </div>
    </div>
  </div>
  <div class="action">
    <span class="hover label" class:active={pointed || copied}>
      <button type="button" onclick={cite} onpointerenter={point} onpointerleave={() => (pointed = false)} aria-live="polite"
        >{copied ? 'Copied' : pointed ? 'Copy' : 'Cite'}</button
      >
    </span>
    <div class="more">
      <div>
        <div class="text">
          <p class="hover" class:active={pointed}>
            <button
              type="button"
              class="citation"
              aria-label="Copy the citation"
              onclick={cite}
              onpointerenter={point}
              onpointerleave={() => (pointed = false)}><Inlines parts={citation} sc={false} /></button
            >
          </p>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .actions {
    display: grid;
    justify-items: start;
    gap: var(--u);
    font: var(--type-ui);
  }
  .action {
    display: grid;
    justify-items: start;
  }
  .action button {
    cursor: pointer;
  }
  /* The citation as a button: the text's own look, left-aligned */
  .citation {
    text-align: left;
  }
  .title {
    color: var(--ink-quiet);
    cursor: default;
  }
  /* The PDF's line: the arrow pointing down at its end, only under the
     pointer — drawn as the About colophon's arrows (.link, styles.css),
     but as tall as the line's capitals (Marco, 29 Nov: 1cap, about 10px),
     its stroke kept at their weight (1 in the 8-unit drawing ≈ 1.25px) */
  .file::after {
    content: '';
    display: inline-block;
    width: 1cap;
    height: 1cap;
    margin-left: var(--u);
    background: color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' fill='none' stroke='black' stroke-width='1'%3E%3Cpath d='M4 0.5V7.5M0.5 4 4 7.5 7.5 4'/%3E%3C/svg%3E")
      center / contain no-repeat;
    opacity: 0;
    transition:
      opacity var(--hover),
      --lit var(--hover);
  }
  /* (with the keyboard too, but not after a click: a clicked link keeps
     the focus, and the arrow would stay) */
  .file:hover::after,
  .file:has(a:focus-visible)::after {
    --lit: 1;
    opacity: 1;
  }

  /* The details: a row that opens (its height), then their text fades in */
  .more {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--fade-time) ease var(--fade-out-time);
  }
  /* Closed, nothing of them takes room: the words keep their spacing
     (the padding is inside, on .text) */
  .more > div {
    overflow: hidden;
    min-height: 0;
    opacity: 0;
    transition: opacity var(--fade-out-time) ease 0s;
  }
  .text {
    display: grid;
    gap: var(--u);
    padding-top: var(--u); /* under its word */
    padding-bottom: var(--u); /* with the gap: 2 units before the next word */
    font: var(--type-ui);
    color: var(--ink-quiet);
    overflow-wrap: anywhere; /* a long address breaks rather than leaving the band */
  }
  /* Opening waits for the notes above to fade out (the band's notes go
     as the pointer reaches the band), so nothing moves while they fade */
  .details .more {
    grid-template-rows: 1fr;
    transition-delay: var(--fade-out-time);
  }
  .details .more > div {
    opacity: 1;
    transition: opacity var(--fade-time) ease calc(var(--fade-out-time) + var(--fade-time));
  }
  .action:last-child .text {
    padding-bottom: 0;
  }
</style>
