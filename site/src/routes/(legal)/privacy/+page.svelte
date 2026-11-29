<script lang="ts">
  import LegalText from '../LegalText.svelte';

  let {data} = $props();
</script>

<LegalText text={data.text} />
