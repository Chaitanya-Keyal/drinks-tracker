<script lang="ts">
  import { ChevronRight } from '@lucide/svelte';
  import { number, type Entry } from './drinks';
  import Pack from './Pack.svelte';
  import { useShell } from './shell';
  let { entry: e }: { entry: Entry } = $props();
  const shell = useShell();
</script>

<button class="row item" id="entry-{e.id}" onclick={() => shell.details(e.drink, e)}>
  <Pack drink={e.drink} />
  <span class="grow">
    {e.drink.name}<small>
      {number(e.drink.ml * e.fraction)} ml · {number(e.drink.caffeine * e.fraction)} mg caffeine
    </small>
  </span>
  <span class="time">₹{number(e.price)}<small>{e.time}</small></span>
  <ChevronRight size={16} />
</button>
