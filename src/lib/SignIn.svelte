<script lang="ts">
  import { drinks } from './drinks';
  import { store } from './store.svelte';
  import Pack from './Pack.svelte';
  let { error = '' }: { error?: string } = $props();
  let busy = $state(false);
  let failed = $state('');
  const message = $derived(
    failed ||
      (error === 'not_invited'
        ? 'That account isn’t on the invite list yet.'
        : error && 'Sign-in didn’t finish. Try again.'),
  );
  async function signIn() {
    busy = true;
    failed = '';
    try {
      const result = await store.signIn();
      if (result === 'not_invited') failed = 'That account isn’t on the invite list yet.';
      if (result) busy = false;
    } catch {
      failed = navigator.onLine ? 'Couldn’t reach Google. Try again.' : 'You’re offline.';
      busy = false;
    }
  }
  const shelf = ['white', 'red', 'lime', 'black', 'pink'].map((id) =>
    drinks.find((d) => d.id === id)!,
  );
</script>

<section>
  <div class="shelf">
    {#each shelf as d (d.id)}<Pack drink={d} />{/each}
  </div>
  <h1>Every drink, one tap</h1>
  <p>Caffeine, sugar and spend, tracked for you.</p>
  {#if message}<p class="error" role="alert">{message}</p>{/if}
  <button class="google" onclick={signIn} disabled={busy}>
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8a10 10 0 0 1-4.4 6.6v5.5h7.1c4.200-3.800 6.600-9.500 6.600-16.100z"
      />
      <path
        fill="#34A853"
        d="M24 46c5.900 0 10.900-2 14.500-5.400l-7.100-5.500c-2 1.300-4.500 2.100-7.400 2.100-5.700 0-10.500-3.900-12.300-9.100H4.300v5.700A22 22 0 0 0 24 46z"
      />
      <path
        fill="#FBBC05"
        d="M11.700 28.100a13.200 13.200 0 0 1 0-8.300v-5.700H4.300a22 22 0 0 0 0 19.700z"
      />
      <path
        fill="#EA4335"
        d="M24 10.700c3.200 0 6.100 1.100 8.400 3.300l6.300-6.300A22 22 0 0 0 4.300 14.100l7.400 5.700C13.500 14.600 18.300 10.700 24 10.700z"
      />
    </svg>
    Sign in with Google
  </button>
</section>

<style>
  section {
    display: grid;
    justify-items: center;
    text-align: center;
    max-width: 440px;
    margin: 0 auto;
  }
  .shelf {
    --size: clamp(76px, 23vw, 104px);
    width: 100%;
    display: flex;
    justify-content: center;
    align-items: end;
    gap: 6px;
    padding: 26px 10px 14px;
    margin-bottom: 30px;
    border-radius: var(--radius);
    background:
      linear-gradient(transparent 88%, #54666e2b 93%, #9fb6bb66 95%, #f7ffff80 96%),
      radial-gradient(ellipse at 50% 0, #fff 8%, #e8f1f0 72%, #becdcd 115%);
  }
  p {
    margin: 10px 0 24px;
  }
  .error {
    margin-top: -8px;
    color: var(--high);
    font-weight: 600;
  }
  .google {
    width: 100%;
    max-width: 320px;
    min-height: 50px;
    gap: 12px;
    border: 1px solid var(--line);
    border-radius: 28px;
    background: var(--paper);
    margin-bottom: 8px;
  }
  .google:hover {
    border-color: var(--sub);
  }
  .google:disabled {
    opacity: 0.6;
  }
</style>
