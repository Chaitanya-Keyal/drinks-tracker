<script lang="ts">
  import type { Drink } from './demo';
  import { photos } from './photos';
  let { drink, lazy = false }: { drink: Drink; lazy?: boolean } = $props();
  let failed = $state('');
  const photo = $derived(photos[drink.id]);
</script>

<span
  class={['pack', { bottle: drink.brand === 'Paper Boat', short: drink.ml <= 300 }]}
  aria-hidden="true"
  style:--tint={drink.colour}
>
  {#if photo && failed !== photo.src}
    {#key photo.src}
      <img
        src={photo.src}
        alt=""
        loading={lazy ? 'lazy' : 'eager'}
        referrerpolicy="no-referrer"
        draggable="false"
        onerror={() => (failed = photo.src)}
      />
    {/key}
  {:else}
    <span class="offline"></span>
  {/if}
</span>

<style>
  .pack {
    --h: var(--size, 48px);
    height: var(--h);
    width: calc(var(--size, 48px) * 0.5);
    display: grid;
    place-items: center;
    position: relative;
    flex: none;
    pointer-events: none;
    filter: drop-shadow(1px 3px 2px #0002);
  }
  .bottle {
    --h: calc(var(--size, 48px) * 1.13);
  }
  .short {
    --h: calc(var(--size, 48px) * 0.88);
  }
  img {
    width: 100%;
    height: 100%;
    position: absolute;
    inset: 0;
    object-fit: cover;
    object-position: center;
    clip-path: inset(0 round 10%);
    user-select: none;
  }
  .offline {
    width: 84%;
    height: 98%;
    border-radius: 16% / 8%;
    background:
      linear-gradient(90deg, #0004, transparent 7%, #fff6 25%, transparent 48%, #0003 92%, #fff3),
      var(--tint);
    border-block: calc(var(--h) * 0.035) solid #b6bdbc;
    display: grid;
    place-items: center;
  }
  .offline::after {
    content: '';
    width: 50%;
    aspect-ratio: 2/3;
    border-radius: 50%;
    border: calc(var(--h) * 0.035) solid white;
    transform: rotate(25deg);
    box-shadow: 0 0 1px #0004;
  }
  .bottle .offline {
    clip-path: polygon(25% 0, 75% 0, 75% 19%, 100% 32%, 100% 100%, 0 100%, 0 32%, 25% 19%);
  }
</style>
