<!--
  The stage: background, the band (menu + footer), and the grid overlay.
  This layout never re-renders between pages; only what changes animates.

  The stage carries the tone (dark or light), chosen with the dot at the
  bottom right; the colours travel from one tone to the other
  (see TONES in styles.css).

  Desktop: the band is a vertical strip placed on the 36-column grid.
  Mobile (under 768px): the band becomes a header across the top; the
  menu button on its right (two lines, turning into a cross) opens the
  menu: the menu lies under the page, on the band's colour, and the page
  (a layer with its own background) slides down to half the screen to
  show it — further where the menu needs more room (a short screen:
  --menu-end); the menu, then the tagline and the tone dot at its
  bottom, cascade in. Only the page moves, as one piece (a transform).
  Where the page scrolls the window (FLOW, in the styles) it stays
  meanwhile where it was scrolled to.

  Support (Marco, 7 Dec): from Narrow up a word at the top right of the
  screen, on the menu's line, on every page but Support's own (SUPPORT,
  below); on Phone a word of the menu, as the others.
-->
<script lang="ts">
  import '#lib/styles.css';
  import {page} from '$app/state';
  import {afterNavigate, goto, onNavigate} from '$app/navigation';
  import {onMount} from 'svelte';
  import Panel from '#lib/grid/Panel.svelte';
  import GridOverlay from '#lib/grid/GridOverlay.svelte';
  import {current} from '#lib/grid/layout.svelte.ts';
  import {isSmall, backFor, layoutFor} from '#lib/grid/layouts.ts';
  import {tone, contrast} from '#lib/tone/tone.svelte.ts';
  import ToneDot from '#lib/tone/ToneDot.svelte';
  import ContrastDot from '#lib/tone/ContrastDot.svelte';
  import {snapshot} from '#lib/motion/carry.ts';
  import {leave} from '#lib/motion/leave.ts';
  import {hold} from '#lib/motion/hold.ts';
  import {time} from '#lib/motion/time.ts';
  import {ready} from '#lib/search/keyboard.ts';
  import * as wireframe from '#lib/image/wireframe.svelte.ts';
  import {side, watch} from '#lib/pointer/side.svelte.ts';
  import {ld, pageTitle, sections, unlisted, type Head} from '#lib/head/head.ts';
  import {issueLabel} from '#lib/data/format.ts';

  // (`data.site`: the few things every page needs from the contents — +layout.ts)
  let {data, children} = $props();
  const site = $derived(data.site);
  const legal = $derived(data.site.legal);

  // The page's head (#lib/head/head.ts): its title and description — its
  // own (from its `load`), its section's, or the site's — and the same
  // for a link shared (og:…). An address that doesn't exist says so.
  const head = $derived({
    title: pageTitle(
      page.error
        ? page.status === 404
          ? 'Page not found'
          : 'Error'
        : (page.data.title ?? sections[page.route.id ?? '']),
      site.tagline
    ),
    description: (!page.error && page.data.description) || site.description,
    url: `${site.url}${page.url.pathname}`,
    type: page.data.contribution ? 'article' : 'website',
    // Google Scholar's tags, structured data, the page's own image for a
    // link shared (#lib/head/scholarly.server.ts) — where the page has them
    more: (page.error ? {} : (page.data.head ?? {})) as Head,
    // (a page search engines are asked to leave out: head.ts)
    unlisted: unlisted.has(page.route.id ?? '')
  });

  // The menu. Home has no item: "DELUS" in the footer leads there.
  // Search is drawn, not written, on the band (`glass`: a lens at the
  // right end of the menu's line); in the Phone menu it is a word.
  // Support is in this list on Phone only (`phone`): from Narrow up it
  // stands apart, at the top right of the screen (SUPPORT)
  const nav: {href: string; label: string; glass?: boolean; phone?: boolean}[] = [
    {href: '/about/', label: 'About'},
    {href: '/issues/', label: 'Issues'},
    {href: '/contributors/', label: 'Contributors'},
    {href: '/events/', label: 'What’s On'}, // the news and events (Marco, 5 Dec)
    {href: '/search/', label: 'Search', glass: true},
    {href: '/support/', label: 'Support', phone: true}
  ];
  const isActive = (href: string) => page.url.pathname.startsWith(href);

  // The search, open: on the band its lens turns into a cross, which
  // leads back to the page the search was opened from (`origin`; `at`:
  // its place in the browser's history) — home, when the visit began on
  // the search. Coming back to the search from one of its results, the
  // origin is still the page before the search. Not on Phone, where
  // Search is a word of the menu.
  const searching = $derived(isActive('/search/'));
  const place = () => history.state?.['sveltekit:metadata']?.historyIndex as number | undefined;
  let origin: {href: string; at?: number} | undefined;
  afterNavigate(({from, type}) => {
    if (!searching || type === 'popstate') return;
    const url = from?.url;
    const at = place();
    origin =
      url && !url.pathname.startsWith('/search/')
        ? {href: url.pathname + url.search, at: at === undefined ? at : at - 1}
        : undefined;
  });
  let wide = $state(false); // not Phone
  onMount(() => {
    const phone = matchMedia('(max-width: 767px)');
    const see = () => (wide = !phone.matches);
    see();
    phone.addEventListener('change', see);
    return () => phone.removeEventListener('change', see);
  });
  const closes = $derived(searching && wide);
  function lens(event: MouseEvent) {
    if (!closes) return ready();
    event.preventDefault();
    // The page just before in the browser's history: one step back
    // (it comes back as it was left); otherwise its address
    const at = place();
    if (origin?.at !== undefined && at === origin.at + 1) history.back();
    else goto(origin?.href ?? '/');
  }

  const band = $derived(current.layout.band);
  const bandCols = $derived(band[1] - band[0] + 1);

  // In the Small band the menu is replaced by "Back" (where it leads:
  // layouts.ts) — also while that band is opened wider (an article being
  // searched): it goes by the page's own band
  const small = $derived(isSmall(layoutFor(page.route.id)));
  const back = $derived(backFor(current.layout, page.params as Record<string, string>));

  // Under an issue (an article, the editors' note) "Back" reads as the
  // issue it leads to ("Issue 01"), and as "Back" only while the pointer
  // is over the band. Elsewhere (a contributor's page) always "Back".
  const issue = $derived(
    page.route.id?.startsWith('/issues/[slug]/')
      ? site.issues.find((x) => x.slug === page.params.slug)
      : undefined
  );
  const overBand = $derived(side.now === 'band'); // (#lib/pointer/side.svelte.ts)
  onMount(watch);

  // Phone: the section's name at the top of the page; Imprint and Privacy
  // too; under an issue (an article, the editors' note) the issue
  // ("Issue 01", Marco, 8 Dec) — not on other pages with "Back" (a
  // contributor's page). (On Narrow the Small band has "Back" in its
  // place: there the issue's name is not shown, .on-small)
  const section = $derived(
    small
      ? issue && issueLabel(issue.number)
      : (nav.find((item) => isActive(item.href))?.label ??
          legal.find((text) => isActive(`/${text.slug}/`))?.title)
  );
  // Phone: the name is a link to what it names (Marco, 20 Dec) — the
  // section's page; under an issue, the issue. Not on that page itself.
  // Its look doesn't change
  const sectionHref = $derived.by(() => {
    if (wide) return undefined;
    const href = small
      ? issue && back
      : (nav.find((item) => isActive(item.href))?.href ??
        legal.map((text) => `/${text.slug}/`).find(isActive));
    return href && href !== page.url.pathname ? href : undefined;
  });

  // The window carries the tone as the stage does: on a phone its colour
  // is what shows past the page's ends, and around the browser's bars
  $effect(() => {
    document.documentElement.dataset.tone = tone.current;
    if (contrast.high) document.documentElement.dataset.contrast = 'high';
    else delete document.documentElement.dataset.contrast;
  });

  // False during the very first load, when nothing moves (see FADE in styles.css)
  let live = $state(false);
  onMount(() => void (live = true));

  // Elements that travel to the next page: note where they are (motion/carry.ts)
  onNavigate(snapshot);

  // Phone: whether the page scrolls the window (FLOW, in the styles) — as
  // its URL says (layouts.ts), and for as long as a page that does is
  // still fading out
  let leaving = $state(false);
  const flows = $derived(current.layout.flows || leaving);
  onNavigate(() => {
    if (!current.layout.flows) return;
    leaving = true;
    setTimeout(() => (leaving = false), time('--fade-out-time'));
  });

  // Mobile menu. `held`: how far the window is scrolled while the page
  // is pushed down — its edge is cut that much further (0 on the pages
  // that scroll inside their panels). A finger doesn't scroll the window
  // then (the page's edge would leave the menu's); if something else
  // does (a wheel), the edge follows
  let menuOpen = $state(false);
  let held = $state(0);
  const toggle = () => {
    if (!menuOpen) held = scrollY;
    menuOpen = !menuOpen;
  };
  afterNavigate(() => {
    menuOpen = false;
    away = false;
    held = scrollY; // the new page's own place
  });
  // (W: the wireframe, when the address asked for it — #lib/image/wireframe)
  const onkeydown = (e: KeyboardEvent) => (e.key === 'Escape' ? (menuOpen = false) : wireframe.key(e));
  onMount(() => wireframe.arm(import.meta.env.DEV));

  // The footer's height: one line, but two or three on Narrow screens
  // (--foot; the band's content keeps clear of it: --foot-room)
  let footHeight = $state(0);
  // Phone: the menu's height, its items from About to Privacy (--menu:
  // how far the page must go down to show it all, --menu-end)
  let menuHeight = $state(0);
  // A menu left open closes when the screen changes kind (Phone, Narrow, wider)
  onMount(() => {
    const kinds = ['(max-width: 767px)', '(max-width: 1199px)'].map((q) => matchMedia(q));
    const close = () => (menuOpen = false);
    for (const kind of kinds) kind.addEventListener('change', close);
    return () => kinds.forEach((kind) => kind.removeEventListener('change', close));
  });
  $effect(() => {
    if (menuOpen && flows) return hold();
  });

  // Phone: the band (header) goes away while the page is scrolled down
  // and comes back as soon as it is scrolled up (or back to its top).
  // Pages scroll inside their panels, or the window itself (FLOW): scroll
  // events don't bubble, so they are caught on their way down (capture).
  // Sideways scrolling (scrollTop unchanged) and the bounce at the end
  // are ignored.
  let away = $state(false);
  const tops = new WeakMap<Element, number>();
  onMount(() => {
    const phone = matchMedia('(max-width: 767px)');
    const onscroll = (e: Event) => {
      if (!phone.matches) return;
      const el = e.target instanceof Element ? e.target : document.scrollingElement;
      if (!el) return;
      if (menuOpen && el === document.scrollingElement) held = scrollY;
      const top = el.scrollTop;
      const last = tops.get(el) ?? 0;
      tops.set(el, top);
      const end = el.scrollHeight - el.clientHeight;
      if (top <= 0) away = false;
      else if (top > last) away = true;
      else if (top < last - 2 && top < end - 2) away = false;
    };
    addEventListener('scroll', onscroll, {capture: true, passive: true});
    return () => removeEventListener('scroll', onscroll, {capture: true});
  });

  // THE BAND'S FADE (desktop; styles: "The band's content, cut above the
  // footer"): a scrolling box on the band gets `data-more` while more
  // than a unit of it is below what is shown. Measured when it scrolls,
  // when anything in the page is added or removed (a page arriving, the
  // contents ↔ colophon), when the window changes size, when the fonts
  // arrive. The same measure says when a box holds all of its content
  // (`data-fits`): it is shorter than its room — so it has its content's
  // own height — and what is outside it, at most a unit, can only be
  // what sticks out of its last line (descenders reach below their
  // line). Such a box cuts nothing (styles: "A box that holds all of its
  // content"). A box as tall as its room is left as it is, whatever is
  // outside
  $effect(() => {
    const boxes = () => document.querySelectorAll<HTMLElement>('.on-band.from-top > *');
    const measure = (box: HTMLElement) => {
      const unit = parseFloat(getComputedStyle(box).getPropertyValue('--u')) || 8;
      const outside = box.scrollHeight - box.clientHeight;
      box.toggleAttribute('data-more', outside - box.scrollTop > unit);
      const panel = box.parentElement!;
      const padding = getComputedStyle(panel);
      const room = panel.clientHeight - parseFloat(padding.paddingTop) - parseFloat(padding.paddingBottom);
      box.toggleAttribute('data-fits', room - box.offsetHeight >= 1 && outside <= unit);
    };
    let frame = 0;
    const all = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => boxes().forEach(measure));
    };
    const onscroll = (e: Event) => {
      if (e.target instanceof HTMLElement && e.target.matches('.on-band.from-top > *')) measure(e.target);
    };
    const changes = new MutationObserver(all);
    changes.observe(document.body, {childList: true, subtree: true});
    const sizes = new ResizeObserver(all);
    sizes.observe(document.documentElement);
    addEventListener('scroll', onscroll, {capture: true, passive: true});
    document.fonts?.ready.then(all);
    all();
    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
      sizes.disconnect();
      removeEventListener('scroll', onscroll, {capture: true});
    };
  });
</script>

<svelte:window {onkeydown} />

<svelte:head>
  <title>{head.title}</title>
  <meta name="description" content={head.description} />
  {#if !page.error && !head.unlisted}<link rel="canonical" href={head.url} />{/if}
  {#if head.unlisted}<meta name="robots" content="noindex" />{/if}
  <meta property="og:site_name" content="DELUS" />
  <meta property="og:title" content={head.title} />
  <meta property="og:description" content={head.description} />
  <meta property="og:url" content={head.url} />
  <meta property="og:type" content={head.type} />
  <meta property="og:image" content={head.more.image ?? `${site.url}/og-image.png`} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  {#each head.more.meta ?? [] as [name, content], i (i)}<meta {name} {content} />{/each}
  {#if head.more.data}{@html ld(head.more.data)}{/if}
</svelte:head>

<div
  class="stage"
  class:menu-open={menuOpen}
  class:band-away={away && !menuOpen}
  class:flows
  class:is-live={live}
  data-tone={tone.current}
  data-contrast={contrast.high ? 'high' : undefined}
  style:--items={nav.length + legal.length}
  style:--held="{held}px"
  style:--foot={footHeight ? `${footHeight}px` : undefined}
  style:--menu={menuHeight ? `${menuHeight}px` : undefined}
>
  <Panel area="band" inset class="band-bg">
    <!-- Phone and Narrow screens only (on Narrow, not on the Small band) -->
    <button
      class="menu-button"
      class:on-small={small}
      aria-label={menuOpen ? 'Close menu' : 'Open menu'}
      aria-expanded={menuOpen}
      onclick={toggle}
    ></button>

    <!-- The two words lie in the same place: one fades out, then the
         other fades in -->
    <a class="back fade" class:is-hidden={!small} href={back}>
      <span class="word-back" class:shown={!issue || overBand}>Back</span>
      {#if issue}<span class:shown={!overBand}>{issueLabel(issue.number)}</span>{/if}
    </a>

    <!-- Phone and Narrow: the section's name (on Phone on DELUS's line) -->
    {#key section}
      {#if section}
        <p class="section fade" class:on-small={small} style:--i={0} out:leave|global
          >{#if sectionHref}<a href={sectionHref}>{section}</a>{:else}{section}{/if}</p
        >
      {/if}
    {/key}

    <nav bind:clientHeight={menuHeight}>
      {#each nav as item, i}
        <span
          class="item hover fade"
          class:active={isActive(item.href) && !(item.glass && closes)}
          class:is-hidden={small}
          class:glass={item.glass}
          class:phone={item.phone}
          class:closes={item.glass && closes}
          style:--i={i}
        >
          <!-- (Search: the phone's keyboard is called in the tap — #lib/search/keyboard.ts;
               on the search page, off Phone, it closes the search: `lens`) -->
          {#if item.glass}
            <a href={item.href} aria-label={closes ? 'Close search' : undefined} onclick={lens}
              >{item.label}<i class="cross" aria-hidden="true"></i></a
            >
          {:else}
            <a href={item.href}>{item.label}</a>
          {/if}
        </span>
      {/each}
      <!-- Phone only: Imprint and Privacy, after a break (on desktop they
           are in the footer) -->
      {#each legal as text, j (text.slug)}
        <span
          class="item legal hover fade"
          class:active={isActive(`/${text.slug}/`)}
          class:is-hidden={small}
          style:--i={nav.length + j}
        >
          <a href="/{text.slug}/">{text.title}</a>
        </span>
      {/each}
    </nav>

    <footer class:bare={bandCols < 10} bind:clientHeight={footHeight}>
      <a href="/">DELUS</a>
      <!-- Text that doesn't fit the band fades out instead of being cut.
           The tagline and the links lie in the same place: one fades out,
           then the other fades in -->
      <span class="line fade" class:is-hidden={bandCols < 10}>
        <span class="tagline">{site.tagline}</span>
        <span class="links">
          {#each legal as text (text.slug)}
            <span class="item hover" class:active={isActive(`/${text.slug}/`)}>
              <a href="/{text.slug}/">{text.title}</a>
            </span>
          {/each}
        </span>
      </span>
    </footer>
  </Panel>

  <!-- The page: on mobile, pushed down while the menu is open; a tap on
       it closes the menu (it still scrolls then, where it scrolls inside
       its panels) -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="page" onclick={() => (menuOpen = false)}>
    {@render children()}
  </div>

  <ToneDot />
  <ContrastDot />

  <!-- From Narrow up: the way to Support, at the top right — not on the
       Support page (on Phone it is in the menu) -->
  <span class="support hover" class:away={isActive('/support/')} inert={isActive('/support/')}>
    <a href="/support/">Support</a>
  </span>
</div>

<!-- A tool for building the site: only while it is run locally (npm run dev) -->
{#if import.meta.env.DEV}<GridOverlay />{/if}

<style>
  /* --foot-room: what the footer takes at the bottom of the band — its
     5 units from the bottom, its lines (one; two or three on Narrow
     screens, measured: --foot), then 5 units of air: 12 units where it
     is one line.
     --cover-width: the cover's box right of the band (the home's image,
     the Issues list's covers, an issue's gallery): 13 columns wide
     (COVER_COLUMNS in layouts.ts: change both together), unless the
     window is too short for that — then only as high as the band's
     content (12 units from the top, --foot-room from the bottom), so it
     stays clear of the Support word and the footer (20 Dec) */
  .stage {
    position: fixed;
    inset: 0;
    background: var(--bg);
    --foot-room: calc(10 * var(--u) + var(--foot, 2 * var(--u)));
    --cover-width: min(
      13 * var(--col),
      (100dvh - 12 * var(--u) - var(--foot-room)) * (var(--cover-ratio))
    );
  }

  .page {
    position: absolute;
    inset: 0;
  }
  /* On mobile (below): whether the page is cut at its sheet's edge,
     whether its sheet is lifted to the top of the screen, and how far
     the band is away (where the page scrolls the window) */
  @property --cut {
    syntax: '<number>';
    inherits: false;
    initial-value: 0;
  }
  @property --lift {
    syntax: '<number>';
    inherits: false;
    initial-value: 0;
  }
  @property --away {
    syntax: '<number>';
    inherits: false;
    initial-value: 0;
  }

  .stage :global(.band-bg) {
    background: var(--band);
    box-shadow: 0 0 calc(3 * var(--u)) var(--shade); /* small and faint, the same on every side */
    overflow: hidden;
    z-index: 1;
  }

  /* Page content that sits on the background: under the band, centred
     vertically — or, with `from-top`, starting at the height of the band's
     `from-top` content (below) */
  .stage :global(.on-ground) {
    display: flex;
    align-items: center;
  }

  /* Page content that sits on the band: above it, centred vertically —
     or, with `from-top`, starting under the menu; with `from-bottom`,
     ending above the footer, at the same distance.
     Like the menu, the panel itself doesn't catch clicks, only what's in it */
  .stage :global(.on-band) {
    z-index: 1;
    display: flex;
    align-items: center;
    pointer-events: none;
  }
  /* Content longer than the band scrolls inside it, between menu and
     footer, without a visible scrollbar */
  .stage :global(.on-band.from-top) {
    align-items: flex-start;
    padding-top: calc(12 * var(--u)); /* menu: 5 units + its line of 2; then 5 units of air */
    padding-bottom: var(--foot-room); /* above the footer, the same air */
  }
  /* On the background nothing frames the content: it scrolls the whole
     height of the screen and disappears at its very edges. What's inside
     keeps --edge above it, so at rest it starts at the same height as the
     band's content (see News) */
  .stage :global(.on-ground.from-top) {
    align-items: flex-start;
    --edge: calc(12 * var(--u));
  }
  .stage :global(.on-band.from-top > *),
  .stage :global(.on-ground.from-top > *) {
    max-height: 100%;
    overflow-y: auto;
    scrollbar-width: none;
  }
  /* The band's content, cut above the footer, doesn't end on a clean
     line but fades out over its last 4 units (Marco, 15 Nov) — only
     while more than a unit of it is still below (`data-more`, set by
     the script: THE BAND'S FADE). Not where it all fits, nor at the end
     of the scroll. (A scroll-driven version faded the last line of
     anything that overflowed by a few pixels: the home statement, the
     About colophon.) Desktop only (Narrow included) */
  @media (min-width: 768px) {
    /* the cut 1 unit lower than the content's end at rest (Marco: "lower
       it by 8px"), so the fade reaches a little further down */
    .stage :global(.on-band.from-top) {
      padding-bottom: calc(var(--foot-room) - var(--u));
    }
    .stage :global(.on-band.from-top > [data-more]) {
      mask-image: linear-gradient(to bottom, #000 calc(100% - 4 * var(--u)), transparent);
    }
    /* A box that holds all of its content doesn't scroll, and so doesn't
       cut: the descenders of its last line reach a little below the
       line's own height (Louize at 28/32: 3px) and the box, ending on
       that line, trimmed them (Marco, 13 Dec: the g of the home's
       statement). `data-fits`, set by the same script */
    .stage :global(.on-band.from-top > [data-fits]) {
      overflow: visible;
    }
  }
  .stage :global(.on-band.from-bottom) {
    align-items: flex-end;
    padding-bottom: var(--foot-room);
  }
  .stage :global(.on-band > *) {
    pointer-events: auto;
  }

  nav,
  footer,
  .back {
    position: absolute;
    left: var(--col);
    font: var(--type-ui);
    white-space: nowrap;
  }

  /* Menu items follow one another from column 3, 4 units apart; they
     don't move while the band resizes */
  nav {
    top: calc(5 * var(--u));
    display: flex;
    gap: calc(4 * var(--u));
    pointer-events: none; /* only the visible items catch clicks, so "Back" stays clickable */
  }
  /* The item, not its link, carries the colour and the hover effect
     (see LINKS and HOVER in styles.css) */
  nav a {
    pointer-events: auto;
  }
  nav .is-hidden a {
    pointer-events: none;
  }
  nav .legal,
  nav .cross {
    display: none;
  }
  @media (min-width: 768px) {
    nav .phone {
      display: none;
    }
  }

  /* ---------- SUPPORT: at the top right (Narrow and up) ----------
     A word as the menu's (its type; quiet → full ink under the pointer:
     .hover), on their line, its right edge one column in from the right
     edge of the screen — as the tone dot at the bottom right. Above the
     band and the page. Not on the Support page itself (Marco): there it
     fades out at once, and leaving it, it fades back in once the band
     has moved (as FADE). On Phone it is a word of the menu instead.
     In capitals (Marco, 8 Dec: as the buttons — SUBMIT, BUY) */
  .support {
    position: absolute;
    z-index: 2;
    top: calc(5 * var(--u));
    right: var(--col);
    font: var(--type-ui);
    text-transform: uppercase;
    white-space: nowrap;
    transition:
      --lit var(--hover),
      opacity var(--fade-time) ease var(--move-time);
  }
  .support.away {
    opacity: 0;
    pointer-events: none;
    transition:
      --lit var(--hover),
      opacity var(--fade-out-time) ease 0s;
  }
  @media (max-width: 767px) {
    .support {
      display: none;
    }
  }
  /* Search: on the band, a lens in place of the word (drawn, stroke
     1.25, as the other icons), on the menu's line but against the
     band's right edge, one column in, as the content — so it follows the
     band when it resizes. It is drawn on the menu's line of text (1.5
     units wide, the line's 2 units high): its circle stands on the
     baseline and is as tall as the capitals, its short handle goes
     below, as a descender. In the item's colour: quiet, full ink under
     the pointer and on the search page. The word stays in the page, for
     screen readers. It catches the pointer one unit around itself.
     Not on Phone, where the menu is a list of words (on Narrow the
     lens stays on the band's top line, out of the list: NARROW) */
  @media (min-width: 768px) {
    nav {
      right: var(--col);
    }
    nav .glass {
      margin-left: auto;
    }
    nav .glass a {
      position: relative;
      display: block;
      width: calc(1.5 * var(--u));
      height: calc(2 * var(--u));
      font-size: 0;
    }
    nav .glass a::before {
      content: '';
      position: absolute;
      inset: 0 calc(-0.5 * var(--u)) 0 0; /* the handle's end passes the edge by a hair */
      background: currentColor;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.25'%3E%3Ccircle cx='6.125' cy='9' r='4.375'/%3E%3Cpath d='M9.22 12.09 12.3 15.17'/%3E%3C/svg%3E")
        center / contain no-repeat;
    }
    nav .glass a::after {
      content: '';
      position: absolute;
      inset: calc(-1 * var(--u));
    }
    /* On the search page the lens gives way to a cross, which closes the
       search (back to the page it was opened from). Drawn as the cross
       that empties the search field, right under it, and of its size;
       in the middle of the capitals' height; quiet, full ink under the
       pointer, as that one (the item is not lit as the page on view while
       it closes). The two cross-fade, as
       every icon that changes state (ICONS: --icon) */
    nav .glass .cross {
      display: block;
      position: absolute;
      inset: 0 calc(-0.5 * var(--u)) 0 0;
      background: currentColor;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.25'%3E%3Cpath d='M2.5 5.375l7.25 7.25M9.75 5.375 2.5 12.625'/%3E%3C/svg%3E")
        center / contain no-repeat;
      opacity: 0;
    }
    nav .glass a::before,
    nav .glass .cross {
      transition: opacity var(--icon);
    }
    nav .glass.closes a::before {
      opacity: 0;
    }
    nav .glass.closes .cross {
      opacity: 1;
    }
  }

  /* Medium: the items 2.5 units apart (Marco, 5 Dec), so the four words
     and the lens fit the Medium band's line ("What’s On"; from ~1230px) */
  @media (min-width: 1200px) and (max-width: 1439px) {
    nav {
      gap: calc(2.5 * var(--u));
    }
  }

  .back {
    top: calc(5 * var(--u));
    display: grid;
  }
  .back span {
    grid-area: 1 / 1;
    opacity: 0;
    transition: opacity var(--fade-out-time) ease 0s;
  }
  .back span.shown {
    opacity: 1;
    transition: opacity var(--fade-time) ease var(--fade-out-time);
  }
  /* A small left arrow (←, 1 unit square, as the ↗ of links) before
     "Back", in the margin: the word stays on column 3 */
  .word-back {
    position: relative;
  }
  .word-back::before {
    content: '';
    position: absolute;
    right: calc(100% + var(--u));
    top: calc(50% - var(--u) / 2 + 0.1em); /* on the middle of the capitals */
    width: var(--u);
    height: var(--u);
    background: var(--ink);
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' fill='none' stroke='black' stroke-width='1.25'%3E%3Cpath d='M7.5 4H0.5M3.5 1 0.5 4l3 3'/%3E%3C/svg%3E")
      center / contain no-repeat;
  }

  /* Footer: DELUS on column 3, tagline from column 5, both fixed. The
     whole line catches the pointer (nothing lies under it), so moving
     from DELUS to the links keeps them there */
  footer {
    bottom: calc(5 * var(--u));
    right: var(--col);
    display: grid;
    grid-template-columns: calc(2 * var(--col)) auto;
  }
  /* The tagline and the links to Imprint and Privacy, in the same place:
     under the pointer the tagline fades out, then the links fade in
     (4 units apart, as the menu's items; quiet → full ink) */
  .line {
    display: grid;
    justify-items: start;
  }
  .line > * {
    grid-area: 1 / 1;
  }
  .tagline {
    color: var(--ink-quiet);
    transition: opacity var(--fade-time) ease var(--fade-out-time);
  }
  .links {
    display: flex;
    gap: calc(4 * var(--u));
    opacity: 0;
    transition: opacity var(--fade-out-time) ease 0s;
  }
  .links a {
    pointer-events: none;
  }
  /* Shown: under the pointer, or with the keyboard on the footer. Not
     where the tagline itself is hidden (a narrow band). On Phone they are
     in the menu instead */
  @media (hover: hover) {
    footer:hover .line:not(.is-hidden) .tagline {
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--fade-out-time) ease 0s;
    }
    footer:hover .line:not(.is-hidden) .links {
      opacity: 1;
      transition: opacity var(--fade-time) ease var(--fade-out-time);
    }
    footer:hover .line:not(.is-hidden) .links a {
      pointer-events: auto;
    }
  }
  footer:has(:focus-visible) .line:not(.is-hidden) .tagline {
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--fade-out-time) ease 0s;
  }
  footer:has(:focus-visible) .line:not(.is-hidden) .links {
    opacity: 1;
    transition: opacity var(--fade-time) ease var(--fade-out-time);
  }
  footer:has(:focus-visible) .line:not(.is-hidden) .links a {
    pointer-events: auto;
  }
  /* Narrow screens: the tagline doesn't fit beside DELUS, so the footer
     takes two lines — DELUS, then under it, from column 3, the tagline
     (and, under the pointer, Imprint and Privacy). Where the band is too
     narrow even for that, the tagline wraps, balanced */
  @media (min-width: 768px) and (max-width: 1199px) {
    footer {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto 1fr;
      justify-items: start;
      row-gap: var(--u);
      transition:
        grid-template-rows var(--move),
        row-gap var(--move);
    }
    .tagline {
      white-space: normal;
      text-wrap: balance;
    }
    /* Where the tagline is hidden (the Small band) its line folds away,
       with the band: DELUS on the bottom line, as on the other screens */
    .line {
      min-height: 0;
      overflow: hidden;
    }
    footer.bare {
      grid-template-rows: auto 0fr;
      row-gap: 0;
    }
  }

  .menu-button,
  .section {
    display: none;
  }

  /* ---------- MENU BUTTON: Phone and Narrow ----------
     Two short lines one unit apart; open, they turn into a cross (an
     icon changing state: --icon). It catches the pointer over the dot's
     area (--dot-hit). Where it sits: in each screen's rules */
  @media (max-width: 1199px) {
    .menu-button {
      --lines: calc(2 * var(--u)); /* the lines' length */
      display: block;
      position: absolute;
      width: var(--dot-hit);
      height: var(--dot-hit);
      cursor: pointer;
    }
    .menu-button::before,
    .menu-button::after {
      content: '';
      position: absolute;
      left: calc((var(--dot-hit) - var(--lines)) / 2);
      top: calc(50% - 0.75px);
      width: var(--lines);
      height: 1.5px;
      background: var(--ink);
      transition: transform var(--icon);
    }
    .menu-button::before {
      transform: translateY(calc(var(--u) / -2));
    }
    .menu-button::after {
      transform: translateY(calc(var(--u) / 2));
    }
    .menu-open .menu-button::before {
      transform: rotate(45deg);
    }
    .menu-open .menu-button::after {
      transform: rotate(-45deg);
    }
  }

  /* ---------- Narrow: the menu behind the button ----------
     The menu doesn't fit the band's line. In its place the menu button,
     its lines from column 3 on the menu's line, and beside it, from
     column 5, the name of the section on view (as on Phone); the Search
     lens stays where it is on the other screens. Open: what the page has
     on the band fades out, then the four sections cascade in in its
     place, one a line. DELUS stays in the footer. Closed by the button,
     Esc, a click on the page, going to a page. On the Small band "Back"
     is there instead: no button, no name.
     --shut: how far the band's content has faded for the menu (0–1), a
     number on the page that its panels on the band follow */
  @property --shut {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
  }
  @media (min-width: 768px) and (max-width: 1199px) {
    .menu-button {
      left: calc(var(--col) - (var(--dot-hit) - var(--lines)) / 2);
      top: calc(6 * var(--u) - var(--dot-hit) / 2); /* on the menu's line */
      transition: opacity var(--fade-time) ease var(--fade-out-time);
    }
    .menu-button.on-small {
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--fade-out-time) ease 0s;
    }
    .section {
      display: block;
      position: absolute;
      top: calc(5 * var(--u));
      left: calc(3 * var(--col));
      font: var(--type-ui);
      white-space: nowrap;
    }
    /* (the Small band: "Back" is there — no name) */
    .section.on-small {
      display: none;
    }
    /* While the menu is open the name gives way, as on Phone */
    .stage.menu-open .section {
      opacity: 0;
      transition: opacity var(--fade-out-time) ease 0s;
    }
    nav {
      top: calc(12 * var(--u)); /* where the band's content starts */
      flex-direction: column;
      gap: var(--u);
    }
    /* The lens: back on the menu's line, against the band's right edge */
    nav .glass {
      position: absolute;
      right: 0;
      top: calc(-7 * var(--u));
    }
    .stage:not(.menu-open) nav .item:not(.glass) {
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--fade-out-time) ease 0s;
    }
    .stage:not(.menu-open) nav .item:not(.glass) a {
      pointer-events: none;
    }
    .stage.menu-open nav .item:not(.is-hidden) {
      opacity: 1;
      transition:
        opacity var(--fade-time) ease
          calc(var(--fade-out-time) + var(--i, 0) * var(--cascade-step)),
        --lit var(--hover);
    }
    .page {
      transition: --shut var(--fade-time) ease var(--fade-out-time);
    }
    .stage.menu-open .page {
      --shut: 1;
      transition: --shut var(--fade-out-time) ease 0s;
    }
    .page :global(.on-band) {
      opacity: calc(1 - var(--shut));
    }
    .stage.menu-open .page :global(.on-band *) {
      pointer-events: none;
    }
  }

  /* ---------- Mobile: the band becomes a header ---------- */
  @media (max-width: 767px) {
    /* --sheet: where the page begins, under the band — the header (the
       section's name is on DELUS's line: no line more, 8 Dec) */
    .stage {
      --sheet: var(--header);
      /* The open menu's end, from the top of the screen: its items (from
         2 units under the header), one empty line (as before Imprint),
         the tagline's line, --pad. The page's edge goes down to half the
         screen, or to here where that is lower (a short screen) */
      --menu-end: calc(var(--header) + 8 * var(--u) + var(--menu, 0px) + var(--pad));
    }
    /* Header bar across the top */
    .stage :global(.band-bg) {
      left: 0;
      width: 100%;
      padding: 0;
      top: 0;
      bottom: auto;
      height: var(--sheet);
      overflow: visible; /* the menu lies below the header */
      transition:
        box-shadow var(--move),
        transform var(--move);
    }
    /* Scrolled down: the band slides up out of the screen. Only the band
       moves: the content already runs under it (below), so it moves with
       the finger alone */
    .stage.band-away :global(.band-bg) {
      transform: translateY(-100%);
      box-shadow: none;
    }
    /* Open, the header and the menu under it are one surface */
    .stage.menu-open :global(.band-bg) {
      box-shadow: none;
    }
    /* Under the page: the menu's ground */
    .stage {
      overflow: hidden; /* the page pushed down goes off the bottom */
      background: var(--band);
    }
    /* The page: a layer lying on the menu. Its sheet (background and
       shadow) begins under the band, so its edge keeps the same distance
       from its content, closed or open */
    .page {
      z-index: 0; /* the sheet (z-index -1) stays under the page's content */
    }
    .page::before {
      content: '';
      position: absolute;
      inset: calc((1 - var(--lift, 0)) * var(--sheet)) 0 0;
      z-index: -1;
      background: var(--bg);
      box-shadow: 0 0 calc(3 * var(--u)) var(--shade);
      transition: --lift 0s linear var(--move-time); /* back under the band once it has come back */
    }
    /* With the band away, the sheet reaches the top of the screen.
       --lift says so (1), a number of its own: only that waits for the
       band — not the band's height, which changes at once from a page
       to the next (the sheet waiting showed the menu's ground there) */
    .stage.band-away .page::before {
      --lift: 1;
      transition-delay: 0s;
    }
    .stage.menu-open .page {
      /* the sheet's edge halfway down the screen, or lower: --menu-end */
      transform: translateY(calc(max(50%, var(--menu-end)) - var(--sheet)));
    }
    /* The content runs above the sheet's edge, under the band: pushed
       down, the page is cut at its edge (a clip, not a cover: on iOS the
       scrolling boxes are layers of their own and would show through
       one), until it is back under the band. --cut says whether it is
       cut (1) or whole (0): a number of its own, so that the edge itself
       can change meanwhile (--held, as the window's scroll does when a
       page is opened from the menu) */
    .page {
      clip-path: inset(calc(var(--cut, 0) * (var(--held) + var(--sheet))) 0 0);
      transition:
        transform var(--move),
        --cut 0s linear var(--move-time);
    }
    .stage.menu-open .page {
      --cut: 1;
      transition:
        transform var(--move),
        --cut 0s;
    }

    /* Content that sits on the band on desktop goes on the page, under
       the band, full width */
    .stage :global(.on-band) {
      left: var(--pad);
      right: var(--pad);
      width: auto;
      padding-inline: 0;
      top: var(--sheet);
    }
    /* Content scrolls the whole height of the screen, under the band
       and to the bottom edge (no zone kept there: the tone dot is in the
       menu). At rest it starts --pad under the band */
    .stage :global(.on-band.from-top) {
      top: 0;
      padding-top: 0;
      padding-bottom: 0;
    }
    /* …and it ends 12 units above the bottom of the screen, as the texts
       do (an article, a news text) */
    .stage :global(.on-band.from-top > *) {
      padding-top: calc(var(--sheet) + var(--pad));
      padding-bottom: calc(12 * var(--u));
    }
    /* The section's name (About, Issues… — under an issue, the issue) on
       DELUS's line, 4 units after it (as the menu's items are apart; as
       the tagline after DELUS in the footer), Marco, 8 Dec: an unseen
       DELUS before it, in the same type, gives the place — it starts
       where DELUS does. While the menu is open it gives way to the menu */
    .section {
      display: block;
      position: absolute;
      top: calc(3 * var(--u)); /* as the footer: its line centred in the header */
      left: var(--pad);
      font: var(--type-ui);
      white-space: nowrap;
    }
    .section::before {
      content: 'DELUS';
      visibility: hidden;
      margin-right: calc(4 * var(--u));
    }
    .stage.menu-open .section {
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--fade-out-time) ease 0s;
    }
    /* As a link: the header's height to tap, and a unit at its sides (DELUS
       stays clear: 4 units away) — unseen */
    .section a {
      position: relative;
    }
    .section a::after {
      content: '';
      position: absolute;
      inset: calc(-3 * var(--u)) calc(-1 * var(--u));
    }
    /* Content at the bottom ends above the bottom zone */
    .stage :global(.on-band.from-bottom) {
      padding-bottom: var(--header);
    }
    /* Content on the background with `from-top` takes the same place:
       the whole height, full width (e.g. a news text); what's inside keeps
       --edge above itself: the band and --pad */
    .stage :global(.on-ground.from-top) {
      --edge: calc(var(--sheet) + var(--pad));
      left: var(--pad);
      right: var(--pad);
      width: auto;
      top: 0;
      padding-top: 0;
      padding-bottom: 0;
    }

    /* Menu button (drawn in MENU BUTTON, above): its lines' right end
       sits --pad from the edge, like DELUS on the left */
    .menu-button {
      right: calc(var(--pad) - (var(--dot-hit) - var(--lines)) / 2);
      top: calc((var(--header) - var(--dot-hit)) / 2);
    }

    /* DELUS on the left of the header; tagline at the bottom of the open band */
    footer {
      top: calc(3 * var(--u)); /* its line centred in the header */
      bottom: auto;
      left: var(--pad);
      right: auto;
      display: block;
    }
    /* Tagline and tone dot: on one line at the bottom of the open menu,
       --pad above its edge; they come after the menu's items */
    footer .line {
      position: fixed;
      left: var(--pad);
      bottom: calc(min(50%, 100% - var(--menu-end)) + var(--pad));
      --i: var(--items);
    }
    .stage :global(.tone-dot) {
      bottom: calc(min(50%, 100% - var(--menu-end)) + var(--pad) + var(--u) - var(--dot-hit) / 2);
      transition: opacity var(--fade-time) ease
        calc(var(--move-time) + var(--items) * var(--cascade-step));
    }
    .stage:not(.menu-open) :global(.tone-dot) {
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--fade-out-time) ease 0s;
    }

    /* Menu: a vertical list under the header, only while open */
    nav {
      top: calc(var(--header) + 2 * var(--u));
      left: var(--pad);
      flex-direction: column;
      gap: var(--u);
    }
    /* Imprint and Privacy after the sections, a line apart */
    nav .legal {
      display: block;
    }
    nav .item:not(.legal) + .legal {
      margin-top: calc(3 * var(--u));
    }

    /* No "Back" on phones (the browser's own back does it) */
    .back {
      display: none;
    }

    /* Closed: menu and tagline hidden. Open: both shown (cascading in after
       the band has opened), whatever the desktop rules say */
    .stage:not(.menu-open) nav .item,
    .stage:not(.menu-open) footer .line {
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--fade-out-time) ease 0s;
    }
    .stage.menu-open nav .item,
    .stage.menu-open footer .line {
      opacity: 1;
      /* the cascade of .fade, also where the desktop band hides them
         (is-hidden: Small band, a narrow band's tagline) */
      transition:
        opacity var(--fade-time) ease calc(var(--move-time) + var(--i, 0) * var(--cascade-step)),
        --lit var(--hover);
    }
    .stage:not(.menu-open) nav a {
      pointer-events: none;
    }
    .stage.menu-open nav a {
      pointer-events: auto;
    }

    /* ---------- FLOW: the page scrolls the window ----------

       A phone's browser shrinks its bars only when the window itself
       scrolls, and only then does the page run under them, to the very
       bottom of the screen. So a page can let the window scroll its
       content, instead of the panel that holds it: its URL says so
       (`flows`, grid/layouts.ts) and the panel has the class `flows`
       (so far the article; the other pages follow, and then every
       `from-top` panel flows).

       The stage then (`.flows`, set above: a class, not `:has()`, which
       Safari doesn't always look at again) is not fixed to the screen:
       it is as long as the page, and the window (free to scroll on
       phones: styles.css) scrolls it. The panels that flow lie in it
       one over the other (one cell), as panels do on the screen — so a
       page leaving and the page arriving still overlap. What must stay
       on the screen is fixed to it: the band, the tone dot in the open
       menu, and any panel that doesn't flow (a page that scrolls inside
       its panels, leaving or arriving). */
    .stage.flows {
      position: relative;
      inset: auto;
      min-height: 100svh;
      overflow: clip; /* the page pushed down is cut at the bottom; nothing scrolls here */
    }
    .stage.flows .page {
      position: relative;
      inset: auto;
      min-height: 100svh;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      padding-inline: var(--pad);
    }
    .stage :global(.panel.flows) {
      position: static;
      grid-area: 1 / 1;
    }
    .stage :global(.panel.flows > *) {
      max-height: none;
      overflow: visible;
    }
    .stage.flows :global(:is(.band-bg, .tone-dot, .page > .panel:not(.flows))) {
      position: fixed;
    }
    /* The band slides away and back by a number of its own (--away)
       that sets its place, not by a transition of its transform: that
       one the browser runs apart from the page, and iOS Safari drops it
       when it starts while the window is scrolling — the band jumped. A
       number is counted with the page, frame by frame, and shows. (Its
       place, not a transform: the tagline of the open menu is fixed to
       the screen, and inside a transformed band it would not be) */
    .stage.flows :global(.band-bg) {
      top: calc(var(--away, 0) * -1 * var(--sheet));
      transform: none;
      transition:
        box-shadow var(--move),
        --away var(--move);
    }
    .stage.flows.band-away :global(.band-bg) {
      --away: 1;
    }
    /* The menu open: the page is pushed down by half the screen (not
       half its own length; or to --menu-end), and stays where it was scrolled (`hold`,
       above) */
    .stage.flows.menu-open .page {
      transform: translateY(calc(max(50dvh, var(--menu-end)) - var(--sheet)));
    }
  }
</style>
