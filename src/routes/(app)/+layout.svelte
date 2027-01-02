<script lang="ts">
  import { onMount, tick } from 'svelte';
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
    Check,
    ArrowLeft,
  } from '@lucide/svelte';
  import { day, type Entry, type Drink } from '#lib/drinks.ts';
  import { setShell } from '#lib/shell.ts';
  import { newId, store } from '#lib/store.svelte.ts';
  import DrinkForm from '#lib/DrinkForm.svelte';
  import Logo from '#lib/Logo.svelte';
  import SignIn from '#lib/SignIn.svelte';
  import Links from '#lib/Links.svelte';
  import Photo from '#lib/Photo.svelte';
  import Picker from '#lib/Picker.svelte';
  import DrinkInfo from '#lib/DrinkInfo.svelte';
  import EntryForm from '#lib/EntryForm.svelte';

  let { children } = $props();
  const pages = [
    { name: 'Today', path: '/', icon: Refrigerator },
    { name: 'History', path: '/history', icon: History },
    { name: 'Stats', path: '/stats', icon: ChartNoAxesColumn },
  ];
  const titles: Record<string, string> = {
    '/history': 'History',
    '/stats': 'Stats',
    '/recap': 'Recap',
    '/account': 'Account',
  };
  const path = $derived(route.url.pathname);
  let dark = $state(false);
  let today = $state(new Date());
  let problem = $state('');
  const entries = $derived(store.entries);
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
  const ready = $derived(store.mode === 'in');
  // Only said when something needs attention.
  const status = {
    saved: '',
    saving: '',
    offline: 'Offline',
    expired: 'Signed out',
    refused: 'Not saved',
  };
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
  setShell({
    get today() {
      return today;
    },
    open,
    details,
    info,
    quick,
  });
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
  let about = $state.raw<Drink>();
  // The drink as it is now. An entry only keeps the figures it was logged with.
  const shown = $derived(store.drinks.find((d) => d.id === about?.id) ?? about);
  function info(d: Drink) {
    about = d;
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
    const edits: Edits = [{ kind: 'drink', id: saved.id, data: saved }];
    if (editing.id) {
      // A new price replaces the one kept by "Use this price next time".
      if (saved.price !== editing.price && saved.id in store.prices)
        edits.push({ kind: 'price', id: saved.id, data: null });
      return update(edits, 'Drink updated');
    }
    if (editingCode) edits.push({ kind: 'barcode', id: editingCode, data: saved.id });
    store.change(edits);
    details(saved);
  }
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
    store.favour(list.some((f) => f.id === d.id) ? list.filter((f) => f.id !== d.id) : [...list, d]);
  }
</script>

<svelte:head>
  <title>{titles[path] ? `${titles[path]} · PullTab` : 'PullTab'}</title>
  <meta name="theme-color" content={dark ? '#202323' : '#ffffff'} />
</svelte:head>
<header>
  <div class="wrap row">
    <a class="brand row" href="/" aria-label="PullTab home"><Logo />PullTab</a>
    {#if ready}<nav aria-label="Main">
        {#each pages as p}<a
            href={p.path}
            aria-current={path === p.path || (path === '/recap' && p.path === '/stats')
              ? 'page'
              : undefined}
          >
            <p.icon size={19} />{p.name}
          </a>{/each}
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
  {#if store.mode === 'out'}
    <SignIn error={problem} />
    <Links />
  {:else if store.mode !== 'loading'}
    {@render children()}
    <footer class="heading">
      <span class="grow">{status[store.status]}</span>
      <a class="link" href="/account">Account</a>
      <Links />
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
