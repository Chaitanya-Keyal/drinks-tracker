<script lang="ts">
  import '@fontsource-variable/dm-sans';
  import './system.css';
  import { onMount, tick } from 'svelte';
  import {
    Plus,
    X,
    Moon,
    Sun,
    ChartNoAxesColumn,
    Refrigerator,
    History,
    ChevronRight,
    Palette,
    Check,
    ArrowLeft,
  } from '@lucide/svelte';
  import { drinks, day, number, totals, demoEntries, type Entry, type Drink } from '#lib/demo.ts';
  import { photos } from '#lib/photos.ts';
  import Pack from '#lib/Pack.svelte';
  import Totals from '#lib/Totals.svelte';
  import Shelf from '#lib/Shelf.svelte';
  import Stats from '#lib/Stats.svelte';
  import Week from '#lib/Week.svelte';
  import Caffeine from '#lib/Caffeine.svelte';
  import Calendar from '#lib/Calendar.svelte';
  import Picker from '#lib/Picker.svelte';
  import EntryForm from '#lib/EntryForm.svelte';

  const pages = [
    { name: 'Today', icon: Refrigerator },
    { name: 'History', icon: History },
    { name: 'Stats', icon: ChartNoAxesColumn },
  ];
  let page = $state('Today');
  let dark = $state(false);
  let halfLife = $state(5);
  let today = $state(new Date());
  let entries = $state.raw<Entry[]>([]);
  let favourites = $state.raw(drinks.slice(0, 7));
  let prices = $state<Record<string, number>>({});
  let historyDate = $state('');
  let active = $state.raw<Entry>();
  let dialog: HTMLDialogElement;
  let sheet = $state('');
  let toast: HTMLElement;
  let announcement = $state('');
  let undo = $state(() => {});
  let timeout: ReturnType<typeof setTimeout>;
  const sorted = $derived(
    [...entries].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
  );
  const current = $derived(sorted.filter((e) => e.date === day(0, today)));
  const history = $derived(historyDate ? sorted.filter((e) => e.date === historyDate) : sorted);
  const groups = $derived.by(() => {
    const days = new Map<string, Entry[]>();
    for (const e of history) {
      if (!days.has(e.date)) days.set(e.date, []);
      days.get(e.date)!.push(e);
    }
    return [...days];
  });
  const dateLabel = (date: Date) =>
    date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  onMount(() => {
    dark = matchMedia('(prefers-color-scheme:dark)').matches;
    today = new Date();
    entries = demoEntries(today);
    const timer = setInterval(() => (today = new Date()), 30000);
    return () => {
      clearInterval(timer);
      clearTimeout(timeout);
    };
  });
  function navigate(next: string) {
    page = next;
    window.scrollTo(0, 0);
  }
  async function open(title: string) {
    toast.hidePopover?.();
    sheet = title;
    await tick();
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector<HTMLButtonElement>('.heading button')?.focus();
    dialog.scrollTop = 0;
  }
  function draft(d: Drink): Entry {
    const now = new Date();
    today = now;
    return {
      drink: d,
      fraction: 1,
      price: prices[d.id] ?? d.price,
      date: day(0, now),
      time: now.toTimeString().slice(0, 5),
    };
  }
  function details(d: Drink, existing?: Entry) {
    active = existing ?? draft(d);
    open(existing ? 'Edit entry' : 'Log drink');
  }
  // The sheet opens under a finger that's still down. Until just after it lifts, the release
  // must not press or close anything, and the press must not select text.
  function held(d: Drink) {
    const lifted = new AbortController();
    const listen = { signal: lifted.signal, capture: true, passive: false };
    const settle = () =>
      setTimeout(() => {
        lifted.abort();
        dialog.setAttribute('closedby', 'any');
      }, 60);
    const block = (e: Event) => e.preventDefault();
    dialog.setAttribute('closedby', 'closerequest');
    window.addEventListener('pointerup', settle, listen);
    window.addEventListener('pointercancel', settle, listen);
    window.addEventListener('touchend', block, listen);
    window.addEventListener('contextmenu', block, listen);
    details(d);
  }
  function update(result: Entry[], message: string) {
    const previousPrices = { ...prices };
    const previous = entries;
    entries = result;
    dialog.close();
    announcement = message;
    undo = () => {
      entries = previous;
      prices = previousPrices;
      toast.hidePopover();
      announcement = 'Change undone';
    };
    toast.showPopover?.();
    clearTimeout(timeout);
    function dismiss() {
      if (toast.matches(':focus-within')) timeout = setTimeout(dismiss, 1000);
      else toast.hidePopover?.();
    }
    timeout = setTimeout(dismiss, 5000);
  }
  function save(next: Entry, usual: boolean) {
    today = new Date();
    if (sheet === 'Edit entry')
      update(
        entries.map((e) => (e === active ? next : e)),
        'Entry updated',
      );
    else update([next, ...entries], `${next.drink.name} logged`);
    if (usual) prices[next.drink.id] = next.price;
  }
  async function quick(d: Drink, source: HTMLElement) {
    const entry = draft(d);
    update([entry, ...entries], `${d.name} logged`);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    await tick();
    const dest = document.getElementById('today-' + current.indexOf(entry))?.querySelector('.pack');
    const start = source.querySelector('.pack')?.getBoundingClientRect();
    if (!start || !dest) return;
    const end = dest.getBoundingClientRect();
    if (end.top < window.innerHeight)
      dest.animate(
        [
          { transform: `translate(${start.x - end.x}px,${start.y - end.y}px) scale(1.6)` },
          { transform: 'none' },
        ],
        { duration: 360, easing: 'ease-out' },
      );
  }
  function toggle(d: Drink) {
    favourites = favourites.includes(d) ? favourites.filter((f) => f !== d) : [...favourites, d];
  }
</script>

<svelte:head><title>Pulltab · Drinks tracker preview</title></svelte:head>
{#snippet logRow(e: Entry, index: number)}
  <button class="row item" id="today-{index}" onclick={() => details(e.drink, e)}>
    <Pack drink={e.drink} />
    <span class="grow">
      {e.drink.name}<small>
        {number(e.drink.ml * e.fraction)} ml · {number(e.drink.caffeine * e.fraction)} mg caffeine
      </small>
    </span>
    <span class="time">₹{number(e.price)}<small>{e.time}</small></span>
    <ChevronRight size={16} />
  </button>
{/snippet}
<header>
  <div class="wrap row">
    <div class="row wordmark">
      <button class="brand row" onclick={() => navigate('Today')} aria-label="Pulltab home">
        <svg width="38" height="42" viewBox="0 0 38 42" aria-hidden="true">
          <path
            fill="currentColor"
            fill-rule="evenodd"
            transform="rotate(27 19 21)"
            d="M7 13A12 12 0 0 1 31 13V31Q31 40 22 40H16Q7 40 7 31Z M12 13A7 7 0 1 1 26 13V16Q26 19 23 19H15Q12 19 12 16Z M12 32Q19 27 26 32V34H12Z"
          />
          <circle cx="17" cy="25" r="3" fill="var(--paper)" />
        </svg>Pulltab
      </button><small>Demo</small>
    </div>
    <nav aria-label="Main">
      {#each pages as p}<button
          aria-current={page === p.name ? 'page' : undefined}
          onclick={() => navigate(p.name)}
        >
          <p.icon size={19} />{p.name}
        </button>{/each}
    </nav>
    <div class="row actions">
      <button
        class="icon"
        aria-label={dark ? 'Light mode' : 'Dark mode'}
        onclick={() => {
          dark = !dark;
          document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        }}
      >
        {#if dark}<Sun size={21} />{:else}<Moon size={21} />{/if}
      </button>
      <button class="primary" onclick={() => open('Add drink')}>
        <Plus size={20} /> Add drink
      </button>
    </div>
  </div>
</header>
<main class="wrap stack">
  {#if page !== 'Stats'}
    <div class="heading title">
      <h1>{page}</h1>
      {#if page === 'Today'}<span>{dateLabel(today)}</span>{:else if page === 'History'}
        <Calendar label="Filter history by date" bind:value={historyDate} clear />
      {/if}
    </div>
  {/if}
  {#if page === 'Today'}
    <Totals entries={current} />
    <div class="layout">
      <Shelf {favourites} log={quick} edit={held} manage={() => open('Edit favourites')} />
      <div class="aside stack">
        <Caffeine {entries} now={today} bind:halfLife />
        <section>
          <div class="heading">
            <h2>Today’s log</h2>
            <button class="link" onclick={() => navigate('History')}>
              History <ChevronRight size={17} />
            </button>
          </div>
          <div class="panel log">
            {#each current as e, i (e)}{@render logRow(e, i)}{:else}<p>
                Tap a favourite to log your first drink.
              </p>{/each}
          </div>
        </section>
      </div>
    </div>
  {:else if page === 'History'}
    <div class="timeline">
      <div class="stack">
        {#each groups as [date, items]}
          <section class="panel log history">
            <div class="heading">
              <h2>{dateLabel(new Date(date + 'T12:00'))}</h2>
              <small>
                {items.length}
                {items.length === 1 ? 'drink' : 'drinks'}, {number(totals(items).caffeine)} mg
              </small>
            </div>
            {#each items as e (e)}{@render logRow(e, history.indexOf(e))}{/each}
          </section>
        {:else}<p>No drinks on this date.</p>{/each}
      </div>
      <section class="panel weekly">
        <h2>Last 7 days</h2>
        <Week {entries} {today} bind:value={historyDate} />
      </section>
    </div>
  {:else if page === 'Stats'}
    <Stats {entries} {today} />
  {:else}
    <section class="panel stack">
      <h2>Surface and type</h2>
      <div class="row tokens">
        {#each ['paper', 'wash', 'cold', 'ink', 'sub', 'accent', 'chart', 'mint'] as token}<span>
            <i style:background="var(--{token})"></i>{token}
          </span>{/each}
      </div>
      <h1>DM Sans · 40</h1>
      <h2>Shelf heading · 22</h2>
      <div>Drink name · 16<small>Pack size · 13</small></div>
      <p>4 px spacing scale · 22 px panels · 44 px minimum controls · 160 ms press feedback</p>
    </section>
    <Totals entries={current} />
    <div class="layout">
      <Shelf {favourites} log={quick} edit={held} manage={() => open('Edit favourites')} />
      <section class="panel stack">
        <h2>Components</h2>
        <div class="row">
          <button class="primary" onclick={() => open('Add drink')}>Add drink</button><button
            class="link"
            onclick={() => open('Photo preview')}
          >
            Photo preview
          </button>
        </div>
        {#if current.length}{@render logRow(current[0], 0)}{/if}
        <Week {entries} {today} />
      </section>
    </div>
  {/if}
  <footer class="heading">
    <span class="grow">Preview with sample data. It resets on reload.</span>
    <button class="link" onclick={() => open('Image credits')}>Image credits</button><button
      class="link"
      onclick={() => navigate(page === 'Design system' ? 'Today' : 'Design system')}
    >
      <Palette size={16} />{page === 'Design system' ? 'Today' : 'Design system'}
    </button>
  </footer>
</main>
<dialog
  bind:this={dialog}
  aria-labelledby="sheet-title"
  closedby="any"
  onclose={() => (sheet = '')}
>
  <div class="heading">
    <h1 id="sheet-title">{sheet}</h1>
    <button class="icon" aria-label="Close" onclick={() => dialog.close()}><X /></button>
  </div>
  {#if sheet === 'Image credits'}
    <p>
      Pack photos are linked from Blinkit and Flipkart for identification. Packaging can vary by
      market and size. Green Apple shows the larger bottle. Names and images belong to their
      respective owners.
    </p>
    {#each drinks as drink}
      <a class="item row" href={photos[drink.id].source} rel="noreferrer" target="_blank">
        <Pack {drink} />{drink.brand} · {drink.name} · {drink.ml} ml
      </a>
    {/each}
  {:else if sheet === 'Edit favourites' || sheet === 'Add drink'}
    <Picker
      {prices}
      {favourites}
      recent={sorted.map((e) => e.drink)}
      managing={sheet === 'Edit favourites'}
      pick={sheet === 'Edit favourites' ? toggle : (d) => details(d)}
      scan={() => open('Photo preview')}
    />
    {#if sheet === 'Edit favourites'}<div class="done">
        <button class="primary" onclick={() => dialog.close()}>Done</button>
      </div>{/if}
  {:else if sheet === 'Photo preview'}
    <p>Example match only. Camera recognition isn’t connected in this preview.</p>
    {#each [drinks[0], drinks[8], drinks[4]] as d}<button
        class="row item"
        onclick={() => details(d)}
      >
        <Pack drink={d} /><span>{d.name}<small>{d.ml} ml · {d.caffeine} mg caffeine</small></span>
      </button>{/each}
    <button class="link" onclick={() => open('Add drink')}>
      <ArrowLeft size={16} />Back to search
    </button>
  {:else if active && sheet}
    <EntryForm
      initial={active}
      {save}
      {prices}
      remove={sheet === 'Edit entry'
        ? () =>
            update(
              entries.filter((e) => e !== active),
              'Entry deleted',
            )
        : undefined}
    />
  {/if}
</dialog>
<div class="sr" role="status">{announcement}</div>
<section aria-label="Notifications" class="toast" popover="manual" bind:this={toast}>
  <Check size={19} /><span class="grow">{announcement}</span><button onclick={undo}>
    Undo
  </button><button aria-label="Dismiss" class="icon" onclick={() => toast.hidePopover()}>
    <X size={17} />
  </button>
</section>
