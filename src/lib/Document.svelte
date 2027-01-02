<script lang="ts">
  import type { Snippet } from 'svelte';
  import Links from './Links.svelte';
  import Logo from './Logo.svelte';
  let { title, updated, children }: { title: string; updated?: string; children: Snippet } =
    $props();
</script>

<svelte:head><title>{title} · PullTab</title></svelte:head>
<header>
  <div class="wrap row">
    <a class="brand row" href="/" aria-label="PullTab home"><Logo />PullTab</a>
  </div>
</header>
<main class="wrap stack">
  <h1>{title}</h1>
  <article class="panel">
    {@render children()}
    {#if updated}<small>Updated {updated}</small>{/if}
  </article>
  <footer class="heading"><Links /></footer>
</main>

<style>
  main {
    max-width: calc(680px + 2 * var(--gutter));
  }
  article :global {
    p {
      margin: 8px 0 0;
      max-width: 62ch;
    }
    h2:not(:first-child) {
      margin-top: 28px;
    }
    a {
      color: var(--accent);
      font-weight: 600;
      text-underline-offset: 3px;
    }
  }
  small {
    margin-top: 28px;
  }
</style>
