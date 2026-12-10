<!--
  An address that doesn't exist (404), or a page that failed: one line
  in the space to the right of the band, set as a text beside the band
  (the About text, a news text): one column after the band, starting at
  the height of the band's content, in the large type. Under it, as the
  text's next paragraph (4 units apart, as in those texts), the way back:
  "Return to the home page", the last two words a link as in any text
  (.underlined). The menu and "DELUS" lead back into the site too. (The
  words are Marco's, 10 Dec; the browser's tab says "Page not found":
  the root layout.) The band is the one of the address's
  own kind of page, or Medium (the fallback in #lib/grid/layouts.ts).
  On a static host this is what 404.html shows (vite.config.ts).
-->
<script lang="ts">
  import {page} from '$app/state';
  import Panel from '#lib/grid/Panel.svelte';
  import {leave} from '#lib/motion/leave.ts';
</script>

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<Panel area="rest" class="on-ground from-top">
  <div class="text">
    <p class="display fade" out:leave|global>
      {page.status === 404 ? 'Sorry, we couldn’t find this page.' : (page.error?.message ?? 'Something went wrong')}
    </p>
    <p class="display fade" style:--i={1} out:leave|global>
      Return to the <span class="underlined"><a href="/">home page</a></span>
    </p>
  </div>
</Panel>

<style>
  .text {
    display: grid;
    gap: calc(4 * var(--u));
    width: 100%;
    padding: var(--edge) 0 0 var(--col);
  }
  /* Phone: the panel already keeps --pad at the sides */
  @media (max-width: 767px) {
    .text {
      padding-left: 0;
    }
  }
</style>
