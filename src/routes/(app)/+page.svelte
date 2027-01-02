<script lang="ts">
  import { ChevronRight } from '@lucide/svelte';
  import Caffeine from '#lib/Caffeine.svelte';
  import { day } from '#lib/drinks.ts';
  import Favourites from '#lib/Favourites.svelte';
  import LogRow from '#lib/LogRow.svelte';
  import { dateLabel, useShell } from '#lib/shell.ts';
  import { store } from '#lib/store.svelte.ts';
  import Totals from '#lib/Totals.svelte';
  const shell = useShell();
  const entries = $derived(store.entries.filter((e) => e.date === day(0, shell.today)));
</script>

<div class="heading title"><h1>Today</h1><span>{dateLabel(shell.today)}</span></div>
<Totals {entries} limit={store.habits.limit} />
<div class="layout">
  <Favourites />
  <div class="aside stack">
    <Caffeine
      entries={store.entries}
      now={shell.today}
      habits={store.habits}
      change={(h) => store.put('habits', 'mine', h)}
    />
    <section>
      <div class="heading">
        <h2>Today’s log</h2>
        <a class="link" href="/history">History <ChevronRight size={17} /></a>
      </div>
      <div class="panel log">
        {#each entries as entry (entry.id)}<LogRow {entry} />{:else}<p>
            Tap a favourite to log your first drink.
          </p>{/each}
      </div>
    </section>
  </div>
</div>
