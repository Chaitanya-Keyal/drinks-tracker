<script lang="ts">
  import { Download, LogOut, Trash2, X } from '@lucide/svelte';
  import { store } from './store.svelte';
  import { csv, download } from './export';
  let dialog: HTMLDialogElement;
  let failed = $state('');
  let busy = $state(false);
  let ask = $state<'sign out' | 'delete'>('delete');
  const status = $derived(
    {
      saved: 'Everything is saved',
      saving: 'Saving…',
      offline: 'Offline. Saved on this phone',
      expired: 'Signed out. Sign in to keep saving',
    }[store.status],
  );
  async function run(action: () => Promise<void>) {
    busy = true;
    failed = '';
    try {
      await action();
    } catch {
      failed = 'That needs a connection. Try again.';
    }
    busy = false;
  }
  function signOut() {
    if (!store.unsent) return run(() => store.signOut());
    ask = 'sign out';
    dialog.showModal();
  }
</script>

<section class="panel">
  <h2>{store.user?.name}</h2>
  <p>{store.user?.email}<br />{status}</p>
  {#if failed}<p class="error" role="alert">{failed}</p>{/if}
  <div class="actions">
    {#if store.status === 'expired'}<button
        class="primary"
        onclick={() => run(() => store.signIn())}
      >
        Sign in again
      </button>{/if}
    <button class="filter" onclick={() => download('pulltab.csv', csv(store.entries), 'text/csv')}>
      <Download size={17} /> Export CSV
    </button>
    <button
      class="filter"
      onclick={() => download('pulltab.json', store.backup(), 'application/json')}
    >
      <Download size={17} /> Export everything
    </button>
    <button class="filter" disabled={busy} onclick={signOut}>
      <LogOut size={17} /> Sign out
    </button>
    <button
      class="filter danger"
      disabled={busy}
      onclick={() => {
        ask = 'delete';
        dialog.showModal();
      }}
    >
      <Trash2 size={17} /> Delete account
    </button>
  </div>
</section>
<dialog bind:this={dialog} aria-labelledby="ask" closedby="any">
  <div class="heading">
    <h2 id="ask">{ask === 'delete' ? 'Delete everything?' : 'Sign out anyway?'}</h2>
    <button class="icon" aria-label="Close" onclick={() => dialog.close()}><X /></button>
  </div>
  <p>
    {ask === 'delete'
      ? 'Your account and every logged drink will be gone for good.'
      : `${store.unsent} unsaved ${store.unsent === 1 ? 'change' : 'changes'} will be lost.`}
  </p>
  <button
    class="primary danger"
    disabled={busy}
    onclick={() => {
      dialog.close();
      run(() => (ask === 'delete' ? store.deleteAccount() : store.signOut()));
    }}
  >
    {ask === 'delete' ? 'Delete account' : 'Sign out'}
  </button>
</dialog>

<style>
  section {
    max-width: 680px;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .danger:not(.primary),
  .error {
    color: var(--high);
  }
  .primary.danger {
    width: 100%;
    background: var(--high);
  }
</style>
