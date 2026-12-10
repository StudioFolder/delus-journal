<!--
  FILM — a highlight's video across the whole screen, behind the band and
  the page (Marco, 10 Dec): on the home, an issue's highlight can have a
  video in place of its cover (CMS: Home and Settings → the highlight's
  Video). The band, opaque, lies over it, as over the Contributors'
  spreads (#lib/image/Backdrop.svelte); the cover's box is not shown then
  (`on`, for the page).
  `videos`: one per highlight, or none; `at`: the highlight on view;
  `shown`: its image may be seen (not before the intro has ended, nor
  between two highlights); `now`: one highlight is replacing another
  (nothing to wait for).

  - It plays by itself, without sound, and starts again at its end. When
    the highlights move on it stops where it is; when its highlight comes
    back it goes on from there (each video keeps its own element).
  - It fades in once it has a picture to show — when the cover would
    (after the band has moved: FADE in styles.css), or at once if its
    picture arrives later than that — and fades out with its highlight.
  - Which file: the sharp one (HEVC, 2560 px wide) where the browser
    plays it and the screen needs more than the standard one's 1920 px
    (the screen's width — or its height × 16/9, the video covers it —
    times the pixel density, 2 at most), else the standard one (H.264),
    which every browser plays. A sharp one that fails gives way to the
    standard one.
  - Only what is watched is loaded: a video not yet on view is only
    asked what it is (`metadata`); the files start playing before they
    have arrived whole (docs/sources/video-import/convert.py).
  - NOT on Phone (always the cover — Marco), nor with reduced motion, nor
    for a visitor saving data, nor in wireframe, nor without JavaScript:
    the cover, as before. The same for a video that can't play (no file
    the browser can read, or a browser set not to play videos by itself).
  The screen cuts its edges (it covers the screen, whatever the screen's
  proportions): the point the conversion zoomed on — the middle of what
  shows right of the band — stays where it is (ANCHOR, as in convert.py).
-->
<script lang="ts">
  import {onMount, untrack} from 'svelte';
  import {MediaQuery, SvelteSet} from 'svelte/reactivity';
  import {wire} from '#lib/image/wireframe.svelte.ts';
  import {leave} from '#lib/motion/leave.ts';
  import {still} from '#lib/motion/still.ts';
  import {time} from '#lib/motion/time.ts';
  import type {Video} from '#lib/data/fixtures.ts';

  let {
    videos,
    at,
    shown,
    now = false,
    on = $bindable(false)
  }: {videos: (Video | undefined)[]; at: number; shown: boolean; now?: boolean; on?: boolean} = $props();

  const STANDARD = 1920; // the standard file's width (px)
  const SHARP = 'video/mp4; codecs="hvc1.2.4.L150.B0"'; // the sharp file: HEVC Main 10, 2560 × 1440
  const ANCHOR = '73.75% 50%';

  const wide = new MediaQuery('(min-width: 768px)');
  let asked = $state(false); // in a browser, by a visitor who hasn't asked for less (motion, data)
  let sharp = $state(false); // this browser and this screen take the sharp file
  onMount(() => {
    const saving = (navigator as {connection?: {saveData?: boolean}}).connection?.saveData;
    asked = !still() && !saving;
    const need = Math.max(innerWidth, (innerHeight * 16) / 9) * Math.min(devicePixelRatio || 1, 2);
    sharp = need > STANDARD && document.createElement('video').canPlayType(SHARP) !== '';
  });
  const able = $derived(asked && wide.current && !wire.on);

  const failed = new SvelteSet<number>(); // the videos that can't play: their covers instead
  const lowered = new SvelteSet<number>(); // the videos whose sharp file failed: the standard one
  const ready = new SvelteSet<number>(); // the videos that have a picture to show
  const plays = (n: number) => able && !!videos[n] && !failed.has(n);
  const address = (video: Video, n: number) => (video.large && sharp && !lowered.has(n) ? video.large : video.small);
  $effect(() => {
    on = plays(at);
  });

  const els: (HTMLVideoElement | undefined)[] = [];
  function broke(n: number) {
    ready.delete(n);
    const video = videos[n];
    if (video && els[n]?.getAttribute('src') !== video.small) lowered.add(n);
    else failed.add(n);
  }

  // PLAYING: the video of the highlight on view, while its image may be
  // seen; every other one stands still where it is
  $effect(() => {
    const current = shown && plays(at) ? at : -1;
    void lowered.size; // (a video given its other file is started again)
    for (const [n, el] of els.entries()) {
      if (!el) continue;
      if (n !== current) el.pause();
      else if (el.paused)
        // (a browser set not to play videos by itself refuses: the cover.
        // A file it can't read is heard as an error: `broke`. Stopped
        // before it began — the highlights moved on: nothing to do)
        el.play().catch((e: DOMException) => e.name === 'NotAllowedError' && failed.add(n));
    }
  });

  // SEEN: the video on view, once it has a picture. It waits as the cover
  // does for the band to arrive (--move-time from the moment its image
  // may be seen) — what is left of that, if its picture arrives later
  let seen = $state(-1);
  let wait = $state(0); // ms
  let turn = {at: -1, shown: false, since: 0};
  $effect(() => {
    const [n, open] = [at, shown];
    const can = plays(n) && ready.has(n);
    untrack(() => {
      if (n !== turn.at || open !== turn.shown) turn = {at: n, shown: open, since: performance.now()};
      const next = open && can ? n : -1;
      if (next === seen) return;
      if (next >= 0) wait = now ? 0 : Math.max(0, turn.since + time('--move-time') - performance.now());
      seen = next;
    });
  });
</script>

{#if able}
  <div class="films" aria-hidden="true" out:leave|global>
    {#each videos as video, n (n)}
      {#if video && !failed.has(n)}
        <div class="film" class:seen={seen === n} style:--wait="{wait}ms">
          <video
            bind:this={els[n]}
            src={address(video, n)}
            muted
            loop
            playsinline
            preload={n === at ? 'auto' : 'metadata'}
            disablepictureinpicture
            disableremoteplayback
            tabindex="-1"
            style:object-position={ANCHOR}
            onloadeddata={() => ready.add(n)}
            onerror={() => broke(n)}
          ></video>
        </div>
      {/if}
    {/each}
  </div>
{/if}

<style>
  /* The whole screen (the stage), under the band and the page's content */
  .films,
  .film,
  video {
    position: absolute;
    inset: 0;
  }
  .films {
    pointer-events: none;
  }
  .film {
    opacity: 0;
    transition: opacity var(--fade-out-time) ease;
  }
  .film.seen {
    opacity: 1;
    transition: opacity var(--fade-time) ease var(--wait, 0s);
  }
  video {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
