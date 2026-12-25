<script lang="ts">
  import { day, type Entry } from './demo';
  let { entries, today }: { entries: Entry[]; today: Date } = $props();
  const week = $derived(
    Array.from({ length: 7 }, (_, i) => {
      const date = day(i - 6, today);
      const d = new Date(date + 'T12:00');
      return {
        count: entries.filter((e) => e.date === date).length,
        label: d.toLocaleDateString('en-GB', { weekday: 'short' }),
        date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      };
    }),
  );
  const max = $derived(Math.max(1, ...week.map((w) => w.count)));
</script>

<div class="week" aria-label="Drinks per day" role="group">
  {#each week as w}
    <button
      aria-label="{w.date}: {w.count} drinks"
      type="button"
      onclick={(e) => e.currentTarget.focus()}
    >
      <span class="track"><span class="bar" style:height="{(100 * w.count) / max}%"></span></span>
      {w.label}
      <span class="tip" aria-hidden="true">{w.date}: {w.count}</span>
    </button>
  {/each}
</div>
<details>
  <summary>Daily counts</summary>
  <table>
    <tbody>
      {#each week as w}<tr>
          <th scope="row">{w.date}</th><td>{w.count} {w.count === 1 ? 'drink' : 'drinks'}</td>
        </tr>{/each}
    </tbody>
  </table>
</details>

<style>
  .week {
    display: flex;
    margin-top: 28px;
  }
  button {
    display: grid;
    grid-template-columns: 1fr;
    justify-items: center;
    flex: 1;
    padding: 0;
    gap: 8px;
    position: relative;
    font-size: 13px;
    color: var(--sub);
  }
  .track {
    display: flex;
    height: 68px;
    align-items: end;
    width: 100%;
    justify-content: center;
    border-bottom: 1px solid var(--line);
  }
  .bar {
    width: min(46%, 24px);
    border-radius: 4px 4px 0 0;
    background: var(--chart);
  }
  .tip {
    position: absolute;
    bottom: 100%;
    background: var(--ink);
    color: var(--paper);
    border-radius: 6px;
    padding: 4px 7px;
    white-space: nowrap;
    display: none;
  }
  button:is(:hover, :focus) .tip {
    display: block;
  }
  button:is(:hover, :focus) .bar {
    background: var(--ink);
  }
  details {
    margin-top: 10px;
    color: var(--sub);
    font-size: 13px;
  }
  summary {
    cursor: pointer;
  }
  table {
    width: 100%;
    text-align: left;
    margin-top: 8px;
  }
  td {
    text-align: right;
  }
  @media (forced-colors: active) {
    .bar {
      background: ButtonText;
    }
  }
</style>
