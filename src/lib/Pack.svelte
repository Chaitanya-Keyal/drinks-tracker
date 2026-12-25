<script lang="ts">
  import type { Drink } from './demo';
  import { photos } from './photos';
  let { drink }: { drink: Drink } = $props();
  const id = $props.id();
  let failed = $state('');
  const photo = $derived(photos[drink.id]);
  // These two were shot from below, so the can narrows towards the lid.
  const tapered = $derived(drink.id === 'red' || drink.id === 'zero');
  // Height and width in mm. Every pack is drawn to this one scale, whatever its photo's
  // proportions. Cans use published sizes; the bottles are estimates.
  const [tall, wide] = $derived(
    drink.brand === 'Paper Boat'
      ? drink.ml > 400
        ? [240, 65]
        : [165, 54]
      : drink.ml >= 500
        ? [168, 66.5]
        : drink.ml >= 350
          ? [156.6, 58]
          : drink.ml >= 330
            ? [145.4, 58]
            : [135, 58],
  );
</script>

<span
  class={['pack', { bottle: drink.brand === 'Paper Boat' }]}
  aria-hidden="true"
  style:--tint={drink.colour}
  style:--tall={tall / 156.6}
  style:--wide={wide / 156.6}
>
  {#if photo && failed !== photo.src}
    <svg class={{ tapered }} viewBox={photo.box.join(' ')} preserveAspectRatio="none">
      <clipPath {id}><path d={photo.outline} /></clipPath>
      {#key photo.src}
        <image
          href={photo.src}
          width="1000"
          height="1000"
          clip-path="url(#{id})"
          onerror={() => (failed = photo.src)}
        />
      {/key}
    </svg>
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
  svg {
    display: block;
    height: var(--h);
    width: var(--w);
  }
  /* Tilt the lid forward to square up the sides; the shorter box offsets the added height. */
  .tapered {
    height: calc(var(--h) * 0.85);
    transform: perspective(var(--h)) rotateX(-11deg);
    transform-origin: bottom;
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
