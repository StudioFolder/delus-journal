<!--
  Issues: all the issues, newest first, in three columns — title, issue
  number, date. The band for this URL is set in #lib/grid/layouts.ts.

  - A table on the band under the menu: titles from column 3, numbers
    from column 8, dates from column 10. Rows are quiet and turn to full
    ink under the pointer; the whole row is the link to the issue's page.
  - The covers sit on the background, side by side in one row, one
    column apart, in the same order as the list. The cover on view is in
    the middle of the space to the right of the band; the others wait to
    its left and right (partly under the band, partly off the screen).

  - The abstract of the issue on view sits at the bottom of the band,
    above the footer, as the highlight does on the home page: the issue
    number in small capitals, then the text.

  ROOM (20 Dec, Marco) — the list at the top of the band, the abstract at
  its bottom: where the window is too short (or too narrow: more lines)
  for both, they would overlap. So, on desktop, as on the home page:
    1. the abstract's text takes only the room left under the list, with
       5 units of air between them: cut at a whole line, fading out over
       its last 4 units; the rest is reached by scrolling it, and the fade
       goes once nothing more is below (as the band's content);
    2. where fewer than 2 lines would be left, the abstract fades out
       (the list never gives way: it is how one moves between issues).
  Where everything fits, nothing of this applies: the page is as before.
  Every abstract is measured in an unseen copy, so the room is known
  before it is shown.

  TO AN ISSUE — clicking a row opens the issue: the list and the other
  covers fade out, the abstract rises to the top of the band and the
  cover stays in place (motion/carry.ts); the issue's page does the rest.

  CAROUSEL — pointing at a row of the list, or at a cover, slides the row
  of covers sideways until that issue's cover is in place, and the
  abstract fades out and in to that issue's. It stays there until
  another one is pointed at. The row of the issue on view is in full ink.
  The left and right arrow keys move it one issue on or back (desktop;
  not past the first or the last; Marco, 29 Nov).
  A cover is a link to its issue, as its row (the row is the keyboard's
  way there: the cover is left out of the tab order); over it the pointer
  is the word Read (use:word, #lib/pointer) — in the grid too.

  GRID — a button on the footer's line, at the left of the space right
  of the band (ViewSwitch, the mirror of the tone switch), turns the carousel into a
  grid of all the covers, and back: two per row, rows half the screen
  high, a cover in the middle of each cell — its top at the height of
  the band's content, its bottom where the abstract ends. Only the
  dividers are drawn: one vertical line in the middle, one horizontal
  line between rows. More rows than the screen holds scroll edge to
  edge. Pointing at a cover in the grid works as in the carousel. The
  button shows the view it leads to; the two views fade from one to the
  other. In the grid the covers don't travel to the issue's page (their
  size differs): the issue's cover fades in.

  DATES — a date that doesn't fit its column on one line drops its season
  and shows only the year (Narrow screens; Marco, 20 Dec).

  MOBILE — the covers come after the list, in a row that is swiped
  sideways. No grid.
-->
<script lang="ts">
  import Panel from '#lib/grid/Panel.svelte';
  import ViewSwitch from '#lib/grid/ViewSwitch.svelte';
  import {COVER_COLUMNS} from '#lib/grid/layouts.ts';
  import {leave} from '#lib/motion/leave.ts';
  import {carry} from '#lib/motion/carry.ts';
  import {time} from '#lib/motion/time.ts';
  import Inlines from '#lib/article/Inlines.svelte';
  import {onDestroy, untrack} from 'svelte';
  import {issueLabel, issueNumber} from '#lib/data/format.ts';
  import {opens} from '#lib/type/links.ts';
  import Picture from '#lib/image/Picture.svelte';
  import PointerWord from '#lib/pointer/PointerWord.svelte';
  import {word} from '#lib/pointer/word.svelte.ts';

  // (the issues, newest first: the page's load, +page.server.ts)
  let {data} = $props();
  const newestFirst = untrack(() => data.issues);

  // How wide a cover is on the screen (Picture: which file to ask for):
  // 13 columns of 36 in the row; in the grid, at most half the space
  // right of the band; on mobile 80% of the screen
  const SIZES = {row: '(max-width: 767px) 80vw, 36vw', grid: '30vw'};

  let at = $state(0); // the issue on view

  // Mobile: the cover on view in the swiped row (the one at its start)
  // is the issue on view, so its row in the list is lit, as on desktop
  function onswipe(event: Event) {
    const row = event.currentTarget as HTMLElement;
    const cover = row.firstElementChild as HTMLElement;
    const step = cover.offsetWidth + parseFloat(getComputedStyle(row).columnGap);
    at = Math.min(newestFirst.length - 1, Math.round(row.scrollLeft / step));
  }

  // The abstract follows a moment later: it fades out, changes, fades in
  let shown = $state(0); // the issue whose abstract is written
  const buy = $derived(newestFirst[shown].publication.buyUrl); // its Hatje Cantz link, if any
  let hidden = $state(false);
  let moved = $state(false); // true once the carousel has been used
  $effect(() => {
    const target = at;
    if (target === shown) return void (hidden = false);
    moved = true;
    hidden = true;
    const timer = setTimeout(() => {
      shown = target;
      hidden = false;
    }, time('--fade-out-time'));
    return () => clearTimeout(timer);
  });

  // The arrow keys, in the carousel on desktop: one issue on or back. Not
  // while typing (the search field), nor with a modifier (Alt+← is the
  // browser's back)
  function onkeydown(e: KeyboardEvent) {
    if (grid || innerWidth < 768 || e.altKey || e.metaKey || e.ctrlKey) return;
    if ((e.target as Element).closest?.('input, textarea, [contenteditable]')) return;
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    at = Math.max(0, Math.min(newestFirst.length - 1, at + step));
  }

  // Carousel or grid
  let grid = $state(false);
  let switched = $state(false); // true once the view has been changed
  // Full rows: the empty cells still carry the dividers
  const cells = Math.ceil(newestFirst.length / 2) * 2;

  // "Autumn 2024": its season and its year (DATES)
  const dates = newestFirst.map(({date}) => {
    const cut = date.lastIndexOf(' ');
    return cut < 0 ? {season: '', year: date} : {season: date.slice(0, cut), year: date.slice(cut + 1)};
  });

  // ---------- Room (see ROOM above; as the home page's) ----------
  type Room = {limit?: number; away?: boolean}; // the text's height (px), cut · the abstract gives way
  let rooms = $state<Room[]>([]); // one per issue; none on mobile
  const room = $derived(rooms[shown] ?? {});
  let list: HTMLElement;
  let abstract: HTMLElement;
  let text: HTMLElement;
  const copies: HTMLElement[] = []; // each abstract, unseen
  let left = false;
  onDestroy(() => (left = true));

  function measure() {
    if (left) return;
    if (innerWidth < 768) return void (rooms = []);
    const u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 8;
    const top = list.parentElement!; // the list's panel
    const bottom = abstract.parentElement!; // the abstract's panel
    // where the list starts, where the abstract ends
    const start = top.getBoundingClientRect().top + parseFloat(getComputedStyle(top).paddingTop);
    const end = bottom.getBoundingClientRect().bottom - parseFloat(getComputedStyle(bottom).paddingBottom);
    const line = parseFloat(getComputedStyle(text).lineHeight);
    const labels = abstract.offsetHeight - text.offsetHeight; // the labels and the gap under them
    const under = end - (start + list.offsetHeight + 5 * u) - labels; // the room under the list
    const lines = Math.floor(under / line);
    rooms = copies.map((copy): Room =>
      copy.offsetHeight <= under + 1 ? {} : lines >= 2 ? {limit: lines * line} : {away: true}
    );
  }

  // A cut text scrolls; it fades out at its end only while more of it is
  // below (as the band's content: THE BAND'S FADE in the root layout)
  let more = $state(false);
  function onscroll() {
    const u = parseFloat(getComputedStyle(text).getPropertyValue('--u')) || 8;
    more = text.scrollHeight - text.clientHeight - text.scrollTop > u;
  }
  // each abstract starts from its top
  $effect(() => {
    void [shown, room.limit];
    text.scrollTop = 0;
    onscroll();
  });

  $effect(() => {
    let ready = false;
    document.fonts.ready.then(() => {
      ready = true;
      measure();
    });
    const observer = new ResizeObserver(() => ready && measure());
    for (const node of [list.parentElement!, abstract.parentElement!, list, copies[0]?.parentElement])
      if (node) observer.observe(node);
    return () => observer.disconnect();
  });
</script>

<svelte:window {onkeydown} />
<PointerWord />

<Panel area="right" cols={COVER_COLUMNS} class="on-ground">
  <div
    class="covers fade"
    class:is-hidden={grid}
    class:next={switched}
    style:--at={at}
    out:leave|global
  >
    {#each newestFirst as issue, i (issue.slug)}
      <a
        class="cover"
        href="/issues/{issue.slug}/"
        aria-label="Cover of {issue.title}"
        tabindex="-1"
        use:word={grid ? '' : 'Read'}
        onpointerenter={() => (at = i)}
        use:carry={grid ? `hidden-cover:${issue.slug}` : `cover:${issue.slug}`}
      ><Picture image={issue.cover} sizes={SIZES.row} /></a>
    {/each}
  </div>
</Panel>

<!-- (the grid's panel lies over the carousel: while the grid is hidden it
     lets the pointer through, to the covers under it) -->
<Panel area="rest" class="on-ground from-top{grid ? '' : ' pass-through'}">
  <div class="grid fade next" class:is-hidden={!grid} out:leave|global>
    {#each {length: cells}, i}
      {@const issue = newestFirst[i]}
      <div class="cell">
        {#if issue}
          <a
            class="cover"
            href="/issues/{issue.slug}/"
            aria-label="Cover of {issue.title}"
            tabindex="-1"
            use:word={grid ? 'Read' : ''}
            onpointerenter={() => (at = i)}
          ><Picture image={issue.cover} sizes={SIZES.grid} /></a>
        {/if}
      </div>
    {/each}
  </div>
</Panel>

<ViewSwitch bind:grid onswitch={() => (switched = true)} />

<Panel area="band" inset class="on-band from-bottom">
  <!-- (given way: it doesn't travel to the issue's page — the issue's
       abstract fades in there) -->
  <div
    bind:this={abstract}
    class="abstract labelled fade"
    class:now={moved}
    class:is-hidden={hidden || room.away}
    inert={room.away}
    use:carry={room.away ? '' : `abstract:${newestFirst[shown].slug}`}
    out:leave|global
  >
    <!-- Its number, then Buy ↗ or forthcoming, as on the home page -->
    <p class="label tags">
      <span>{issueLabel(newestFirst[shown].number)}</span>
      {#if buy}
        <span class="hover link stretched label-pill"><a href={buy} {...opens(buy)}>Buy</a></span>
      {:else if newestFirst[shown].publication.forthcoming}
        <span><em>forthcoming</em></span>
      {/if}
    </p>
    <p
      bind:this={text}
      class="display"
      class:cut={!!room.limit}
      class:more
      style:max-height={room.limit ? `${room.limit}px` : undefined}
      {onscroll}
    >
      <Inlines parts={newestFirst[shown].abstract} />
    </p>
    <!-- Every abstract, unseen: its height (ROOM) -->
    <div class="measure" aria-hidden="true" inert>
      {#each newestFirst as issue, n (issue.slug)}
        <p bind:this={copies[n]} class="display"><Inlines parts={issue.abstract} /></p>
      {/each}
    </div>
  </div>
</Panel>

<Panel area="band" inset class="on-band from-top edge-to-edge">
  <div class="table" bind:this={list}>
    <p class="row head fade" out:leave|global>
      <span>Title</span><span>Issue</span><span>Date</span>
    </p>
    <ul>
      {#each newestFirst as issue, i (issue.slug)}
        <li
          class="row hover fade"
          class:active={i === at}
          style:--i={i}
          onpointerenter={() => (at = i)}
          onfocusin={() => (at = i)}
          out:leave|global
        >
          <a href="/issues/{issue.slug}/">{issue.title}</a>
          <span>{issueNumber(issue.number)}</span>
          <!-- a forthcoming issue: the word in italics instead of its date -->
          {#if issue.publication.forthcoming}
            <span><em>forthcoming</em></span>
          {:else}
            <span class="date">
              {#if dates[i].season}<span>{dates[i].season}&nbsp;</span>{/if}<span class="year">{dates[i].year}</span>
            </span>
          {/if}
        </li>
      {/each}
    </ul>

    <!-- Mobile only -->
    <div class="covers-mobile fade" onscroll={onswipe} out:leave|global>
      {#each newestFirst as issue (issue.slug)}
        <a
          class="cover"
          href="/issues/{issue.slug}/"
          aria-label="{issueLabel(issue.number)}, {issue.title}"
        ><Picture image={issue.cover} sizes={SIZES.row} /></a>
      {/each}
    </div>
  </div>
</Panel>

<style>
  /* The number and Buy: apart as the items of the menu */
  .tags {
    display: flex;
    gap: calc(4 * var(--u));
  }
  /* Titles from column 3 (the band's inner edge), numbers from column 8,
     dates from column 10 */
  .table {
    --columns: calc(5 * var(--col)) calc(2 * var(--col)) auto;
  }

  /* ROOM: a text cut to the room left — at a whole line, fading out over
     its last 4 units (as the home page's) while more of it is below; it
     scrolls, without a visible scrollbar */
  .abstract {
    position: relative; /* holds the unseen copies */
  }
  .abstract .cut {
    overflow-y: auto;
    scrollbar-width: none;
    overscroll-behavior: contain;
  }
  .abstract .cut.more {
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

  /* DATES: one line. The year comes first in it (row-reverse, the year's
     order), the season before it where both fit; where they don't, the
     season wraps to a second line, which is cut: only the year shows */
  .date {
    display: flex;
    flex-flow: row-reverse wrap;
    justify-content: flex-end;
    height: 1lh;
    overflow: hidden;
  }
  .date .year {
    order: -1;
  }

  /* The row of covers: each as wide as the cover's box (--cover-width:
     smaller in short windows), one column apart, the first in the middle
     of the place; the whole row slides by whole steps */
  .covers {
    width: 100%;
    display: flex;
    gap: var(--col);
    padding-left: calc((100% - var(--cover-width)) / 2);
    transform: translateX(calc(var(--at) * (var(--cover-width) + var(--col)) * -1));
  }
  .covers.fade {
    transition:
      transform var(--move),
      opacity var(--fade-time) ease var(--move-time);
  }
  .covers .cover {
    flex: none;
    width: var(--cover-width);
  }
  a.cover {
    display: block;
  }
  :global(.panel.pass-through) {
    pointer-events: none;
  }
  /* Switching views nothing moves: the carousel fades out at once and
     comes back once the grid has gone */
  .covers.fade.next {
    transition:
      transform var(--move),
      opacity var(--fade-time) ease var(--fade-out-time);
  }
  .covers.fade.is-hidden {
    transition:
      transform var(--move),
      opacity var(--fade-out-time) ease 0s;
  }

  /* The grid: two cells per row, each row half the screen high. The
     dividers are the cells' borders: a line right of every left-hand
     cell, a line above every cell after the first row */
  .grid {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-auto-rows: 50vh;
  }
  .cell {
    container-type: size;
    display: grid;
    place-items: center;
    padding-block: calc(12 * var(--u)); /* as from-top / from-bottom content */
  }
  .cell:nth-child(odd) {
    border-right: 1px solid var(--band);
  }
  .cell:nth-child(n + 3) {
    border-top: 1px solid var(--band);
  }
  /* The cover fills the cell's height, unless the cell is too narrow:
     then it keeps one column clear on each side */
  .cell .cover {
    width: min(100cqh * (var(--cover-ratio)), 100cqw - 2 * var(--col));
  }

  .covers-mobile {
    display: none;
  }

  /* Mobile: titles on the left, then number and date in fixed widths;
     the covers below, swiped sideways, the row running to the screen's
     edges (full bleed): the panel takes the whole width and the list
     keeps --pad at its sides; the row reaches over that --pad, and at
     rest (and wherever it snaps) a cover starts where the list does */
  @media (max-width: 767px) {
    :global(.stage .on-band.from-top.edge-to-edge) {
      left: 0;
      right: 0;
    }
    /* (the issue's column 2 units wider, so it starts further left: its
       head no longer runs into Date's — Marco, 10 Dec) */
    .table {
      --columns: 1fr calc(7 * var(--u)) calc(13 * var(--u));
      padding-inline: var(--pad);
    }
    .covers,
    .abstract,
    .grid {
      display: none; /* the abstracts are not on mobile yet; no grid */
    }
    /* The covers a little larger and further apart (Marco, 10 Dec): 85%
       of the column, 3 units between them (the page's margin, --pad) */
    .covers-mobile {
      display: flex;
      gap: calc(3 * var(--u));
      margin-top: calc(5 * var(--u));
      margin-inline: calc(-1 * var(--pad));
      padding-inline: var(--pad);
      scroll-padding-inline: var(--pad);
      padding-bottom: calc(3 * var(--u));
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
    }
    .covers-mobile .cover {
      flex: none;
      width: 85%;
      scroll-snap-align: start;
    }
  }
</style>
