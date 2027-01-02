<script lang="ts">
  import {
    CalendarDays,
    Check,
    ChevronDown,
    X,
    Search,
    ChartSpline,
    Trophy,
    GlassWater,
    Wallet,
    Zap,
    Box,
    ChevronRight,
  } from '@lucide/svelte';
  import { day, kindOf, number, totals, type Drink, type Entry } from './drinks';
  import { dayLevel, format, span, metrics, series, type Metric } from './insights';
  import { byHour, rhythm } from './patterns';
  import { periodName } from './recap';
  import Flavours from './Flavours.svelte';
  import Pack from './Pack.svelte';
  import Trend from './Trend.svelte';
  import Calendar from './Calendar.svelte';
  let {
    entries,
    today,
    limit,
    drinks: list,
    ratings,
    show,
  }: {
    entries: Entry[];
    today: Date;
    limit: number;
    drinks: Drink[];
    ratings: Record<string, number>;
    show: (d: Drink) => void;
  } = $props();
  // Includes drinks that were logged and later deleted from the list.
  const drinks = $derived([
    ...new Map([...entries.map((e) => e.drink), ...list].map((d) => [d.id, d])).values(),
  ]);
  let range = $state(30),
    choice = $state(''),
    start = $state(''),
    end = $state(''),
    search = $state('');
  let metric = $state<Metric>('count');
  let picker: HTMLDialogElement;
  let expanded = $state(false);
  const keys = Object.keys(metrics) as Metric[];
  const icons = { count: GlassWater, price: Wallet, caffeine: Zap, sugar: Box };
  const switches = keys.map((key) => ({ key, Icon: icons[key] }));
  const all = -1;
  const presets = [1, 7, 30, 90, 365, all];
  const names: Record<number, string> = { 1: 'Today', 365: '1Y', [all]: 'All' };
  const basis = { count: 'count', caffeine: 'caffeine', sugar: 'sugar', price: 'spend' };
  const kinds = $derived([...new Set(list.map((d) => kindOf(d) ?? 'Other'))]);
  const brands = $derived([...new Set(list.map((d) => d.brand))]);
  const until = $derived(range ? day(0, today) : end);
  const since = $derived(
    range === all
      ? entries.reduce((first, e) => (e.date < first ? e.date : first), day(0, today))
      : range
        ? day(1 - range, today)
        : start,
  );
  const product = $derived(drinks.find((d) => d.id === choice));
  const filtered = $derived(
    entries.filter(
      (e) =>
        e.date >= since &&
        e.date <= until &&
        (!choice || [e.drink.id, e.drink.brand, kindOf(e.drink) ?? 'Other'].includes(choice)),
    ),
  );
  const sums = $derived(totals(filtered));
  // A daily caffeine limit only means something for whole days of every drink.
  const days = $derived((Date.parse(until) - Date.parse(since)) / 86400000 + 1);
  const limited = $derived(metric === 'caffeine' && !choice && days > 1 && days <= 31);
  const points = $derived(
    series(filtered, since, until, metric).map((p) =>
      limited ? { ...p, level: dayLevel(p.value, limit) } : p,
    ),
  );
  const ranks = $derived(
    [...Map.groupBy(filtered, (e) => e.drink.id).values()]
      .map((group) => ({ d: group[0].drink, ...totals(group) }))
      .sort((a, b) => b[metric] - a[metric] || b.count - a.count),
  );
  const usual = $derived(rhythm(filtered, until));
  const options = $derived(
    drinks.filter((d) =>
      `${d.brand} ${d.name} ${d.ml} ml`.toLowerCase().includes(search.toLowerCase().trim()),
    ),
  );
  // The wall grows on request, so a long history doesn't render thousands of packs.
  let shown = $state(42);
  function pick(item: string) {
    choice = item;
    picker.close();
  }
</script>

<div class="stats stack">
  <div class="bar">
    <div class="heading title">
      <h1>Stats</h1>
      <button
        class="filter"
        aria-label="Drink or brand"
        onclick={() => {
          search = '';
          picker.showModal();
        }}
      >
        {product ? product.name + ' · ' + product.ml + ' ml' : choice || 'All drinks'}<ChevronDown
          size={17}
        />
      </button>
    </div>
    <div class="controls">
      <div class="segmented" role="group" aria-label="Period">
        {#each presets as n}<button
            aria-pressed={range === n}
            aria-label={n === 1 ? 'Today' : n === all ? 'All time' : `Last ${n} days`}
            onclick={() => (range = n)}
          >
            {names[n] ?? n + 'D'}
          </button>{/each}
        <button
          aria-label="Custom dates"
          aria-pressed={!range}
          onclick={() => {
            start ||= day(-29, today);
            end ||= day(0, today);
            range = 0;
          }}
        >
          <CalendarDays size={17} />
        </button>
      </div>
      {#if range}<small>{span(since, until)}</small>
      {:else}<div class="row dates">
          <Calendar label="From" bind:value={start} max={end} /><Calendar
            label="To"
            bind:value={end}
            min={start}
          />
        </div>{/if}
    </div>
  </div>
  <a class="recap row" href="/recap">
    <span class="grow">{periodName(day(0, today).slice(0, 7))} recap</span><ChevronRight />
  </a>
  <div class="split">
    <section class="panel trend">
      <div class="overview">
        <div>
          <div class="row headline">
            <ChartSpline size={22} />
            <h2>
              {metric === 'count'
                ? 'Drinks logged'
                : metric === 'price'
                  ? 'Total spent'
                  : metrics[metric] + ' intake'}
            </h2>
          </div>
          <strong>{format(sums[metric], metric)}</strong>
        </div>
        {#if ranks.length}
          <div class="podium" aria-hidden="true">
            {#each ranks.slice(0, 3) as row, i (row.d.id)}<span
                style:--offset={i === 0 ? 0 : i === 1 ? -1 : 1}
              >
                <Pack drink={row.d} />
              </span>{/each}
          </div>
        {/if}
      </div>
      <div class="measures">
        {#each switches as { key: k, Icon }}<button
            aria-pressed={k === metric}
            onclick={() => (metric = k)}
          >
            <span><Icon size={15} />{metrics[k]}</span><b>{format(sums[k], k)}</b>
          </button>{/each}
      </div>
      {#key metric + since + until + choice}<Trend
          {points}
          {metric}
          limit={limited ? limit : 0}
          title="{metrics[metric]} by {since === until ? 'hour' : 'period'}"
        />{/key}
    </section>
    <section class="panel rankings">
      <div class="heading">
        <h2><Trophy size={19} /> Top drinks</h2>
        <small>By {basis[metric]}</small>
      </div>
      {#each ranks.slice(0, expanded ? ranks.length : 6) as row, index (row.d.id)}
        <button
          class="rank row"
          onclick={() => (choice = choice === row.d.id ? '' : row.d.id)}
          aria-label="{row.d.name} {row.d.ml} ml, {format(row[metric], metric)}, {choice ===
          row.d.id
            ? 'clear filter'
            : 'filter'}"
        >
          <span class="place">{index + 1}</span><Pack drink={row.d} />
          <div class="grow">
            <div class="line"><b>{row.d.name}</b><b>{format(row[metric], metric)}</b></div>
            <small>{row.d.brand} · {row.d.ml} ml</small>
            <div class="rail">
              <div style:width="{(100 * row[metric]) / (ranks[0][metric] || 1)}%"></div>
            </div>
          </div>
        </button>
      {:else}<p>No drinks logged in this selection.</p>{/each}
      {#if ranks.length > 6}<button class="link" onclick={() => (expanded = !expanded)}>
          {expanded ? 'Show top six' : `See all ${ranks.length} drinks`}
        </button>{/if}
      {#if choice}<button class="link" onclick={() => (choice = '')}>Show all drinks</button>{/if}
    </section>
  </div>
  <div class="split">
    <section class="panel">
      <Flavours {entries} drinks={list} {ratings} {show} />
    </section>
    <section class="panel">
      <div class="heading"><h2>Time of day</h2></div>
      {#key since + until + choice}<Trend
          points={byHour(filtered)}
          metric="count"
          limit={0}
          title="Drinks by time of day"
        />{/key}
      {#if usual}<dl>
          <div>
            <dt>Days with one</dt>
            <dd>{usual.days} of {usual.of}</dd>
          </div>
          <div>
            <dt>Usually every</dt>
            <dd>
              {#if usual.every}{number(Number(usual.every.toFixed(1)))}
                {usual.every === 1 ? 'day' : 'days'}{:else}–{/if}
            </dd>
          </div>
          <div>
            <dt>Longest break</dt>
            <dd>{usual.longest} {usual.longest === 1 ? 'day' : 'days'}</dd>
          </div>
        </dl>{/if}
    </section>
  </div>
  {#if filtered.length}
    <section class="panel">
      <div class="heading">
        <h2>Your shelf</h2>
        <small>{sums.count} logged · {ranks.length} different packs</small>
      </div>
      <div
        class="wall"
        style:--room={filtered.slice(0, shown).some((e) => e.drink.ml >= 600) ? 1.58 : 1.16}
      >
        {#each filtered.slice(0, shown) as { drink, date }}<button
            title="{drink.name}, {date}"
            aria-label="Filter to {drink.name}, {drink.ml} ml"
            onclick={() => {
              choice = drink.id;
              window.scrollTo(0, 0);
            }}
          >
            <Pack {drink} />
          </button>{/each}
      </div>
      {#if filtered.length > shown}<button class="link more" onclick={() => (shown += 84)}>
          Show older drinks
        </button>{/if}
    </section>
  {/if}
</div>
<dialog aria-label="Filter drinks" bind:this={picker} closedby="any">
  <div class="heading">
    <h2>Filter drinks</h2>
    <button class="icon" aria-label="Close" onclick={() => picker.close()}><X /></button>
  </div>
  <label class="query row">
    <Search size={18} /><input
      type="search"
      placeholder="Search drinks or brands"
      aria-label="Search filter"
      bind:value={search}
    />
  </label>
  <div class="brands">
    {#each ['', ...kinds, ...brands] as b}<button
        class="filter"
        aria-pressed={choice === b}
        onclick={() => pick(b)}
      >
        {b || 'All drinks'}
      </button>{/each}
  </div>
  {#each options as d (d.id)}<button class="item row" onclick={() => pick(d.id)}>
      <Pack drink={d} /><span class="grow">
        {d.name}<small>{d.brand} · {d.ml} ml</small>
      </span>{#if choice === d.id}<Check />{/if}
    </button>{:else}<p>No matches</p>{/each}
</dialog>

<style>
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }
  .bar .title {
    gap: 24px;
    margin: 0;
  }
  .bar .controls {
    gap: 16px;
    flex-direction: row-reverse;
  }
  .overview {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    min-height: 140px;
    isolation: isolate;
  }
  .recap {
    font-weight: 660;
    text-decoration: none;
    background: var(--paper);
    color: var(--accent);
    border: 1px solid var(--line);
    border-radius: 18px;
    padding: 0 18px;
    min-height: 54px;
    font-size: 17px;
    letter-spacing: -0.03em;
    text-align: left;
  }
  dl {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin: 18px 0 0;
  }
  dt {
    color: var(--sub);
    font-size: 13px;
    font-weight: 500;
  }
  dd {
    margin: 1px 0 0;
    font-size: 18px;
    font-weight: 750;
    letter-spacing: -0.03em;
  }
  .podium {
    position: relative;
    --size: 102px;
    width: 212px;
    height: calc(var(--size) * 1.3);
    flex: none;
    display: grid;
    place-items: center;
    margin-right: 14px;
  }
  .podium::before {
    content: '';
    position: absolute;
    inset: 4% 0;
    border-radius: 60% 45% 56% 48%;
    background:
      repeating-radial-gradient(ellipse at 52% 50%, transparent 0 7px, #ffffff70 7px 9px), #ff9867;
    transform: rotate(-9deg);
  }
  .podium span {
    position: absolute;
    bottom: 3px;
    transform: translateX(calc(var(--size) * 0.39 * var(--offset)))
      rotate(calc(14deg * var(--offset)));
    filter: drop-shadow(0 4px 4px #2c170736);
  }
  .podium span:first-child {
    z-index: 1;
    transform: translateY(-3px) scale(1.12);
  }
  @media (max-width: 850px) {
    .bar .title {
      width: 100%;
      gap: 8px;
    }
    .bar .controls {
      width: 100%;
      flex-direction: row;
    }
  }
  @media (max-width: 620px) {
    .overview {
      min-height: 98px;
    }
    .podium {
      --size: 72px;
      width: 136px;
      margin-right: 0;
    }
    .overview h2 {
      font-size: 17px;
    }
    .overview .headline :global(svg) {
      display: none;
    }
    .overview strong {
      font-size: clamp(25px, 7.6vw, 38px);
    }
  }
  @media (max-width: 360px) {
    .podium {
      --size: 60px;
      width: 112px;
    }
  }
  .title,
  .controls,
  .line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .controls,
  .brands {
    flex-wrap: wrap;
  }
  .controls small {
    margin: 0;
  }
  .dates {
    gap: 5px;
  }
  .title button {
    max-width: 68%;
  }
  .split {
    display: grid;
    grid-template-columns: minmax(0, 1.55fr) minmax(340px, 1fr);
    gap: var(--space);
    align-items: stretch;
  }
  .trend {
    display: flex;
    flex-direction: column;
    background: linear-gradient(
      145deg,
      color-mix(in srgb, var(--chart) 10%, var(--paper)),
      var(--paper) 52%
    );
  }
  .headline {
    gap: 9px;
  }
  .headline :global(svg),
  h2 :global(svg) {
    color: var(--accent);
  }
  .trend strong {
    display: block;
    line-height: 1.1;
    font-size: clamp(48px, 5vw, 68px);
    letter-spacing: -0.07em;
    margin: 10px 0 20px;
    font-weight: 820;
  }
  .measures {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
  }
  .measures button {
    border: 1px solid var(--line);
    border-radius: 15px;
    padding: 11px 4px;
    flex-direction: column;
    gap: 5px;
    font-size: clamp(14px, 1.45vw, 19px);
    line-height: 1.2;
    letter-spacing: -0.035em;
  }
  .measures span {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--sub);
    font-size: 13px;
    letter-spacing: 0;
  }
  .measures button[aria-pressed='true'],
  .brands button[aria-pressed='true'] {
    background: var(--ink);
    color: var(--paper);
    border-color: var(--ink);
  }
  .measures button[aria-pressed='true'] span {
    color: inherit;
  }
  .brands {
    display: flex;
    gap: 6px;
    margin: 14px 0;
  }
  .brands .filter {
    padding: 0 11px;
    font-size: 14px;
  }
  .query {
    gap: 0;
    background: var(--wash);
    padding-left: 14px;
    border-radius: 14px;
  }
  .query input[type='search'] {
    background: none;
    border: none;
  }
  h2 {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .rank {
    width: 100%;
    text-align: left;
    gap: 12px;
    min-height: 76px;
    --size: 46px;
  }
  .rank:hover,
  .measures button:not([aria-pressed='true']):hover {
    background: var(--wash);
  }
  .rank:focus-visible .rail div,
  .rank:hover .rail div {
    filter: brightness(1.15);
  }
  .rank .line {
    font-size: 15px;
    letter-spacing: -0.02em;
  }
  .line b:last-child {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .place {
    width: 14px;
    color: var(--sub);
    font-size: 14px;
  }
  .rail {
    height: 6px;
    margin-top: 7px;
    background: var(--line);
    border-radius: 0 4px 4px 0;
  }
  .rail div {
    height: 100%;
    background: var(--chart);
    border-radius: inherit;
  }
  .rankings .heading {
    margin-bottom: 6px;
  }
  .wall {
    --size: 74px;
    --row: calc(var(--size) * var(--room));
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(50px, 1fr));
    grid-auto-rows: var(--row);
    gap: 15px 0;
    margin-top: 12px;
    padding-bottom: 3px;
    /* One full-width shelf under every row, even when the last row is short. */
    background: repeating-linear-gradient(
      transparent 0 var(--row),
      var(--line) 0 calc(var(--row) + 3px),
      transparent 0 calc(var(--row) + 15px)
    );
  }
  .wall button {
    align-items: end;
    transition: transform var(--speed);
  }
  .more {
    margin: 8px auto -8px;
    display: flex;
  }
  .wall button:hover {
    transform: translateY(-6px);
  }
  @media (max-width: 950px) {
    .split {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 620px) {
    .segmented,
    .dates {
      width: 100%;
    }
    .controls small {
      display: none;
    }
    .trend {
      padding: 16px 12px;
    }
    .measures {
      gap: 3px;
    }
    .measures button {
      font-size: 13px;
      padding: 10px 1px;
      overflow-wrap: anywhere;
      border-radius: 11px;
    }
    .measures span :global(svg) {
      display: none;
    }
    .trend strong {
      font-size: clamp(24px, 7.6vw, 38px);
      margin: 4px 0 0;
    }
    .rank {
      gap: 9px;
    }
    .title .filter {
      font-size: 14px;
    }
  }
  @media (max-width: 350px) {
    .measures {
      grid-template-columns: 1fr 1fr;
    }
  }
  @media (forced-colors: active) {
    .rail div {
      background: ButtonText;
    }
  }
</style>
