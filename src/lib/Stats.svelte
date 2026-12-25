<script lang="ts">
  import Pack from './Pack.svelte';
  import Totals from './Totals.svelte';
  import { day, drinks, number, totals, type Entry } from './demo';
  let { entries, today }: { entries: Entry[]; today: Date } = $props();
  let range = $state(30);
  let choice = $state('');
  let start = $state('');
  let end = $state('');
  const until = $derived(range ? day(0, today) : end);
  const since = $derived(range ? day(1 - range, today) : start);
  const filtered = $derived(
    entries.filter(
      (e) =>
        e.date >= since &&
        e.date <= until &&
        (!choice || choice === e.drink.brand || choice === e.drink.id),
    ),
  );
  const counts = $derived(
    drinks
      .map((d) => ({ d, ...totals(filtered.filter((e) => e.drink.id === d.id)) }))
      .filter((row) => row.count)
      .sort((a, b) => b.count - a.count),
  );
</script>

<div class="stats stack">
  <div class="filters">
    <select
      aria-label="Period"
      bind:value={range}
      onchange={() => {
        start ||= day(-29, today);
        end ||= day(0, today);
      }}
    >
      <option value={1}>Today</option>
      {#each [7, 30, 90, 365] as n}<option value={n}>Last {n} days</option>{/each}
      <option value={0}>Custom dates</option>
    </select>
    <select aria-label="Drink or brand" bind:value={choice}>
      <option value="">All drinks</option>
      <optgroup label="Brands">
        {#each [...new Set(drinks.map((d) => d.brand))] as brand}<option>{brand}</option>{/each}
      </optgroup>
      <optgroup label="Drinks">
        {#each drinks as d}<option value={d.id}>{d.name} · {d.ml} ml</option>{/each}
      </optgroup>
    </select>
    {#if !range}
      <label>From<input type="date" bind:value={start} max={end} /></label>
      <label>To<input type="date" bind:value={end} min={start} max={day(0, today)} /></label>
    {/if}
  </div>
  <Totals entries={filtered} />
  <section class="panel">
    <h2>Drink breakdown</h2>
    {#if counts.length}
      <table>
        <thead><tr><th>Drink</th><th>Count</th><th>Spent</th></tr></thead>
        <tbody>
          {#each counts as row}
            <tr>
              <th>
                <div class="row">
                  <Pack drink={row.d} />
                  <div>{row.d.name}<small>{row.d.brand} · {row.d.ml} ml</small></div>
                </div>
              </th><td>{row.count}</td><td>₹{number(row.price)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {:else}<p>
        {since > until
          ? 'Choose a start date before the end date.'
          : 'No drinks in this selection.'}
      </p>{/if}
  </section>
  {#if filtered.length}
    <section class="panel">
      <h2>Your shelf</h2>
      <p>One pack per entry, newest first. Tap a pack to filter.</p>
      <div class="wall">
        {#each filtered as { drink, date }}
          <button
            title="{drink.name}, {date}"
            aria-label="Filter to {drink.name}, {drink.ml} ml"
            onclick={() => (choice = drink.id)}
          >
            <Pack {drink} />
          </button>
        {/each}
      </div>
    </section>
  {/if}
</div>

<style>
  .filters {
    display: grid;
    grid-template-columns: 1fr 1.2fr;
    gap: 10px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 12px;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  td,
  th {
    padding: 12px 0;
    font-weight: 660;
  }
  th:first-child {
    text-align: left;
  }
  tr {
    border-bottom: 1px solid var(--line);
  }
  thead th {
    font-size: 13px;
    color: var(--sub);
  }
  tbody tr:last-child {
    border: none;
  }
  .wall {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 0;
  }
  .wall button {
    --size: 68px;
    display: flex;
    justify-content: center;
    align-items: end;
    width: 44px;
    padding: 0;
    border-bottom: 3px solid var(--line);
  }
  @media (max-width: 480px) {
    table {
      font-size: 14px;
    }
    .row {
      gap: 8px;
    }
  }
</style>
