<script lang="ts">
  import { Pencil } from '@lucide/svelte';
  import { number, totals, type Drink } from './drinks';
  import { shortDate } from './insights';
  import Pack from './Pack.svelte';
  import Stars from './Stars.svelte';
  import { store } from './store.svelte';
  let { drink, log, edit }: { drink: Drink; log: () => void; edit?: () => void } = $props();
  // The list has the ingredients. An entry only keeps the figures.
  const d = $derived(store.drinks.find((o) => o.id === drink.id) ?? drink);
  const logged = $derived(store.entries.filter((e) => e.drink.id === d.id));
  const facts = $derived(
    [
      ['Caffeine', d.caffeine, 'mg', d.estimate ? 'estimate' : ''],
      ['Sugar', d.sugar, 'g', ''],
      ['Calories', d.calories, 'kcal', ''],
      ['Sodium', d.sodium, 'mg', ''],
    ].filter((f): f is [string, number, string, string] => f[1] !== undefined),
  );
</script>

<div class="stack info">
  <div class="row hero">
    <Pack drink={d} />
    <div class="grow">
      <h2>{d.name}</h2>
      <small>
        {d.brand} · {number(d.ml)} ml{d.origin ? ` · ${d.origin}` : ''}
      </small>
      <Stars value={store.ratings[d.id]} rate={(n) => store.rate(d, n)} />
    </div>
  </div>
  <dl>
    {#each facts as [name, value, unit, note]}<div>
        <dt>{name}{note ? ` (${note})` : ''}</dt>
        <dd>{number(value)} {unit}</dd>
      </div>{/each}
    {#if logged.length}
      <div>
        <dt>Logged</dt>
        <dd>{logged.length}×</dd>
      </div>
      <div>
        <dt>Spent</dt>
        <dd>₹{number(totals(logged).price)}</dd>
      </div>
      <div>
        <dt>Last had</dt>
        <dd>{shortDate(logged[0].date)}</dd>
      </div>
    {/if}
  </dl>
  {#if d.ingredients}<details>
      <summary>Ingredients</summary>
      <p>{d.ingredients}</p>
    </details>{/if}
  <div class="row">
    {#if edit}<button class="icon" aria-label="Edit drink" onclick={edit}>
        <Pencil size={20} />
      </button>{/if}
    <button class="primary grow" onclick={log}>Log drink</button>
  </div>
</div>

<style>
  .info {
    gap: 18px;
  }
  .hero {
    --size: 104px;
    gap: 22px;
    padding-left: 10px;
  }
  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
    gap: 16px 12px;
    margin: 0;
    border-top: 1px solid var(--line);
    padding-top: 16px;
  }
  dt {
    color: var(--sub);
    font-size: 13px;
    font-weight: 500;
  }
  dd {
    margin: 1px 0 0;
    font-size: 19px;
    font-weight: 750;
    letter-spacing: -0.03em;
  }
  summary {
    cursor: pointer;
    font-weight: 660;
    padding: 10px 0;
  }
  details {
    border-block: 1px solid var(--line);
  }
  details p {
    margin: 0 0 14px;
    font-size: 14px;
  }
</style>
