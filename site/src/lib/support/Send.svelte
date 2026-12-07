<!--
  THE BUTTON THAT SENDS THE SUPPORT FORM — its word (Confirm) in the
  footer's type, in capitals (as DELUS), in a pill drawn with the fields'
  line (Marco, 7 Dec): 1px, quiet; in ink once everything is filled in
  (`ready`), the word with it. Under the pointer the pill fills with the
  ink and the word is cut out of it (the ground's colour) — in the dark
  tone a light pill, a dark word. A unit above and below the word, two
  on each side.

  Used twice: on the footer's line (the page: `outside` the form, it
  sends it by its id) and, on Phone, after the fields (SupportForm).
-->
<script lang="ts">
  import {FORM_ID, SEND} from './draft.svelte.ts';

  let {ready = false, outside = false}: {ready?: boolean; outside?: boolean} = $props();
</script>

<button type="submit" form={outside ? FORM_ID : undefined} class:ready>{SEND}</button>

<style>
  button {
    padding: var(--u) calc(2 * var(--u));
    border: 1px solid color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    border-radius: calc(2 * var(--u)); /* half its height: a pill */
    font: var(--type-ui);
    text-transform: uppercase;
    color: color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    background-color: transparent;
    cursor: pointer;
    transition:
      --lit var(--hover),
      color var(--hover),
      background-color var(--hover);
  }
  button.ready {
    --lit: 1;
  }
  button:hover {
    --lit: 1;
    color: var(--bg);
    background-color: var(--ink);
  }
</style>
