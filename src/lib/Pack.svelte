<script lang="ts" module>
  import { SvelteSet } from 'svelte/reactivity';
  // Shared by every pack, so a missing photo is only tried once.
  const dead = new SvelteSet<string>();
</script>

<script lang="ts">
  import { asset } from '$app/paths';
  import type { Drink } from './demo';
  import { photos } from './photos';
  let { drink }: { drink: Drink } = $props();
  const id = $props.id();
  let loaded = $state('');
  const photo = $derived(photos[drink.id]);
  // Our saved copy, then the shop's link, then a plain coloured can.
  const src = $derived(
    photo &&
      [asset(`packs/${photo.file}` as Parameters<typeof asset>[0]), photo.src].find(
        (url) => !dead.has(url),
      ),
  );
  // Read from the element: by the time an event arrives, `src` may have moved on.
  const address = (image: Element) => (image as SVGImageElement).href.baseVal;
  // The page is prerendered, so a photo can load or fail before the events are listened for.
  function arrived(image: SVGImageElement & { decode?: () => Promise<void> }) {
    const url = address(image);
    image.decode?.().then(
      () => (loaded = url),
      () => image.isConnected && address(image) === url && dead.add(url),
    );
  }
  // Height and width in mm. Every pack is drawn to this one scale, whatever its photo's
  // proportions. Can heights are published ones; widths are the visible width in straight-on
  // photos, a touch under the nominal diameter. The bottles are estimates.
  const [tall, wide] = $derived(
    drink.brand === 'Paper Boat'
      ? drink.ml > 400
        ? [240, 65]
        : [165, 54]
      : drink.ml >= 500
        ? [168, 65]
        : drink.ml >= 350
          ? [156.6, 56]
          : drink.ml >= 330
            ? [145.4, 55.5]
            : [135, 55.5],
  );
</script>

<span
  class={['pack', { bottle: drink.brand === 'Paper Boat' }]}
  aria-hidden="true"
  style:--tint={drink.colour}
  style:--tall={tall / 156.6}
  style:--wide={wide / 156.6}
>
  {#if photo && src}
    <svg viewBox={photo.box.join(' ')} preserveAspectRatio="none">
      <clipPath {id}><path d={photo.outline} /></clipPath>
      {#key src}
        {#if loaded !== src}<path class="loading" d={photo.outline} />{/if}
        <image
          href={src}
          width={photo.size[0]}
          height={photo.size[1]}
          class={{ flat: photo.flat }}
          style:filter={photo.grade}
          clip-path="url(#{id})"
          {@attach arrived}
          onload={(e) => (loaded = address(e.currentTarget))}
          onerror={(e) => dead.add(address(e.currentTarget))}
        />
        {#if photo.patch && loaded === src}
          <clipPath id="{id}-patch">
            <ellipse
              cx={photo.patch.area[0]}
              cy={photo.patch.area[1]}
              rx={photo.patch.area[2]}
              ry={photo.patch.area[3]}
            />
          </clipPath>
          <g clip-path="url(#{id})">
            <g clip-path="url(#{id}-patch)">
              <image
                href={src}
                y={-photo.patch.below}
                width={photo.size[0]}
                height={photo.size[1]}
                style:filter={photo.grade}
              />
            </g>
          </g>
        {/if}
      {/key}
      {#if photo.flat && loaded === src}
        <linearGradient id="{id}-round">
          <stop offset="0" stop-color="#000" stop-opacity=".58" />
          <stop offset=".045" stop-color="#000" stop-opacity=".34" />
          <stop offset=".14" stop-color="#000" stop-opacity=".1" />
          <stop offset=".2" stop-color="#fff" stop-opacity=".12" />
          <stop offset=".27" stop-color="#fff" stop-opacity=".34" />
          <stop offset=".34" stop-color="#fff" stop-opacity=".06" />
          <stop offset=".6" stop-color="#000" stop-opacity="0" />
          <stop offset=".84" stop-color="#000" stop-opacity=".2" />
          <stop offset=".93" stop-color="#000" stop-opacity=".34" />
          <stop offset=".965" stop-color="#fff" stop-opacity=".1" />
          <stop offset="1" stop-color="#000" stop-opacity=".55" />
        </linearGradient>
        <path d={photo.outline} fill="url(#{id}-round)" />
      {/if}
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
  /* Some listings use evenly lit renders; give those the depth the real photos have. */
  .flat {
    filter: contrast(1.14) saturate(1.05);
  }
  .loading {
    fill: color-mix(in srgb, var(--tint) 55%, var(--line));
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
