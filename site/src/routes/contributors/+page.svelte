<!--
  Contributors: everyone who has contributed to an issue, with the
  issue(s) they appear in — published issues only: a forthcoming issue's
  contributors are not here until it is out, and it is not among the
  issues of someone also in an earlier one (Marco, 24 Nov).
  The band for this URL is set in #lib/grid/layouts.ts.

  A table on the band under the menu: names from column 3, issues from
  column 11 (10 until 15 Nov). Rows are quiet and turn to full
  ink under the pointer; the whole row is a link — for now to the
  contributor's article (their first contribution), until the
  contributor's own page exists.

  From Narrow up (Marco, 15 Nov):
  - the two column titles are words that sort the list: Name (by
    surname, the default) or Issue (newest issue first, by surname
    within it). The order on view is lit, as a menu item. The change:
    the rows fade out, the list is sorted, they cascade in again.
  Phone: as before — the issues always shown, the titles plain words,
  in alphabetical order.

  BEHIND THE LIST (Marco, 8 Dec): while the pointer is on a name (or the
  keyboard on its row), a scan of a spread of that person's piece covers
  the whole screen, under the band (#lib/image/Backdrop.svelte: how it
  changes from one name to the next and how the scans are loaded). It
  stays while the pointer crosses the space between two names, and goes
  when it leaves the list. A name without a spread: none.
  Which spread: one of the piece's, chosen at random each time the page
  opens (for variety) — the people of one piece each a different one, as
  far as it has enough; the same for a name all through the visit.
-->
<script lang="ts">
  import Panel from '#lib/grid/Panel.svelte';
  import {leave} from '#lib/motion/leave.ts';
  import {time} from '#lib/motion/time.ts';
  import {still} from '#lib/motion/still.ts';
  import {onMount, untrack} from 'svelte';
  import {issueNumber} from '#lib/data/format.ts';
  import Backdrop from '#lib/image/Backdrop.svelte';
  import type {Spread} from '#lib/data/fixtures.ts';

  // (the people of the published issues, each with where their name leads: +page.server.ts)
  let {data} = $props();
  const people = untrack(() => data.people);

  type Order = 'name' | 'issue';
  const byName = (a: (typeof people)[number], b: (typeof people)[number]) =>
    a.sortName.localeCompare(b.sortName, 'en');
  const sorts: Record<Order, typeof people> = {
    name: people.toSorted(byName),
    issue: people.toSorted((a, b) => Math.max(...b.issues) - Math.max(...a.issues) || byName(a, b))
  };

  // Each name's spread, chosen when the page opens (a piece's people from
  // one random place in its list on, one after the other)
  let chosen = $state.raw<Record<string, Spread>>({});
  onMount(() => {
    const start = new Map<string, number>();
    const pick: Record<string, Spread> = {};
    for (const p of people) {
      const n = p.spreads.length;
      if (!n) continue;
      if (!start.has(p.href)) start.set(p.href, Math.floor(Math.random() * n));
      pick[p.slug] = p.spreads[(start.get(p.href)! + p.place) % n];
    }
    chosen = pick;
  });
  // The spreads to show, in the list's order (the order they are loaded in)
  const spreads = $derived(sorts.name.flatMap((p) => (chosen[p.slug] ? [chosen[p.slug]] : [])));
  let pointed = $state<string>(); // the person whose name is pointed at (or whose row has the keyboard)
  const spread = $derived(pointed ? chosen[pointed] : undefined);

  let order = $state<Order>('name'); // asked for
  let shown = $state<Order>('name'); // on view
  let hidden = $state(false); // the rows fading out before the new order
  let sorted = $state(false); // sorted at least once: the rows come back without waiting for the band
  let swap: ReturnType<typeof setTimeout>;
  function sort(to: Order) {
    if (to === order) return;
    order = to;
    clearTimeout(swap);
    hidden = true;
    swap = setTimeout(
      () => {
        shown = order;
        sorted = true;
        hidden = false;
      },
      still() ? 0 : time('--fade-out-time')
    );
  }
</script>

<Backdrop images={spreads} shown={spread} />

<Panel area="band" inset class="on-band from-top">
  <div class="table" class:sorted>
    <p class="row head fade" out:leave|global>
      <span class="hover" class:active={order === 'name'}>
        <button type="button" onclick={() => sort('name')}>Name</button>
      </span>
      <span class="hover" class:active={order === 'issue'}>
        <button type="button" onclick={() => sort('issue')}>Issue</button>
      </span>
    </p>
    <ul
      onpointerleave={() => (pointed = undefined)}
      onfocusout={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) pointed = undefined;
      }}
    >
      {#each sorts[shown] as person, i (person.slug)}
        <li
          class="row hover fade"
          class:is-hidden={hidden}
          style:--i={i}
          out:leave|global
          onpointerenter={() => (pointed = person.slug)}
          onfocusin={(e) => {
            if ((e.target as Element).matches(':focus-visible')) pointed = person.slug;
          }}
        >
          <a href={person.href}>{person.name}</a>
          <span class="issues">{person.issues.map(issueNumber).join(', ')}</span>
        </li>
      {/each}
    </ul>
  </div>
</Panel>

<style>
  /* Names from column 3 (the band's inner edge), issues from column 11 */
  .table {
    --columns: calc(8 * var(--col)) auto;
  }
  .head .hover {
    justify-self: start;
  }
  .head button {
    cursor: pointer;
  }
  /* Sorted again: the rows cascade in at once (nothing moves) */
  .sorted .row.fade:not(.is-hidden) {
    transition:
      opacity var(--fade-time) ease calc(var(--i, 0) * var(--cascade-step)),
      --lit var(--hover);
  }
  /* Mobile: names on the left, issues against the right edge; the
     titles are plain words (no sorting, nothing lit) */
  @media (max-width: 767px) {
    .table {
      --columns: 1fr auto;
    }
    .head button {
      pointer-events: none;
    }
    .head .hover.active {
      --lit: 0;
    }
  }
</style>
