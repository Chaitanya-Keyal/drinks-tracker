<script lang="ts">
  import '@fontsource-variable/dm-sans';
  import './system.css';
  import { onMount, tick } from 'svelte';
  import { browser } from '$app/env';
  import { goto } from '$app/navigation';
  import { page as route } from '$app/state';
  import {
    Plus,
    X,
    Moon,
    Sun,
    ChartNoAxesColumn,
    Refrigerator,
    History,
    ChevronRight,
    Check,
    ArrowLeft,
  } from '@lucide/svelte';
  import { day, number, totals, type Entry, type Drink } from '#lib/drinks.ts';
  import { newId, store } from '#lib/store.svelte.ts';
  import Account from '#lib/Account.svelte';
  import DrinkForm from '#lib/DrinkForm.svelte';
  import Logo from '#lib/Logo.svelte';
  import SignIn from '#lib/SignIn.svelte';
  import Pack from '#lib/Pack.svelte';
  import Totals from '#lib/Totals.svelte';
  import Shelf from '#lib/Shelf.svelte';
  import Stats from '#lib/Stats.svelte';
  import Week from '#lib/Week.svelte';
  import Caffeine from '#lib/Caffeine.svelte';
  import Calendar from '#lib/Calendar.svelte';
  import Privacy from '#lib/Privacy.svelte';
  import Photo from '#lib/Photo.svelte';
  import Picker from '#lib/Picker.svelte';
  import DrinkInfo from '#lib/DrinkInfo.svelte';
  import Recap from '#lib/Recap.svelte';
  import EntryForm from '#lib/EntryForm.svelte';

  const pages = [
    { name: 'Today', icon: Refrigerator },
    { name: 'History', icon: History },
    { name: 'Stats', icon: ChartNoAxesColumn },
  ];
  const others = ['Recap', 'Account', 'Privacy and credits', 'Design system'];
  // The page is in the address, so the phone's back button works.
  const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-');
  const page = $derived.by(() => {
    const hash = browser ? route.url.hash.slice(1) : '';
    return [...pages.map((p) => p.name), ...others].find((n) => slug(n) === hash) ?? 'Today';
  });
  let dark = $state(false);
  let today = $state(new Date());
  let problem = $state('');
  const entries = $derived(store.entries);
  let historyDate = $state('');
  let active = $state.raw<Entry>();
  let editing = $state.raw<Partial<Drink>>({});
  let editingCode: string | undefined;
  let photo = $state.raw<File>();
  let camera: HTMLInputElement;
  let dialog: HTMLDialogElement;
  let sheet = $state('');
  let toast: HTMLElement;
  let announcement = $state('');
  let undo = $state(() => {});
  let timeout: ReturnType<typeof setTimeout>;
  const current = $derived(entries.filter((e) => e.date === day(0, today)));
  const history = $derived(historyDate ? entries.filter((e) => e.date === historyDate) : entries);
  const groups = $derived.by(() => {
    const days = new Map<string, Entry[]>();
    for (const e of history) {
      if (!days.has(e.date)) days.set(e.date, []);
      days.get(e.date)!.push(e);
    }
    return [...days];
  });
  // Older days appear on request, so years of history open quickly.
  let shownDays = $state(30);
  const dateLabel = (date: Date) =>
    date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const ready = $derived(store.mode === 'in' || store.mode === 'demo');
  const footer = $derived(
    store.mode === 'demo'
      ? 'Sample data'
      : { saved: 'Saved', saving: 'Saving…', offline: 'Offline', expired: 'Signed out' }[
          store.status
        ],
  );
  onMount(() => {
    const saved = document.documentElement.dataset.theme;
    dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
    today = new Date();
    const query = new URLSearchParams(location.search);
    problem = query.get('error') ?? '';
    const wanted = query.get('open');
    store.start().then(() => {
      if (location.search) goto('/', { replaceState: true });
      if (store.mode === 'in' && wanted === 'add') open('Add drink');
      if (store.mode === 'in' && wanted === 'photo') open('Photo');
    });
    const timer = setInterval(() => {
      today = new Date();
      if (store.unsent) store.sync();
    }, 30000);
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      today = new Date();
      store.sync();
    };
    addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      clearTimeout(timeout);
      removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  });
  function navigate(next: string) {
    if (next === page) window.scrollTo(0, 0);
    else goto(next === 'Today' ? '/' : '/#' + slug(next)).then(() => window.scrollTo(0, 0));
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
    const { ingredients: _, ...drink } = d;
    return {
      id: newId(),
      drink,
      fraction: 1,
      price: store.prices[d.id] ?? d.price,
      date: day(0, now),
      time: now.toTimeString().slice(0, 5),
    };
  }
  function details(d: Drink, existing?: Entry) {
    active = existing ?? draft(d);
    open(existing ? 'Edit entry' : 'Log drink');
  }
  let shown = $state.raw<Drink>();
  function info(d: Drink) {
    shown = d;
    open('Drink details');
  }
  type Edits = Parameters<typeof store.change>[0];
  function update(edits: Edits, message: string) {
    const back = store.change(edits);
    dialog.close();
    announcement = message;
    undo = () => {
      back();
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
    const edits: Edits = [{ kind: 'entry', id: next.id, data: next }];
    if (usual) edits.push({ kind: 'price', id: next.drink.id, data: next.price });
    update(edits, sheet === 'Edit entry' ? 'Entry updated' : `${next.drink.name} logged`);
  }
  function create(initial: Partial<Drink>, barcode?: string) {
    editing = initial;
    editingCode = barcode;
    open(initial.id ? 'Edit drink' : 'New drink');
  }
  // A new drink goes straight on to being logged, which is why it was added.
  function saveDrink(drink: Omit<Drink, 'id'>) {
    const saved = { ...drink, id: editing.id ?? newId() };
    if (editing.id) return update([{ kind: 'drink', id: saved.id, data: saved }], 'Drink updated');
    const edits: Edits = [{ kind: 'drink', id: saved.id, data: saved }];
    if (editingCode) edits.push({ kind: 'barcode', id: editingCode, data: saved.id });
    store.change(edits);
    details(saved);
  }
  const favourite = (list: Drink[]) =>
    store.put(
      'favourites',
      'mine',
      list.map((d) => d.id),
    );
  async function quick(d: Drink, source: HTMLElement) {
    const entry = draft(d);
    update([{ kind: 'entry', id: entry.id, data: entry }], `${d.name} logged`);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    await tick();
    const dest = document.getElementById('entry-' + entry.id)?.querySelector('.pack');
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
    const list = store.favourites;
    favourite(list.some((f) => f.id === d.id) ? list.filter((f) => f.id !== d.id) : [...list, d]);
  }
</script>

<svelte:head>
  <title>Pulltab</title>
  <meta name="theme-color" content={dark ? '#202323' : '#ffffff'} />
</svelte:head>
{#snippet logRow(e: Entry)}
  <button class="row item" id="entry-{e.id}" onclick={() => details(e.drink, e)}>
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
        <Logo />Pulltab
      </button>{#if store.mode === 'demo'}<small>Demo</small>{/if}
    </div>
    {#if ready}<nav aria-label="Main">
        {#each pages as p}<button
            aria-current={page === p.name || (page === 'Recap' && p.name === 'Stats')
              ? 'page'
              : undefined}
            onclick={() => navigate(p.name)}
          >
            <p.icon size={19} />{p.name}
          </button>{/each}
      </nav>{:else}<span></span>{/if}
    <div class="row actions">
      <button
        class="icon"
        aria-label={dark ? 'Light mode' : 'Dark mode'}
        onclick={() => {
          dark = !dark;
          const theme = dark ? 'dark' : 'light';
          document.documentElement.dataset.theme = theme;
          localStorage.setItem('theme', theme);
        }}
      >
        {#if dark}<Sun size={21} />{:else}<Moon size={21} />{/if}
      </button>
      {#if ready}<button class="primary" onclick={() => open('Add drink')}>
          <Plus size={20} /> Add drink
        </button>{/if}
    </div>
  </div>
</header>
<main class="wrap stack">
  {#if store.mode === 'out' && page !== 'Privacy and credits'}
    <SignIn error={problem} demo={() => store.demo(today)} />
    <button class="link" onclick={() => navigate('Privacy and credits')}>
      Privacy and credits
    </button>
  {:else if store.mode !== 'loading'}
    {#if page !== 'Stats'}
      <div class="heading title">
        <h1>{page}</h1>
        {#if page === 'Today'}<span>{dateLabel(today)}</span>{:else if page === 'History'}
          <Calendar label="Filter history by date" bind:value={historyDate} clear />
        {/if}
      </div>
    {/if}
    {#if page === 'Today'}
      <Totals entries={current} limit={store.habits.limit} />
      <div class="layout">
        <Shelf
          favourites={store.favourites}
          log={quick}
          edit={(d) => details(d)}
          reorder={favourite}
          manage={() => open('Edit favourites')}
        />
        <div class="aside stack">
          <Caffeine
            {entries}
            now={today}
            habits={store.habits}
            change={(h) => store.put('habits', 'mine', h)}
          />
          <section>
            <div class="heading">
              <h2>Today’s log</h2>
              <button class="link" onclick={() => navigate('History')}>
                History <ChevronRight size={17} />
              </button>
            </div>
            <div class="panel log">
              {#each current as e (e.id)}{@render logRow(e)}{:else}<p>
                  Tap a favourite to log your first drink.
                </p>{/each}
            </div>
          </section>
        </div>
      </div>
    {:else if page === 'History'}
      <div class="timeline">
        <div class="stack">
          {#each groups.slice(0, shownDays) as [date, items] (date)}
            <section class="panel log history">
              <div class="heading">
                <h2>{dateLabel(new Date(date + 'T12:00'))}</h2>
                <small>
                  {items.length}
                  {items.length === 1 ? 'drink' : 'drinks'}, {number(totals(items).caffeine)} mg
                </small>
              </div>
              {#each items as e (e.id)}{@render logRow(e)}{/each}
            </section>
          {:else}<p>{historyDate ? 'No drinks on this date.' : 'Nothing logged yet.'}</p>{/each}
          {#if groups.length > shownDays}<button class="link" onclick={() => (shownDays += 60)}>
              Show older days
            </button>{/if}
        </div>
        <section class="panel weekly">
          <h2>Last 7 days</h2>
          <Week {entries} {today} bind:value={historyDate} />
        </section>
      </div>
    {:else if page === 'Stats'}
      <Stats
        {entries}
        drinks={store.drinks}
        {today}
        limit={store.habits.limit}
        ratings={store.ratings}
        show={info}
        recap={() => navigate('Recap')}
      />
    {:else if page === 'Recap'}
      <Recap {entries} {today} ratings={store.ratings} />
    {:else if page === 'Privacy and credits'}
      <Privacy />
    {:else if page === 'Account' && store.mode === 'in'}
      <Account />
    {:else}
      <section class="panel stack">
        <h2>Surface and type</h2>
        <div class="row tokens">
          {#each ['paper', 'wash', 'cold', 'ink', 'sub', 'accent', 'chart', 'ok', 'warn', 'high'] as token}<span>
              <i style:background="var(--{token})"></i>{token}
            </span>{/each}
        </div>
        <h1>DM Sans · 40</h1>
        <h2>Shelf heading · 22</h2>
        <div>Drink name · 16<small>Pack size · 13</small></div>
        <p>4 px spacing scale · 22 px panels · 44 px minimum controls · 160 ms press feedback</p>
      </section>
      <Totals entries={current} limit={store.habits.limit} />
      <div class="layout">
        <Shelf
          favourites={store.favourites}
          log={quick}
          edit={(d) => details(d)}
          reorder={favourite}
          manage={() => open('Edit favourites')}
        />
        <section class="panel stack">
          <h2>Components</h2>
          <div class="row">
            <button class="primary" onclick={() => open('Add drink')}>Add drink</button><button
              class="link"
              onclick={() => camera.click()}
            >
              Photo
            </button>
          </div>
          {#if current.length}{@render logRow(current[0])}{/if}
          <Week {entries} {today} />
        </section>
      </div>
    {/if}
    <footer class="heading">
      <span class="grow">{footer}</span>
      {#if store.mode === 'in'}<button class="link" onclick={() => navigate('Account')}>
          Account
        </button>{:else}<button class="link" onclick={() => (store.leaveDemo(), navigate('Today'))}>
          Sign in
        </button>{/if}
      <button class="link" onclick={() => navigate('Privacy and credits')}>
        Privacy and credits
      </button>
    </footer>
  {/if}
</main>
<input
  bind:this={camera}
  type="file"
  accept="image/*"
  capture="environment"
  hidden
  onchange={(e) => {
    photo = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (photo) open('Photo');
  }}
/>
<dialog
  bind:this={dialog}
  aria-labelledby="sheet-title"
  closedby="any"
  onclose={() => {
    sheet = '';
    photo = undefined;
  }}
>
  <div class="heading">
    <h1 id="sheet-title">{sheet}</h1>
    <button class="icon" aria-label="Close" onclick={() => dialog.close()}><X /></button>
  </div>
  {#if sheet === 'Edit favourites' || sheet === 'Add drink'}
    <Picker
      drinks={store.drinks}
      prices={store.prices}
      favourites={store.favourites}
      recent={entries.map((e) => e.drink)}
      managing={sheet === 'Edit favourites'}
      pick={sheet === 'Edit favourites' ? toggle : (d) => details(d)}
      scan={() => camera.click()}
      create={(name) => create(name ? { name } : {})}
    />
    {#if sheet === 'Edit favourites'}<div class="done">
        <button class="primary" onclick={() => dialog.close()}>Done</button>
      </div>{/if}
  {:else if sheet === 'Photo'}
    <Photo
      file={photo}
      pick={(d, code) => {
        if (code) store.put('barcode', code, d.id);
        details(d);
      }}
      {create}
    />
    <button class="link" onclick={() => open('Add drink')}>
      <ArrowLeft size={16} />Back to search
    </button>
  {:else if sheet === 'New drink' || sheet === 'Edit drink'}
    <DrinkForm
      initial={editing}
      save={saveDrink}
      remove={editing.id
        ? () => update([{ kind: 'drink', id: editing.id!, data: null }], 'Drink deleted')
        : undefined}
    />
  {:else if sheet === 'Drink details' && shown}
    <DrinkInfo
      drink={shown}
      log={() => details(shown!)}
      edit={store.own.some((o) => o.id === shown!.id) ? () => create(shown!) : undefined}
    />
  {:else if active && sheet}
    <EntryForm
      initial={active}
      {info}
      {save}
      editDrink={(d) => create(store.own.find((o) => o.id === d.id) ?? d)}
      remove={sheet === 'Edit entry'
        ? () => update([{ kind: 'entry', id: active!.id, data: null }], 'Entry deleted')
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
