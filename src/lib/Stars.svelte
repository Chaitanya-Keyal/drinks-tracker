<script lang="ts">
  import { Star } from '@lucide/svelte';
  let { value = 0, rate }: { value?: number; rate: (n: number | null) => void } = $props();
</script>

<div role="group" aria-label="Your rating">
  {#each [1, 2, 3, 4, 5] as n}<button
      type="button"
      aria-label="{n} {n === 1 ? 'star' : 'stars'}"
      aria-pressed={value === n}
      class={{ on: n <= value }}
      onclick={() => rate(value === n ? null : n)}
    >
      <Star size={21} fill={n <= value ? 'currentColor' : 'none'} />
    </button>{/each}
</div>

<style>
  div {
    display: flex;
    margin-left: -7px;
  }
  button {
    width: 36px;
    color: var(--sub);
  }
  .on {
    color: var(--warn);
  }
</style>
