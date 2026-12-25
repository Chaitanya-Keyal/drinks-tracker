<script lang="ts">
  import { Star } from '@lucide/svelte';
  import { flavour, type Drink, type Entry } from './drinks';
  import Pack from './Pack.svelte';
  let {
    entries,
    drinks,
    ratings,
    show,
  }: {
    entries: Entry[];
    drinks: Drink[];
    ratings: Record<string, number>;
    show: (d: Drink) => void;
  } = $props();
  const counts = $derived(Map.groupBy(entries, (e) => flavour(e.drink)));
  const all = $derived(
    [...Map.groupBy(drinks, flavour)].map(([key, sizes]) => ({
      key,
      drink: counts.get(key)?.[0].drink ?? sizes[0],
      count: counts.get(key)?.length ?? 0,
      rating: Math.max(0, ...sizes.map((d) => ratings[d.id] ?? 0)),
    })),
  );
  const brands = $derived(
    [...Map.groupBy(all, (f) => f.drink.brand)]
      .map(([brand, list]) => ({ brand, list, count: list.reduce((n, f) => n + f.count, 0) }))
      .sort((a, b) => b.count - a.count || b.list.length - a.list.length),
  );
  let choice = $state('');
  const current = $derived(brands.find((b) => b.brand === choice) ?? brands[0]);
  const shown = $derived(current.list.toSorted((a, b) => b.rating - a.rating || b.count - a.count));
</script>

<div class="heading">
  <h2>Flavours</h2>
  <small>{current.list.filter((f) => f.count).length} of {current.list.length} tried</small>
</div>
<div class="brands" role="group" aria-label="Brand">
  {#each brands as { brand }}<button
      class="filter"
      aria-pressed={brand === current.brand}
      onclick={() => (choice = brand)}
    >
      {brand}
    </button>{/each}
</div>
<div class="grid">
  {#each shown as f (f.key)}
    <button
      class={{ untried: !f.count }}
      onclick={() => show(f.drink)}
      aria-label="{f.drink.name}, {f.count ? `logged ${f.count} times` : 'not tried'}{f.rating
        ? `, ${f.rating} of 5 stars`
        : ''}"
    >
      <Pack drink={f.drink} />
      <span>{f.drink.name}</span>
      <small>
        {#if f.rating}<Star
            size={13}
            fill="currentColor"
          />{f.rating}{:else if f.count}{f.count}×{:else}Not tried{/if}
      </small>
    </button>
  {/each}
</div>

<style>
  .brands {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 3px;
    margin: -3px -3px 14px;
  }
  .brands .filter {
    flex: none;
    font-size: 14px;
    padding: 0 13px;
  }
  .brands [aria-pressed='true'] {
    background: var(--ink);
    color: var(--paper);
    border-color: var(--ink);
  }
  .grid {
    --size: 74px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
    gap: 8px;
  }
  .grid button {
    flex-direction: column;
    justify-content: end;
    gap: 3px;
    padding: 12px 4px 10px;
    border-radius: 16px;
    font-size: 14px;
    line-height: 1.2;
    text-align: center;
  }
  .grid button:hover {
    background: var(--wash);
  }
  .grid span {
    margin-top: 6px;
    min-height: 2.4em;
    display: grid;
    align-items: center;
  }
  .grid small {
    display: flex;
    align-items: center;
    gap: 3px;
    margin: 0;
  }
  .grid small :global(svg) {
    color: var(--warn);
  }
  .untried :global(.pack) {
    opacity: 0.38;
    filter: grayscale(0.7);
  }
</style>
