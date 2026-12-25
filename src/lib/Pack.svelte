<script lang="ts">
  import { asset } from '$app/paths';
  import type { Drink } from './drinks';
  let { drink }: { drink: Drink } = $props();
  // Transparent cut-outs named by drink id. A drink without one gets a plain coloured can.
  const src = $derived(asset(`packs/${drink.id}.webp` as Parameters<typeof asset>[0]));
  let missing = $state('');
  // Height and width in mm. Every pack is drawn to this one scale, whatever its photo's
  // proportions. Can heights are published ones; widths are the visible width in straight-on
  // photos, a touch under the nominal diameter. The bottles are estimates.
  const bottle = $derived(drink.pack ? drink.pack === 'bottle' : drink.brand === 'Paper Boat');
  const [tall, wide] = $derived(
    bottle
      ? drink.ml > 400
        ? [240, 65]
        : [165, 54]
      : drink.pack === 'carton'
        ? drink.ml > 500
          ? [195, 70]
          : [120, 48]
        : drink.ml >= 500
          ? [168, 65]
          : drink.ml >= 350
            ? [156.6, 56]
            : drink.ml >= 330
              ? [145.4, 55.5]
              : drink.ml >= 300
                ? [135, 55.5]
                : [133, 52],
  );
</script>

<span
  class={['pack', { bottle }]}
  aria-hidden="true"
  style:--tint={drink.colour}
  style:--tall={tall / 156.6}
  style:--wide={wide / 156.6}
>
  {#if missing !== src}
    <img {src} alt="" onerror={() => (missing = src)} />
  {:else}
    <span class="offline"></span>
  {/if}
</span>

<style>
  .pack {
    --h: calc(var(--size, 48px) * var(--tall));
    --w: calc(var(--size, 48px) * var(--wide));
    height: var(--h);
    min-width: calc(var(--size, 48px) * 0.43);
    display: grid;
    place-items: end center;
    flex: none;
    pointer-events: none;
    user-select: none;
    filter: drop-shadow(0 1px 1.5px #0004);
  }
  img {
    display: block;
    height: var(--h);
    width: var(--w);
  }
  .offline {
    width: var(--w);
    height: var(--h);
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
