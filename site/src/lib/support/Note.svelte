<!--
  THE NOTE BY THE BUTTON (the CMS: what follows, the invoice) — or, in its
  place, while the form is being sent, "Sending…" (as quiet as the note),
  or, if the sending failed, why the form is still there (FAILED, in ink).
  One in the other's place, fading; nothing moves: all three are always
  there, in one cell, as tall as the tallest (each on the note's last line,
  where the button's word stands). For a screen reader what is said is
  read out when it comes (`unseen`). Used twice, as the button: on the
  footer's line (the page) and, on Phone, after the fields.
-->
<script lang="ts">
  import Inlines from '#lib/article/Inlines.svelte';
  import type {Inline} from '#lib/data/fixtures.ts';
  import {FAILED, SENDING, status} from './request.svelte.ts';

  let {note}: {note: string | Inline[]} = $props();
</script>

<span class="swap">
  <span class="failed" class:away={!status.failed} aria-hidden="true">{FAILED}</span>
  <span class:away={!status.sending} aria-hidden="true">{SENDING}</span>
  <span class:away={status.failed || status.sending} aria-hidden={status.failed || status.sending}
    ><Inlines parts={note} /></span
  >
</span>
<span class="unseen" role="status">{status.sending ? SENDING : status.failed ? FAILED : ''}</span>

<style>
  /* (the note last: the line's baseline is its last line's) */
  .swap {
    display: grid;
    align-items: end;
  }
  .swap > span {
    grid-area: 1 / 1;
    transition: opacity var(--hover);
  }
  .away {
    opacity: 0;
  }
  .failed {
    color: var(--ink);
  }
  .unseen {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
