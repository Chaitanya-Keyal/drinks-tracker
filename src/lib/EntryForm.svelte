<script lang="ts">
  import { untrack } from 'svelte';
  import { Info, Pencil, Trash2 } from '@lucide/svelte';
  import Calendar from './Calendar.svelte';
  import Clock from './Clock.svelte';
  import Pack from './Pack.svelte';
  import Stars from './Stars.svelte';
  import { store } from './store.svelte';
  import { number, type Entry, type Drink } from './drinks';
  let {
    initial,
    save,
    remove,
    editDrink,
    info,
  }: {
    initial: Entry;
    save: (e: Entry, usual: boolean) => void;
    remove?: () => void;
    editDrink?: (d: Drink) => void;
    info: (d: Drink) => void;
  } = $props();
  let entry = $state(untrack(() => ({ ...initial })));
  let usual = $state(false);
  const prices = $derived(store.prices);
  const sizes = $derived(
    store.drinks.filter((d) => d.name === initial.drink.name && d.brand === initial.drink.brand),
  );
  const changed = $derived(entry.price !== (prices[entry.drink.id] ?? entry.drink.price));
  function change(d: Drink) {
    entry.drink = d;
    entry.price = d.id === initial.drink.id ? initial.price : (prices[d.id] ?? d.price);
  }
</script>

<form
  onsubmit={(e) => {
    e.preventDefault();
    save($state.snapshot(entry), usual && changed);
  }}
>
  <div class="row hero">
    <div class="stand"><Pack drink={entry.drink} /></div>
    <div class="grow">
      <h2>{entry.drink.name}</h2>
      <small>{entry.drink.brand} · {number(entry.drink.ml * entry.fraction)} ml</small>
      <dl aria-live="polite">
        <div>
          <dt>Caffeine</dt>
          <dd>{number(entry.drink.caffeine * entry.fraction)} mg</dd>
        </div>
        <div>
          <dt>Sugar</dt>
          <dd>{number(entry.drink.sugar * entry.fraction)} g</dd>
        </div>
      </dl>
      <Stars value={store.ratings[entry.drink.id]} rate={(n) => store.rate(entry.drink, n)} />
    </div>
  </div>
  {#if sizes.length > 1}
    <div class="row">
      {#each sizes as d}<button
          type="button"
          class="choice"
          aria-pressed={entry.drink.id === d.id}
          onclick={() => change(d)}
        >
          {d.ml} ml{d.origin ? ` · ${d.origin}` : ''}
        </button>{/each}
    </div>
  {/if}
  <div class="segmented amounts" role="group" aria-label="Amount">
    {#each [0.25, 0.5, 0.75, 1] as amount, i}
      <button
        type="button"
        aria-pressed={entry.fraction === amount}
        onclick={() => (entry.fraction = amount)}
      >
        {['¼', '½', '¾', 'Full'][i]}
      </button>
    {/each}
  </div>
  <div class="row">
    <label>
      Price paid (₹)<input
        required
        type="number"
        min="0"
        max="99999"
        step="0.01"
        inputmode="decimal"
        bind:value={entry.price}
      />
    </label>
  </div>
  {#if changed}
    <label class="row">
      <input type="checkbox" bind:checked={usual} />Use this price next time
    </label>
  {/if}
  <div class="row">
    <div class="when">Date<Calendar label="Drink date" bind:value={entry.date} /></div>
    <label>
      Time<Clock bind:value={entry.time} />
    </label>
  </div>
  <div class="row">
    {#if editDrink && store.own.some((d) => d.id === entry.drink.id)}<button
        type="button"
        class="icon"
        aria-label="Edit drink"
        onclick={() => editDrink(entry.drink)}
      >
        <Pencil size={20} />
      </button>{/if}
    <button type="button" class="icon" aria-label="Drink details" onclick={() => info(entry.drink)}>
      <Info size={20} />
    </button>
    {#if remove}<button type="button" class="icon" aria-label="Delete entry" onclick={remove}>
        <Trash2 size={20} />
      </button>{/if}
    <button class="primary grow">{remove ? 'Save changes' : 'Log drink'}</button>
  </div>
</form>

<style>
  .hero {
    --size: 84px;
    gap: 18px;
  }
  .stand {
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
  dl {
    display: flex;
    gap: 22px;
    margin: 10px 0 4px;
  }
  dt {
    color: var(--sub);
    font-size: 13px;
    font-weight: 500;
  }
  dd {
    margin: 1px 0 0;
    font-size: 20px;
    font-weight: 750;
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
  }
  .amounts button:not(:last-child) {
    font-size: 21px;
  }
  .when {
    flex: 1;
    display: grid;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
  }
  form {
    display: grid;
    gap: 17px;
  }
  .when :global(.filter) {
    width: 100%;
    justify-content: start;
    min-height: 46px;
    border-radius: 12px;
    padding: 0 12px;
    font-size: 16px;
    font-weight: 500;
  }
  .choice,
  label {
    flex: 1;
  }
  .choice {
    font-size: 14px;
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 8px;
  }
  .choice[aria-pressed='true'] {
    color: var(--accent);
    border-color: currentColor;
    background: var(--wash);
  }
  .row label {
    min-width: 0;
  }
</style>
