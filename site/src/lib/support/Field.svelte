<!--
  ONE FIELD of the Support form: its name in small capitals, quiet, over
  a line of text (--type-text) on a thin quiet line — as the newsletter's
  field. Typing in it, the name and the line are in full ink; under the
  pointer the line takes half the ink. Everything fades (--hover).

  A problem with what is typed (`message`) is said under the line, in the
  menu's type, in the space before the next row (nothing moves), and the
  line turns to full ink.
  It is said only when it helps, never while typing:
  - leaving a field with something wrong in it (an address without @);
  - when the form is sent (`submits` counts the tries): every field
    still empty or wrong;
  and it goes as soon as what is typed is right.

  `lowercase` (an email address): shown in small letters as it is typed
  (only shown: the caret never jumps), kept so — and without spaces at
  either end — on leaving the field.

  `suffix`: a word after what is typed (CHF after an amount), which
  follows the text as it grows. `filter`: what may be typed (digits).
  The whole line is the field: a click anywhere on it puts the caret in.

  `options`: a list to choose from instead of a text (the countries): the
  browser's own list — the iPhone's picker; typing a name's first letters
  goes to it — in a field as the others, a small arrow at the line's end
  (quiet, in ink under the pointer or while choosing).

  `multiline`: a text of several lines (a message): it starts a line high
  and grows with what is typed (the ghost, the same text, unseen, gives
  the height); Enter makes a new line. `words`: how many words it takes —
  for its last 20, a quiet count at the right under the line ("12 words
  left"), in ink past them ("3 words too many"); nothing is cut.

  Its width in the form's six tracks (SupportForm.svelte): `size` whole,
  half, third or two thirds; `start` begins a line. Thirds stand three a
  line where they fit (the form at least 540px wide), else two, and two
  thirds take the whole line; on a form narrower than 400px (Phone)
  every field takes the whole line — but `pair`: two fields that share a
  line there, half each (Name · Surname, Postcode · City: Marco, 8 Dec).
-->
<script lang="ts">
  import {untrack} from 'svelte';
  import type {HTMLInputAttributes, HTMLSelectAttributes, HTMLTextareaAttributes} from 'svelte/elements';

  // (the input's own `size` is set here: see .sized below)
  type Props = Omit<HTMLInputAttributes, 'value' | 'size'> & {
    label: string;
    value: string;
    message?: string;
    submits?: number;
    suffix?: string;
    filter?: (value: string) => string;
    options?: string[];
    multiline?: boolean;
    words?: number;
    lowercase?: boolean;
    size?: 'whole' | 'half' | 'third' | 'twoThirds';
    start?: boolean; // begins a line
    pair?: boolean; // on a narrow form (Phone), half a line, beside the other of its pair
    appear?: boolean; // fades in when it comes (a field shown only at times)
  };
  let {
    label,
    value = $bindable(),
    message = '',
    submits = 0,
    suffix,
    filter,
    options,
    multiline = false,
    words,
    lowercase = false,
    size = 'half',
    start = false,
    pair = false,
    appear = false,
    ...input
  }: Props = $props();
  const id = $props.id();

  let flagged = $state(false); // the problem is said
  let said = $state(''); // what was said last: stays while its row closes

  const flag = () => {
    flagged = !!message;
    if (flagged) said = message;
  };
  // Sent: say what is wrong
  let tries = untrack(() => submits);
  $effect(() => {
    if (submits === tries) return;
    tries = submits;
    untrack(flag);
  });
  // Typing: the problem said goes once it is solved — or has changed
  // (it will be said again on leaving, if still there)
  function typed() {
    if (filter) {
      const kept = filter(value);
      if (kept !== value) value = kept;
    }
    if (flagged && message !== said) flagged = false;
  }
  // The words left (`words`): counted on spaces
  const remaining = $derived(
    words === undefined ? undefined : words - (value.trim() ? value.trim().split(/\s+/).length : 0)
  );
  const counted = $derived(
    remaining === undefined
      ? ''
      : remaining >= 0
        ? `${remaining} word${remaining === 1 ? '' : 's'} left`
        : `${-remaining} word${remaining === -1 ? '' : 's'} too many`
  );

  // Leaving: what is wrong with what was typed (not a field left empty)
  function left() {
    if (lowercase) value = value.trim().toLowerCase();
    if (value.trim()) flag();
  }
</script>

<div class="field {size}" class:start class:pair class:fade={appear} class:now={appear} class:wrong={flagged}>
  <label class="label name" for={id}>{label}</label>
  <label class="line" for={id}>
    {#if options}
      <span class="input">
        <select
          {id}
          bind:value
          onchange={typed}
          onblur={left}
          aria-invalid={flagged}
          aria-describedby={flagged ? `${id}-said` : undefined}
          {...input as HTMLSelectAttributes}
        >
          <option value="" disabled></option>
          {#each options as option (option)}
            <option value={option}>{option}</option>
          {/each}
        </select>
      </span>
      <span class="arrow" aria-hidden="true"></span>
    {:else if multiline}
      <span class="input grow">
        <!-- (a space after the text: a new line typed at its end shows at once) -->
        <span class="ghost" aria-hidden="true">{`${value} `}</span>
        <textarea
          {id}
          bind:value
          oninput={typed}
          onblur={left}
          rows="1"
          aria-invalid={flagged}
          aria-describedby={flagged ? `${id}-said` : undefined}
          {...input as HTMLTextareaAttributes}
        ></textarea>
      </span>
    {:else}
    <span class="input" class:sized={suffix}>
      {#if suffix}<span class="ghost" aria-hidden="true">{value}</span>{/if}
      <input
        {id}
        class:lowercase
        bind:value
        oninput={typed}
        onblur={left}
        aria-invalid={flagged}
        aria-describedby={flagged ? `${id}-said` : undefined}
        size={suffix ? 1 : undefined}
        {...input}
      />
    </span>
    {#if suffix}<span class="suffix" aria-hidden="true">{suffix}</span>{/if}
    {/if}
  </label>
  <div class="said" class:open={flagged}>
    <p id="{id}-said"><span>{said}</span></p>
  </div>
  {#if remaining !== undefined}
    <p class="count" class:shown={remaining <= 20} class:over={remaining < 0} aria-live="polite">{counted}</p>
  {/if}
</div>

<style>
  /* (its rows keep their height when a field beside it is taller — its
     problem said: the lines of a row stay level) */
  .field {
    position: relative;
    display: grid;
    align-content: start;
    min-width: 0;
  }
  .whole {
    grid-column: 1 / -1;
  }
  /* (the span on the end: a field that begins a line sets the start) */
  .half {
    grid-column-end: span 3;
  }
  .third {
    grid-column-end: span 2;
  }
  .twoThirds {
    grid-column-end: span 4;
  }
  .start {
    grid-column-start: 1;
  }
  @container (max-width: 539px) {
    .third {
      grid-column-end: span 3;
    }
    .twoThirds {
      grid-column: 1 / -1;
    }
  }
  @container (max-width: 399px) {
    .field {
      grid-column: 1 / -1;
    }
    .field.pair {
      grid-column: auto / span 3;
    }
    .field.pair.start {
      grid-column-start: 1;
    }
  }

  /* The name: quiet, full ink while typing */
  .name {
    margin-bottom: var(--u);
    color: color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    transition: --lit var(--hover);
  }
  .field:focus-within .name {
    --lit: 1;
  }

  /* The line: half the ink under the pointer, full ink while typing or
     when something is wrong */
  .line {
    display: flex;
    align-items: baseline;
    gap: var(--u);
    padding-bottom: var(--u);
    border-bottom: 1px solid color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    cursor: text;
    transition: --lit var(--hover);
  }
  .field:hover .line {
    --lit: 0.5;
  }
  .field:focus-within .line,
  .field.wrong .line {
    --lit: 1;
  }

  .input {
    flex: 1;
    min-width: 0;
    display: grid;
  }
  /* (input and list exactly a line high, 3 units: Safari draws an input
     a pixel taller than its line, and the lines of a row would differ) */
  input,
  select {
    height: calc(3 * var(--u));
  }
  input {
    width: 100%;
    min-width: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: none;
    font: var(--type-text);
    color: var(--ink);
    caret-color: var(--ink);
    outline: none;
    appearance: none;
  }
  input.lowercase {
    text-transform: lowercase;
  }
  /* The browser's own colours for what it fills in itself (a saved
     address): none — the text in ink, on the page's ground */
  input:autofill,
  input:-webkit-autofill {
    -webkit-text-fill-color: var(--ink);
    -webkit-box-shadow: 0 0 0 100px var(--bg) inset;
    transition: background-color 1000000s;
  }

  /* A list to choose from: the field's look; the arrow over its end
     (the list opens wherever the line is clicked) */
  .line {
    position: relative;
  }
  select {
    width: 100%;
    min-width: 0;
    padding: 0 calc(2 * var(--u)) 0 0;
    border: 0;
    border-radius: 0;
    background: none;
    font: var(--type-text);
    color: var(--ink);
    outline: none;
    appearance: none;
    text-overflow: ellipsis;
    cursor: pointer;
  }
  /* The list the browser opens: its own colours, in the page's tone */
  option {
    color: CanvasText;
    background-color: Canvas;
  }
  /* The arrow (⌄, drawn: 1 unit, as the link's ↗), centred on the text's
     line; quiet, in ink under the pointer or while choosing */
  .arrow {
    position: absolute;
    right: 0;
    top: var(--u);
    width: var(--u);
    height: var(--u);
    background: color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' fill='none' stroke='black' stroke-width='1.25'%3E%3Cpath d='M0.5 2.25 4 5.75l3.5-3.5'/%3E%3C/svg%3E")
      center / contain no-repeat;
    pointer-events: none;
    transition: --lit var(--hover);
  }
  .field:hover .arrow,
  .field:focus-within .arrow {
    --lit: 1;
  }

  /* Several lines: the text and its ghost in one cell — the ghost, unseen,
     the same text, gives the height, so the field grows line by line */
  .grow {
    grid-template-columns: minmax(0, 1fr); /* (the line's width: the ghost wraps in it) */
  }
  .grow > * {
    grid-area: 1 / 1;
    font: var(--type-text);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .grow .ghost {
    visibility: hidden;
    white-space: pre-wrap; /* (over the one-line ghost's, below) */
  }
  textarea {
    height: 100%;
    min-height: calc(3 * var(--u));
    padding: 0;
    border: 0;
    border-radius: 0;
    background: none;
    color: var(--ink);
    caret-color: var(--ink);
    outline: none;
    resize: none;
    overflow: hidden;
  }

  /* With a word after it: the field as wide as what is typed (the ghost,
     the same text, unseen, gives the width; the input itself is made one
     character wide, size=1, so that its own width doesn't count), the
     word right after */
  .sized {
    flex: none;
  }
  .ghost,
  .sized input {
    grid-area: 1 / 1;
    font: var(--type-text);
  }
  .ghost {
    visibility: hidden;
    white-space: pre;
    min-width: 1ch; /* room for the caret, empty */
  }
  .suffix {
    flex: 1;
    font: var(--type-text);
    color: var(--ink-quiet);
  }

  /* What is wrong: under the line, in the space between rows — it moves
     nothing (Marco, 7 Dec): it fades in and out where it is */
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
  /* The words left: under the line at its right end, where a problem
     would be said (that at the left); quiet, in ink past the limit */
  .count {
    position: absolute;
    top: 100%;
    right: 0;
    margin: 0;
    padding-top: var(--u);
    font: var(--type-ui);
    color: var(--ink-quiet);
    opacity: 0;
    pointer-events: none;
    transition:
      opacity var(--hover),
      color var(--hover);
  }
  .count.shown {
    opacity: 1;
  }
  .count.over {
    color: var(--ink);
  }
</style>
