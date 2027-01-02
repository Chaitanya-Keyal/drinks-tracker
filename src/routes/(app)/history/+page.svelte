<script lang="ts">
  import Calendar from '#lib/Calendar.svelte';
  import { number, totals, type Entry } from '#lib/drinks.ts';
  import LogRow from '#lib/LogRow.svelte';
  import { dateLabel, useShell } from '#lib/shell.ts';
  import { store } from '#lib/store.svelte.ts';
  import Week from '#lib/Week.svelte';
  const shell = useShell();
  let date = $state('');
  // Older days appear on request, so years of history open quickly.
  let shown = $state(30);
  const groups = $derived.by(() => {
    const days = new Map<string, Entry[]>();
    for (const e of store.entries) {
      if (date && e.date !== date) continue;
      if (!days.has(e.date)) days.set(e.date, []);
      days.get(e.date)!.push(e);
    }
    return [...days];
  });
</script>

<div class="heading title">
  <h1>History</h1>
  <Calendar label="Filter history by date" bind:value={date} clear />
</div>
<div class="timeline">
  <div class="stack">
    {#each groups.slice(0, shown) as [day, entries] (day)}
      <section class="panel log history">
        <div class="heading">
          <h2>{dateLabel(new Date(day + 'T12:00'))}</h2>
          <small>
            {entries.length}
            {entries.length === 1 ? 'drink' : 'drinks'}, {number(totals(entries).caffeine)} mg
          </small>
        </div>
        {#each entries as entry (entry.id)}<LogRow {entry} />{/each}
      </section>
    {:else}<p>{date ? 'No drinks on this date.' : 'Nothing logged yet.'}</p>{/each}
    {#if groups.length > shown}<button class="link" onclick={() => (shown += 60)}>
        Show older days
      </button>{/if}
  </div>
  <section class="panel weekly">
    <h2>Last 7 days</h2>
    <Week entries={store.entries} today={shell.today} bind:value={date} />
  </section>
</div>
