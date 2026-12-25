<script lang="ts">
  import { day, type Entry } from './drinks';
  let {
    entries,
    today,
    value = $bindable(''),
  }: { entries: Entry[]; today: Date; value?: string } = $props();
  const week = $derived(
    Array.from({ length: 7 }, (_, i) => {
      const key = day(i - 6, today);
      const d = new Date(key + 'T12:00');
      return {
        key,
        count: entries.filter((e) => e.date === key).length,
        label: d.toLocaleDateString('en-GB', { weekday: 'short' }),
        date: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
      };
    }),
  );
  const max = $derived(Math.max(1, ...week.map((w) => w.count)));
</script>

<div class="week" aria-label="Drinks per day" role="group">
  {#each week as w (w.key)}
    <button
      type="button"
      aria-label="{w.date}, {w.count} {w.count === 1 ? 'drink' : 'drinks'}"
      aria-pressed={value === w.key}
      onclick={() => (value = value === w.key ? '' : w.key)}
    >
      <span class="track">
        {#if w.count}<b>{w.count}</b>{/if}
        <span class="bar" style:height="{(76 * w.count) / max}px"></span>
      </span>
      {w.label}
    </button>
  {/each}
</div>

<style>
  .week {
    display: flex;
    margin-top: 12px;
  }
  button {
    flex: 1;
    flex-direction: column;
    gap: 8px;
    font-size: 13px;
    color: var(--sub);
    border-radius: 12px;
  }
  .track {
    display: flex;
    flex-direction: column;
    height: 104px;
    align-items: center;
    justify-content: end;
    gap: 4px;
    width: 100%;
    border-bottom: 1px solid var(--line);
  }
  b {
    color: var(--ink);
    font-size: 14px;
    font-variant-numeric: tabular-nums;
  }
  .bar {
    width: min(52%, 26px);
    border-radius: 4px 4px 0 0;
    background: var(--chart);
  }
  button[aria-pressed='true'] {
    color: var(--ink);
  }
  button[aria-pressed='true'] .bar {
    background: var(--ink);
  }
  @media (hover: hover) {
    button:hover {
      color: var(--ink);
    }
    button:hover .bar {
      filter: brightness(1.12);
    }
  }
  @media (forced-colors: active) {
    .bar {
      background: ButtonText;
    }
  }
</style>
