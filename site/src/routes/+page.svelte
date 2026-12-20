<!--
  Home. The band for this URL is set in #lib/grid/layouts.ts: Large (it
  no longer changes while the pointer is on the image — Marco, 13 Nov).

  - The statement sits at the top of the band, under the menu, one column
    in from each side. Its width follows the band as it resizes; the type
    size stays the same and the lines re-break.
  - The highlight on view sits at the bottom of the band, above the
    footer: a line of labels in small capitals, apart as the items of
    the menu, then a text. Same width and type as the statement. What
    they say depends on what the highlight is — an issue, an article, a
    news item (lib/home/highlights.ts). A label that is a link is quiet,
    full ink under the pointer (Buy ↗, Read), as on an issue's page.
  - Its image sits on the background, in the middle of the space to the
    right of the band (13 columns wide), in the proportions of the book
    cover — or, where the highlight has an image with its file (an
    article's, an issue's cover, a news item's first image:
    lib/home/highlights.ts), in the image's own format, as large as fits
    in that box, as the entries on an issue's page (24 Nov). Without one,
    the box stays empty. It is a link to the highlight's content
    (an issue, an article, a news item), lit under the pointer as every
    image that is a link; over it the pointer is the word Read (use:word,
    #lib/pointer — 8 Dec). It follows the band: when the band
    shrinks, the image moves to the middle of the larger space.
  - An issue's highlight can have a video in place of its image (Marco,
    10 Dec): played across the whole screen, under the band
    (lib/home/Film.svelte); the image's box is then not shown (`filmed`).
    Not on mobile, nor where videos don't play by themselves: the image,
    as above.

  HIGHLIGHTS — the home page shows a series of them, one at a time
  (fixtures.ts for now; later chosen by the editors). Scrolling moves to
  the next or the previous one: text and image fade out, then the new
  ones fade in; the statement stays. One scroll gesture = one step; also
  the arrow keys (up/down and left/right, 24 Nov), Page Up/Down, and a
  swipe on touch screens.
  They also move on by themselves (Marco, 15 Nov): each stays
  --highlight-time, shown by the dots on the footer's line
  (lib/home/Dots.svelte: one per highlight, the current one longer, with
  a bar filling up until the next); a step by hand, or a click on a dot,
  starts the time again. Not with reduced motion. **The time stands
  still while the pointer is on the highlight** — its text or its image
  — **or the keyboard is in it** (15 Nov): nothing changes under a
  reader, or under a link about to be followed; the bar stops where it
  is and goes on from there.

  ROOM (8 Dec, Marco) — statement and highlight are two layers, one at the
  top of the band, one at its bottom: where the window is too short (or
  too narrow: more lines) for both, they would overlap. So, on desktop:
    1. the highlight's text takes only the room left under the statement,
       with 5 units of air between them: cut at a whole line, fading out
       over its last 4 units (as the band's content where it is cut);
    2. where fewer than 2 lines would be left, the statement gives way
       instead: it fades out while that highlight is on view (with the
       highlight it replaces), and the highlight's text takes the band,
       still cut if even that is not enough.
  Where everything fits, nothing of this applies: the page is as before.
  Every highlight's whole text is measured in an unseen copy (`measure`),
  so the room is known before it is shown.

  MOBILE — one column that scrolls in the ordinary way, under the header:
  the statement, then every highlight in turn (label, text, image). No
  steps and no fades between highlights; the intro plays the same way,
  with the first highlight coming up from below.

  INTRO — the first time the home page is shown in a visit:
    1. the statement appears word by word, in the middle of the band;
    2. a short pause;
    3. the page moves up as if it were scrolling: the statement rises to
       its place at the top of the band while the first highlight comes
       up from below, the same distance, fading in on the way;
    4. the image fades in once they have arrived.
  Later visits to the page show the final state directly. Timings are in
  styles.css (--word-time, --word-step, --intro-pause, --rise). Skipped
  when the visitor has asked for reduced motion.
-->
<script lang="ts">
  import {onDestroy, untrack} from 'svelte';
  import {afterNavigate} from '$app/navigation';
  import Panel from '#lib/grid/Panel.svelte';
  import {COVER_COLUMNS} from '#lib/grid/layouts.ts';
  import {leave} from '#lib/motion/leave.ts';
  import {hasPlayed, markPlayed} from '#lib/motion/once.ts';
  import {time} from '#lib/motion/time.ts';
  import {still} from '#lib/motion/still.ts';
  import {STEP, steps} from '#lib/motion/wheel.ts';
  import Acronyms from '#lib/type/Acronyms.svelte';
  import Inlines from '#lib/article/Inlines.svelte';
  import Dots from '#lib/home/Dots.svelte';
  import Film from '#lib/home/Film.svelte';
  import type {Tag} from '#lib/home/highlights.ts';
  import {opens} from '#lib/type/links.ts';
  import Picture from '#lib/image/Picture.svelte';
  import PointerWord from '#lib/pointer/PointerWord.svelte';
  import {word} from '#lib/pointer/word.svelte.ts';

  // How wide the image is on the screen (Picture: which file to ask for):
  // the cover's box, 13 columns of 36; on mobile the column
  const SIZES = '(max-width: 767px) 100vw, 36vw';

  // waiting: hidden, about to start · words: appearing in the middle ·
  // rising: moving to the top · done: the final state
  let phase = $state<'waiting' | 'words' | 'rising' | 'done'>(
    hasPlayed('home-intro') ? 'done' : 'waiting'
  );
  let statement: HTMLElement;
  let column: HTMLElement;
  // (the statement and the highlights, as they are shown: the page's load, +page.server.ts)
  let {data} = $props();
  const home = untrack(() => data);
  const words = home.statement.split(' ');
  let drop = $state(0); // how far below their final places statement and highlight start (px)
  let imageShown = $state(hasPlayed('home-intro'));
  let wait = $state(0); // before the first word: time for the band to arrive (ms)

  const timers: ReturnType<typeof setTimeout>[] = [];
  const after = (ms: number, run: () => void) => timers.push(setTimeout(run, ms));
  let left = false;
  onDestroy(() => {
    left = true;
    timers.forEach(clearTimeout);
  });

  afterNavigate(async (navigation) => {
    if (phase !== 'waiting') return;
    markPlayed('home-intro');
    if (still()) {
      imageShown = true;
      return void (phase = 'done');
    }

    await document.fonts.ready; // the statement's height changes when the fonts arrive
    if (left) return;

    // Measure the statement in its final place, then start it in the middle
    const text = statement.getBoundingClientRect();
    // The space between the menu (or, on phones, the header) and the bottom;
    // on phones the panel also runs under the header
    const panel = column.parentElement!.getBoundingClientRect();
    const top = innerWidth < 768 ? document.querySelector('.band-bg')!.getBoundingClientRect().bottom : panel.top;
    drop = (top + panel.bottom) / 2 - (text.top + text.height / 2);
    // Arriving from another page, the band moves first
    wait = navigation.type === 'enter' ? 0 : time('--move-time');
    phase = 'words';

    const shown = wait + (words.length - 1) * time('--word-step') + time('--word-time');
    const rise = shown + time('--intro-pause');
    const arrived = rise + time('--rise-time');
    after(rise, () => (phase = 'rising'));
    after(arrived, () => (phase = 'done'));
    // The image waits for the movement to end, like everything that appears;
    // its own fade already waits --move-time, so it is released that much earlier
    after(arrived - time('--move-time'), () => (imageShown = true));
  });

  // ---------- Highlights ----------
  const highlights = home.highlights;
  let at = $state(0); // the highlight on view
  let filmed = $state(false); // it is shown by its video, not by its image (Film)
  let swapping = $state(false); // one highlight is replacing another
  let hidden = $state(false); // text and image faded out, between two highlights

  // Round and round: after the last comes the first, before the first the last
  // (false: nothing changed — motion/wheel.ts then keeps the gesture)
  function go(step: 1 | -1) {
    return show((at + step + highlights.length) % highlights.length);
  }
  function show(next: number) {
    if (phase !== 'done' || swapping || highlights.length < 2 || next === at) return false;
    if (innerWidth < 768) return false; // mobile shows them all, one after another: no steps
    swapping = true;
    hidden = true;
    if (rooms[next]?.away) away = true; // (fades out with the highlight it replaces)
    const out = time('--fade-out-time');
    after(out, () => {
      at = next;
      hidden = false;
      away = !!rooms[next]?.away; // (comes back with the new one)
    });
    after(out + time('--fade-time'), () => (swapping = false));
    return true;
  }

  // One scroll gesture = one step (motion/wheel.ts)
  const stepper = steps(go);
  const onwheel = stepper.wheel;
  // Not while typing (the search field), nor with a modifier (Alt+← is
  // the browser's back)
  function onkeydown(e: KeyboardEvent) {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if ((e.target as Element).closest?.('input, textarea, [contenteditable]')) return;
    if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) go(1);
    if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) go(-1);
  }
  let touchY = 0;
  const ontouchstart = (e: TouchEvent) => (touchY = e.touches[0].clientY);
  function ontouchend(e: TouchEvent) {
    const moved = touchY - e.changedTouches[0].clientY;
    if (Math.abs(moved) > STEP) go(moved > 0 ? 1 : -1);
  }
  onDestroy(stepper.stop);

  // The time stands still while the highlight is pointed at (a mouse) or
  // holds the keyboard (not after a click: only where the focus shows)
  let pointed = $state(false);
  let focused = $state(false);
  const onpointerenter = (e: PointerEvent) => e.pointerType === 'mouse' && (pointed = true);
  const onpointerleave = () => (pointed = false);
  const onfocusin = (e: FocusEvent) => (focused = (e.target as Element).matches(':focus-visible'));
  const onfocusout = () => (focused = false);

  const playing = $derived(phase === 'words' || phase === 'rising');
  const below = $derived(phase === 'waiting' || phase === 'words'); // before the rise

  // ---------- Room (see ROOM above) ----------
  type Room = {limit?: number; away?: boolean}; // the text's height (px), cut · the statement gives way
  let rooms = $state<Room[]>([]); // one per highlight; none on mobile
  let away = $state(false); // the statement has given way
  let highlight: HTMLElement;
  let text: HTMLElement;
  const copies: HTMLElement[] = []; // each highlight's whole text, unseen
  const room = $derived(rooms[at] ?? {});

  function measure() {
    if (left) return;
    if (innerWidth < 768) {
      rooms = [];
      away = false;
      return;
    }
    const u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 8;
    const top = column.parentElement!; // the statement's panel
    const bottom = highlight.parentElement!; // the highlight's panel
    // where the statement starts, where the highlight ends (the panels: they
    // don't move up or down, the intro moves what is inside them)
    const start = top.getBoundingClientRect().top + parseFloat(getComputedStyle(top).paddingTop);
    const end = bottom.getBoundingClientRect().bottom - parseFloat(getComputedStyle(bottom).paddingBottom);
    const line = parseFloat(getComputedStyle(text).lineHeight);
    const labels = highlight.offsetHeight - text.offsetHeight; // the labels and the gap under them
    const under = end - (start + statement.offsetHeight + 5 * u) - labels; // the room under the statement
    const all = end - start - labels; // the whole band
    const fits = (height: number, space: number) => height <= space + 1;
    rooms = copies.map((copy): Room => {
      const height = copy.offsetHeight;
      if (fits(height, under)) return {};
      const lines = Math.floor(under / line);
      if (lines >= 2) return {limit: lines * line};
      return fits(height, all) ? {away: true} : {away: true, limit: Math.max(1, Math.floor(all / line)) * line};
    });
    if (!swapping) away = !!rooms[at]?.away;
  }

  $effect(() => {
    let ready = false;
    document.fonts.ready.then(() => {
      ready = true;
      measure();
    });
    const observer = new ResizeObserver(() => ready && measure());
    for (const node of [column.parentElement!, highlight.parentElement!, statement, copies[0]?.parentElement])
      if (node) observer.observe(node);
    return () => observer.disconnect();
  });
</script>

<svelte:window {onwheel} {onkeydown} {ontouchstart} {ontouchend} />

<!-- A highlight's line of labels: plain, a link (with ↗ to another
     site), or in italics -->
{#snippet labels(tags: Tag[])}
  <p class="label tags">
    {#each tags as tag (tag.text)}
      {#if tag.href}
        <span class="hover stretched" class:link={tag.external} class:label-pill={tag.pill}><a href={tag.href} {...opens(tag.href)}>{tag.text}</a></span>
      {:else if tag.em}
        <span><em>{tag.text}</em></span>
      {:else}
        <span>{tag.text}</span>
      {/if}
    {/each}
  </p>
{/snippet}

<svelte:head>
  <!-- Without JavaScript there is no intro: show everything -->
  <noscript>
    <style>
      .column,
      .highlights,
      .highlight,
      .image {
        opacity: 1 !important;
      }
    </style>
  </noscript>
</svelte:head>

<Film videos={highlights.map((h) => h.video)} {at} shown={imageShown && !hidden} now={swapping} bind:on={filmed} />

<Panel area="right" cols={COVER_COLUMNS} class="on-ground">
  <a
    href={highlights[at].href}
    aria-label={highlights[at].name}
    class="image cover fade"
    class:own={!!highlights[at].image}
    style:--ratio={highlights[at].image?.ratio}
    class:now={swapping}
    class:is-hidden={!imageShown || hidden || filmed}
    inert={filmed}
    {onpointerenter}
    {onpointerleave}
    {onfocusin}
    {onfocusout}
    use:word={'Read'}
    out:leave|global
  >
    <!-- (a new Picture for each highlight: it fades in once its own file has arrived) -->
    {#key at}<Picture image={highlights[at].image?.image} sizes={SIZES} eager />{/key}
  </a>
</Panel>

<PointerWord />

{#if highlights.length > 1}
  <Dots
    count={highlights.length}
    {at}
    running={phase === 'done' && !still()}
    paused={pointed || focused}
    hidden={!imageShown}
    onpick={show}
    onend={() => go(1)}
  />
{/if}

<Panel area="band" inset class="on-band from-bottom">
  <!-- (pointing at it, or the keyboard in it, only holds the time: not an interaction) -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    bind:this={highlight}
    {onpointerenter}
    {onpointerleave}
    {onfocusin}
    {onfocusout}
    class="highlight labelled"
    class:fade={phase === 'done'}
    class:now={swapping}
    class:is-hidden={hidden}
    class:is-below={below}
    class:is-rising={phase === 'rising'}
    style:transform={below ? `translateY(${drop}px)` : undefined}
    out:leave|global
  >
    {@render labels(highlights[at].tags)}
    <p
      bind:this={text}
      class="display"
      class:cut={!!room.limit}
      style:max-height={room.limit ? `${room.limit}px` : undefined}
    >
      <Inlines parts={highlights[at].text} />
    </p>
    <!-- Every highlight's whole text, unseen: its height (ROOM) -->
    <div class="measure" aria-hidden="true" inert>
      {#each highlights as each, n}
        <p bind:this={copies[n]} class="display"><Inlines parts={each.text} /></p>
      {/each}
    </div>
  </div>
</Panel>

<!-- The column: on desktop it holds the statement only; on mobile also all
     the highlights, and it scrolls. The intro moves the whole column -->
<Panel area="band" inset class="on-band from-top">
  <div
    bind:this={column}
    class="column"
    class:fade={phase === 'done'}
    class:is-waiting={phase === 'waiting'}
    class:is-rising={phase === 'rising'}
    class:is-hidden={(phase === 'rising' || phase === 'done') && away}
    class:now={swapping}
    style:transform={below ? `translateY(${drop}px)` : undefined}
    out:leave|global
  >
    <p bind:this={statement} class="display">
      {#if playing}
        {#each words as word, n}
          <span class="word" style="--n: {n}; --wait: {wait}ms"><Acronyms text={word} /></span>{' '}
        {/each}
      {:else}<Acronyms text={home.statement} />{/if}
    </p>

    <!-- Mobile only -->
    <div class="highlights" class:is-below={below}>
      {#each highlights as highlight}
        <section class="labelled">
          <a
            href={highlight.href}
            aria-label={highlight.name}
            class="image cover"
            class:own={!!highlight.image}
            style:--ratio={highlight.image?.ratio}><Picture image={highlight.image?.image} sizes={SIZES} /></a
          >
          {@render labels(highlight.tags)}
          <p class="display"><Inlines parts={highlight.text} /></p>
        </section>
      {/each}
    </div>
  </div>
</Panel>

<style>
  .column {
    width: 100%;
  }
  .highlights {
    display: none; /* desktop shows one highlight at a time, at the bottom of the band */
  }
  /* The image, a link: a touch of ink under the pointer (as an image on
     an issue's page) */
  a.image {
    display: block;
    position: relative; /* holds its picture */
    background: color-mix(in srgb, var(--ink) calc(var(--lit) * var(--lit-tint)), var(--band));
  }
  /* An image with its file: its own format (--ratio, width / height), as
     large as fits in the cover's box, in the middle of it */
  a.image.own {
    aspect-ratio: var(--ratio);
    width: calc(min(1, var(--ratio) / (var(--cover-ratio))) * 100%);
    margin-inline: auto;
  }
  /* Right of the band: the cover's box is --cover-width (smaller in short
     windows), in the middle of its place */
  :global(.on-ground) > a.image {
    width: var(--cover-width);
    margin-inline: auto;
  }
  :global(.on-ground) > a.image.own {
    width: calc(min(1, var(--ratio) / (var(--cover-ratio))) * var(--cover-width));
  }
  @media (hover: hover) {
    a.image:hover {
      --lit: 1;
    }
  }
  /* ROOM: a text cut to the room left — at a whole line, fading out over
     its last 4 units (as the band's content where it is cut) */
  .highlight {
    position: relative; /* holds the unseen copies */
  }
  .highlight .cut {
    overflow: hidden;
    mask-image: linear-gradient(to bottom, #000 calc(100% - 4 * var(--u)), transparent);
  }
  .measure {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 0;
    overflow: hidden;
    visibility: hidden;
  }

  /* The label and Buy: apart as the items of the menu (as on an issue's page) */
  .tags {
    display: flex;
    gap: calc(4 * var(--u));
  }

  /* Intro */
  .column.is-waiting {
    opacity: 0;
  }
  .highlight.is-below,
  .highlights.is-below {
    opacity: 0;
    pointer-events: none;
  }
  .column.is-rising,
  .highlight.is-rising {
    transition:
      transform var(--rise),
      opacity var(--rise);
  }
  .highlights {
    transition: opacity var(--rise);
  }
  /* ROOM: where the first highlight needs the statement to give way, it
     fades out as the rise begins, before the highlight is seen */
  .column.is-rising.is-hidden {
    opacity: 0;
    transition:
      transform var(--rise),
      opacity var(--fade-out-time) ease 0s;
  }
  .word {
    animation: word-in var(--word-time) ease-in-out both;
    animation-delay: calc(var(--wait) + var(--n) * var(--word-step));
  }
  @keyframes word-in {
    from {
      opacity: 0;
    }
  }


  /* Mobile: everything in the one scrolling column */
  @media (max-width: 767px) {
    :global(.on-ground) > .image,
    .highlight {
      display: none;
    }
    .column {
      display: grid;
      gap: calc(8 * var(--u));
    }
    .highlights {
      display: grid;
      gap: calc(8 * var(--u));
    }
    /* each highlight's image above its label and text (one narrower
       than the column starts at its left, with the text) */
    section .image {
      margin-bottom: var(--u);
    }
    section a.image.own {
      margin-inline: 0;
    }
  }
</style>
