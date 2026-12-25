<script lang="ts">
  import { Search, Star, ChevronRight, Camera } from '@lucide/svelte';
  import { drinks, type Drink } from './demo';
  import Pack from './Pack.svelte';
  let {
    favourites,
    managing,
    pick,
    scan,
    recent,
    prices,
  }: {
    prices: Record<string, number>;
    favourites: Drink[];
    managing: boolean;
    pick: (d: Drink) => void;
    scan: () => void;
    recent: Drink[];
  } = $props();
  let query = $state('');
  const options = $derived(
    [...new Set([...recent.map((d) => d.id), ...drinks.map((d) => d.id)])]
      .map((id) => drinks.find((d) => d.id === id)!)
      .filter((d) =>
        `${d.brand} ${d.name} ${d.ml} ml`.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
</script>

<div class="row">
  <label class="search row">
    <Search size={20} /><input
      type="search"
      bind:value={query}
      placeholder="Search drinks or brands"
      aria-label="Search drinks or brands"
    />
  </label>
  {#if !managing}<button class="primary icon" aria-label="Photo preview" onclick={scan}>
      <Camera />
    </button>{/if}
</div>
<p>
  {managing
    ? 'Star a drink to keep it on your shelf.'
    : query
      ? 'Search results'
      : 'Recent drinks first'}
</p>
{#each options as d}
  <button
    class="item row"
    aria-pressed={managing ? favourites.some((f) => f.id === d.id) : undefined}
    onclick={() => pick(d)}
  >
    <Pack drink={d} /><span class="grow">{d.name}<small>{d.brand} · {d.ml} ml</small></span>
    {#if managing}<Star
        size={20}
        fill={favourites.some((f) => f.id === d.id) ? 'currentColor' : 'none'}
      />{:else}₹{prices[d.id] ?? d.price}<ChevronRight size={16} />{/if}
  </button>
{:else}<p>No matching drinks in this demo.</p>{/each}

<style>
  .search {
    flex: 1;
    background: var(--wash);
    padding-left: 14px;
    border-radius: 14px;
    gap: 0;
  }
  .search input {
    border: none;
    background: none;
  }

  button[aria-pressed='true'] :global(svg:last-child) {
    color: var(--accent);
  }
</style>
