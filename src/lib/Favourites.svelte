<script lang="ts">
  import Shelf from './Shelf.svelte';
  import { useShell } from './shell';
  import { store } from './store.svelte';
  const shell = useShell();
</script>

<Shelf
  favourites={store.favourites}
  log={shell.quick}
  edit={(d) => shell.details(d)}
  reorder={(list) => store.favour(list)}
  manage={() => shell.open('Edit favourites')}
/>
