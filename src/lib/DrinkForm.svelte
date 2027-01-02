<script lang="ts">
  import { untrack } from 'svelte';
  import type { Drink } from './drinks';
  import Pack from './Pack.svelte';
  // Every number starts empty and has to be filled in, so a drink never has unknown caffeine.
  let {
    initial = {},
    save,
    remove,
  }: {
    initial?: Partial<Drink>;
    save: (d: Omit<Drink, 'id'>) => void;
    remove?: () => void;
  } = $props();
  let d = $state(
    untrack(() => ({ colour: '#ed1226', pack: 'can', kind: 'Soda', ...initial }) as Partial<Drink>),
  );
  const colours = [
    '#ed1226',
    '#f2742b',
    '#f3c321',
    '#7aa926',
    '#009abb',
    '#2b4fa8',
    '#8e4bb0',
    '#ff90b0',
    '#d5d8dc',
    '#1d1a21',
  ];
  const packs = [
    ['can', 'Can'],
    ['bottle', 'Bottle'],
    ['carton', 'Carton'],
  ] as const;
  const kinds = ['Energy', 'Soda', 'Sparkling', 'Juice', 'Coffee', 'Other'] as const;
  function submit(e: SubmitEvent) {
    e.preventDefault();
    const { id: _, ...drink } = $state.snapshot(d) as Drink;
    // An emptied optional number comes back as null.
    save(
      Object.fromEntries(
        Object.entries(drink).filter(([, v]) => v !== null && v !== undefined && v !== ''),
      ) as Omit<Drink, 'id'>,
    );
  }
</script>

{#snippet figure(
  label: string,
  name: 'ml' | 'price' | 'caffeine' | 'sugar' | 'calories' | 'sodium',
  max: number,
  optional = false,
)}
  <label>
    {label}<input
      type="number"
      inputmode="decimal"
      required={!optional}
      min={name === 'ml' ? 1 : 0}
      {max}
      step="any"
      bind:value={d[name]}
    />
  </label>
{/snippet}
<form onsubmit={submit}>
  <div class="row top">
    <div class="stand"><Pack drink={{ id: 'new', ml: 330, ...d } as Drink} /></div>
    <div class="grow">
      <label>Brand<input required pattern=".*\S.*" maxlength="60" bind:value={d.brand} /></label>
      <label>Name<input required pattern=".*\S.*" maxlength="80" bind:value={d.name} /></label>
    </div>
  </div>
  <div class="grid">
    {@render figure('Size (ml)', 'ml', 5000)}
    {@render figure('Price (₹)', 'price', 99999)}
    {@render figure('Caffeine (mg)', 'caffeine', 2000)}
    {@render figure('Sugar (g)', 'sugar', 1000)}
  </div>
  <div class="segmented" role="group" aria-label="Pack">
    {#each packs as [value, label]}<button
        type="button"
        aria-pressed={d.pack === value}
        onclick={() => (d.pack = value)}
      >
        {label}
      </button>{/each}
  </div>
  <div class="chips" role="group" aria-label="Type">
    {#each kinds as k}<button
        type="button"
        class="filter"
        aria-pressed={d.kind === k}
        onclick={() => (d.kind = k)}
      >
        {k}
      </button>{/each}
  </div>
  <div class="colours" role="group" aria-label="Colour">
    {#each colours as c, i}<button
        type="button"
        aria-label="Colour {i + 1}"
        aria-pressed={d.colour === c}
        style:--c={c}
        onclick={() => (d.colour = c)}
      ></button>{/each}
  </div>
  <div class="grid">
    {@render figure('Calories', 'calories', 5000, true)}
    {@render figure('Sodium (mg)', 'sodium', 5000, true)}
  </div>
  <label>
    Ingredients<textarea rows="3" maxlength="2000" bind:value={d.ingredients}></textarea>
  </label>
  <div class="row">
    {#if remove}<button type="button" class="link" onclick={remove}>Delete drink</button>{/if}
    <button class="primary grow">Save drink</button>
  </div>
</form>

<style>
  form,
  .top .grow {
    display: grid;
    gap: 14px;
  }
  .stand {
    --size: 84px;
    display: grid;
    place-items: end center;
    flex: none;
    width: 104px;
    height: 150px;
    padding-bottom: 10px;
    border-radius: 18px;
    background:
      linear-gradient(transparent 82%, #54666e2b 91%, #9fb6bb66 94%, #f7ffff80 95%),
      radial-gradient(ellipse at 50% 0, #fff 8%, #e8f1f0 72%, #becdcd 115%);
  }
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .chips,
  .colours {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chips .filter {
    font-size: 14px;
    padding: 0 12px;
  }
  .chips [aria-pressed='true'] {
    background: var(--ink);
    border-color: var(--ink);
    color: var(--paper);
  }
  .colours button {
    width: 44px;
    border-radius: 50%;
    border: 5px solid var(--paper);
    background: var(--c);
    box-shadow: 0 0 0 1px var(--line);
  }
  .colours [aria-pressed='true'] {
    box-shadow: 0 0 0 2.5px var(--ink);
  }
</style>
