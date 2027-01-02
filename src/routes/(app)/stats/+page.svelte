<script lang="ts">
  import { useShell } from '#lib/shell.ts';
  import Stats from '#lib/Stats.svelte';
  import { store } from '#lib/store.svelte.ts';
  const shell = useShell();
</script>

<Stats
  entries={store.entries}
  drinks={store.drinks}
  today={shell.today}
  limit={store.habits.limit}
  ratings={store.ratings}
  show={shell.info}
/>
