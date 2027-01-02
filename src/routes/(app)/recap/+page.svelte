<script lang="ts">
  import Recap from '#lib/Recap.svelte';
  import { useShell } from '#lib/shell.ts';
  import { store } from '#lib/store.svelte.ts';
  const shell = useShell();
</script>

<div class="heading title"><h1>Recap</h1></div>
<Recap entries={store.entries} today={shell.today} ratings={store.ratings} />
