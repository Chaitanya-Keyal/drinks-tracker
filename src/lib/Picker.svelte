<script lang="ts">
  import { Search, Star, ChevronRight, Camera, Plus } from '@lucide/svelte';
  import type { Drink } from './drinks';
  import Pack from './Pack.svelte';
  let {
    favourites,
    managing,
    pick,
    scan,
    recent,
    prices,
    drinks,
    create,
  }: {
    drinks: Drink[];
    create: (name: string) => void;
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
      .flatMap((id) => drinks.find((d) => d.id === id) ?? [])
      .filter((d) =>
        `${d.brand} ${d.name} ${d.ml} ml`.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
</script>

<div class="row top">
  <label class="search row">
    <Search size={20} /><input
      type="search"
      bind:value={query}
      placeholder="Search drinks or brands"
      aria-label="Search drinks or brands"
    />
  </label>
  {#if !managing}<button class="primary icon" aria-label="Take a photo" onclick={scan}>
      <Camera />
    </button>{/if}
</div>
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
{:else}<p>No match</p>{/each}
{#if !managing}<button class="link new" onclick={() => create(query.trim())}>
    <Plus size={17} /> New drink
  </button>{/if}

<style>
  .top {
    margin-bottom: 10px;
  }
  .new {
    width: 100%;
    margin-top: 8px;
  }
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
