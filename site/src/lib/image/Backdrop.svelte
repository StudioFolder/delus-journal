<!--
  BACKDROP — an image across the whole screen, behind the band and the
  page, one at a time: the Contributors list's spreads (Marco, 8 Dec).
  The band, opaque, lies over it, as over the issues' covers passing
  under it. `shown`: the image on view, or none; `images`: every image
  the page may show, in the order to load them.
  Only where something can hover, from Narrow up: on Phone and on touch
  screens nothing is shown nor loaded.

  FROM ONE TO THE NEXT, HOWEVER FAST THE POINTER:
  - the next image fades in over the one on view (--fade-time), which
    stays until it is covered — no dip to the ground in between; the
    images under it are then removed. Running down the names stacks a few
    images fading in; never more than three in the page at once (a
    full-screen image takes a lot of the graphics card's memory): the ones
    between the lowest and the newest go first;
  - none: what is on view fades out (--fade-out-time) and goes;
  - the image already on view (two people of one piece): nothing changes.
  LOADING:
  - each image's tiny blurred copy (`preview`, about 1 KB, written into
    the page) lies under it from the start, so something is there at once
    even the first time; the image fades in over it once it has arrived;
  - once the page has arrived (the band has moved) and the browser is
    idle, every image is loaded in the background, two at a time, in the
    order given, and decoded ahead (`decode()`), so that showing it costs
    nothing; one pointed at before its turn is asked for at once, first.
    None in the background when the visitor has asked to save data;
  - the width asked for is what this screen needs: the image covers the
    screen, so its width there (the screen's, or its height times the
    image's proportion, whichever is more) times the pixel density (2 at
    most), up to the next of the image server's steps (address.ts) —
    computed once per image, so that the background loading and the image
    shown ask for the same address.
  The screen cuts the image's edges (it covers the screen, whatever the
  screen's proportions): its focus (the CMS's hotspot) stays in view.
  Wireframe: the image's box (the band's colour), nothing loaded.
-->
<script lang="ts">
  import {onMount, untrack} from 'svelte';
  import {MediaQuery, SvelteSet} from 'svelte/reactivity';
  import {STEPS, at, served} from './address.ts';
  import {wire} from './wireframe.svelte.ts';
  import {leave} from '#lib/motion/leave.ts';
  import {time} from '#lib/motion/time.ts';
  import type {Spread} from '#lib/data/fixtures.ts';

  let {images, shown}: {images: Spread[]; shown?: Spread} = $props();

  const hovers = new MediaQuery('(hover: hover) and (pointer: fine) and (min-width: 768px)');

  // The address each image is asked for at (worked out the first time)
  const addresses = new Map<string, string>();
  function addressOf(image: Spread) {
    let address = addresses.get(image.url);
    if (!address) {
      const density = Math.min(devicePixelRatio || 1, 2);
      const need = Math.max(innerWidth, innerHeight * (image.width / image.height)) * density;
      const width = Math.min(STEPS.find((w) => w >= need) ?? STEPS[STEPS.length - 1], image.width);
      address = served(image.url) ? at(image.url, width) : image.url;
      addresses.set(image.url, address);
    }
    return address;
  }

  // LOADING: the images asked for (kept, so that the browser keeps them at hand)
  const kept = new Map<string, HTMLImageElement>();
  const queue: Spread[] = [];
  let loading = 0;
  function load(image: Spread, now = false) {
    if (kept.has(image.url)) return;
    const el = new Image();
    el.fetchPriority = now ? 'high' : 'low';
    el.src = addressOf(image);
    kept.set(image.url, el);
    loading++;
    el.decode()
      .catch(() => {})
      .finally(() => {
        loading--;
        next();
      });
  }
  function next() {
    while (loading < 2 && queue.length) load(queue.shift()!);
  }

  onMount(() => {
    const saving = (navigator as {connection?: {saveData?: boolean}}).connection?.saveData;
    if (!hovers.current || wire.on || saving) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idle: number | undefined;
    const begin = () => {
      const urls = new Set<string>();
      queue.push(...images.filter((i) => !urls.has(i.url) && urls.add(i.url)));
      next();
    };
    // after the band has moved, when the browser is idle (Safari has no idle callback)
    const wait = () =>
      (timer = setTimeout(() => {
        if ('requestIdleCallback' in window) idle = requestIdleCallback(begin, {timeout: 2000});
        else begin();
      }, time('--move-time')));
    if (document.readyState === 'complete') wait();
    else addEventListener('load', wait, {once: true});
    return () => {
      removeEventListener('load', wait);
      clearTimeout(timer);
      if (idle !== undefined) cancelIdleCallback(idle);
      queue.length = 0;
    };
  });

  // THE IMAGES ON VIEW: the last is the newest, on top
  type Layer = {id: number; image: Spread; out: boolean};
  let layers = $state.raw<Layer[]>([]);
  let count = 0;
  const ready = new SvelteSet<number>(); // the layers whose image has arrived

  $effect(() => {
    const image = hovers.current ? shown : undefined;
    untrack(() => change(image));
  });

  function change(image?: Spread) {
    const top = layers.at(-1);
    if (!image) {
      const leaving = layers.filter((l) => !l.out).map((l) => l.id);
      layers = layers.map((l) => (l.out ? l : {...l, out: true}));
      // (gone once faded, and a frame — by the clock: a layer leaving
      // before its fading in has begun has no fade to end)
      setTimeout(() => drop((l) => leaving.includes(l.id)), time('--fade-out-time') + 50);
      return;
    }
    if (top && !top.out && top.image.url === image.url) return;
    if (!wire.on) load(image, true);
    layers = [...layers, {id: ++count, image, out: false}];
    if (layers.length > 3) drop((l) => l !== layers[0] && layers.indexOf(l) < layers.length - 2);
  }

  // A layer has finished fading in: the ones under it go
  function settled(id: number, e: TransitionEvent) {
    if (e.target !== e.currentTarget || e.propertyName !== 'opacity') return;
    const i = layers.findIndex((l) => l.id === id);
    if (i > 0 && !layers[i].out) drop((l) => layers.indexOf(l) < i);
  }
  function drop(gone: (l: Layer) => boolean) {
    for (const l of layers.filter(gone)) ready.delete(l.id);
    layers = layers.filter((l) => !gone(l));
  }

  // (an image already in the browser's memory may be there before its `load` is heard)
  const there = (el: HTMLImageElement, id: number) => {
    if (el.complete && el.naturalWidth) ready.add(id);
  };
</script>

{#if hovers.current}
  <div class="backdrop" aria-hidden="true" out:leave|global>
    {#each layers as layer (layer.id)}
      {@const image = layer.image}
      {@const focus = image.focus && `${image.focus.x * 100}% ${image.focus.y * 100}%`}
      <div class="layer" class:out={layer.out} class:wire={wire.on} ontransitionend={(e) => settled(layer.id, e)}>
        {#if !wire.on}
          {#if image.preview}
            <img class="preview" src={image.preview} alt="" style:object-position={focus} />
          {/if}
          <img
            class="image"
            class:ready={ready.has(layer.id)}
            src={addressOf(image)}
            alt=""
            style:object-position={focus}
            fetchpriority="high"
            decoding="async"
            onload={() => ready.add(layer.id)}
            use:there={layer.id}
          />
        {/if}
      </div>
    {/each}
  </div>
{/if}

<style>
  /* The whole screen (the stage), under the band and the page's content */
  .backdrop,
  .layer,
  img {
    position: absolute;
    inset: 0;
  }
  .backdrop {
    pointer-events: none;
  }
  .layer {
    transition: opacity var(--fade-time) ease;
  }
  @starting-style {
    .layer {
      opacity: 0;
    }
  }
  .layer.out {
    opacity: 0;
    transition-duration: var(--fade-out-time);
  }
  .layer.wire {
    background: var(--band);
  }
  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .image {
    opacity: 0;
    transition: opacity var(--fade-time) ease;
  }
  .image.ready {
    opacity: 1;
  }
</style>
