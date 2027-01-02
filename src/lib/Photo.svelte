<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { Camera, ChevronRight, Images, Plus } from '@lucide/svelte';
  import type { Drink } from './drinks';
  import { identify, readBarcode, shrink, type Found } from './photo';
  import { store } from './store.svelte';
  import Pack from './Pack.svelte';
  let {
    file,
    pick,
    create,
  }: {
    file?: File;
    pick: (d: Drink, barcode?: string) => void;
    create: (d: Partial<Drink>, barcode?: string) => void;
  } = $props();
  let preview = $state('');
  let busy = $state('');
  let problem = $state('');
  let found = $state.raw<Found>();
  let barcode: string | undefined;
  let camera: HTMLInputElement, gallery: HTMLInputElement;
  // Ignores the answer to a photo that has since been replaced.
  let latest = 0;
  const label = $derived(!!found && !found.matches.length);
  const matches = $derived(
    (found?.matches ?? []).flatMap((id) => store.drinks.find((d) => d.id === id) ?? []),
  );
  onMount(() => {
    if (untrack(() => file)) check(file!);
    return () => {
      latest = -1;
      URL.revokeObjectURL(preview);
    };
  });
  async function check(photo: File) {
    const turn = ++latest;
    const reading = label;
    URL.revokeObjectURL(preview);
    preview = URL.createObjectURL(photo);
    if (!reading) found = undefined;
    problem = '';
    busy = reading ? 'Reading the label…' : 'Looking…';
    try {
      const image = await createImageBitmap(photo).catch(() => {
        throw new Error('That photo couldn’t be opened.');
      });
      const code = await readBarcode(image);
      if (turn !== latest) return;
      // The label step is the same pack. Anything else starts again.
      barcode = code ?? (reading ? barcode : undefined);
      const drink = store.drinks.find((d) => d.id === store.barcodes[code ?? '']);
      if (drink) return pick(drink);
      const result = await identify(
        reading ? 'label' : 'pack',
        await shrink(image, reading ? 1600 : 1024),
      );
      if (turn !== latest) return;
      if (reading) create({ ...result.seen, ...found!.seen }, barcode);
      else found = result;
    } catch (error) {
      if (turn === latest) problem = (error as Error).message;
    } finally {
      if (turn === latest) busy = '';
    }
  }
  function chosen(e: Event & { currentTarget: HTMLInputElement }) {
    const photo = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (photo) check(photo);
  }
</script>

<input
  bind:this={camera}
  type="file"
  accept="image/*"
  capture="environment"
  hidden
  onchange={chosen}
/>
<input bind:this={gallery} type="file" accept="image/*" hidden onchange={chosen} />
{#if preview}<div class={['photo', { busy }]}><img src={preview} alt="Your drink" /></div>{/if}
<div role="status">
  {#if busy}<p>{busy}</p>
  {:else if problem}<p>{problem}</p>
  {:else if label}
    <h2>{[found?.seen.brand, found?.seen.name].filter(Boolean).join(' ') || 'New drink'}</h2>
    <p>Not in the list yet. Photograph the label to add it.</p>
  {/if}
</div>
{#if !busy}
  {#each matches as d (d.id)}<button class="row item" onclick={() => pick(d, barcode)}>
      <Pack drink={d} /><span class="grow">
        {d.name}<small>{d.brand} · {d.ml} ml</small>
      </span><ChevronRight size={16} />
    </button>{/each}
  <div class="actions">
    <button class={matches.length ? 'filter' : 'primary'} onclick={() => camera.click()}>
      <Camera size={19} />{label ? 'Photograph label' : preview ? 'Try again' : 'Take photo'}
    </button>
    <button class="filter" onclick={() => gallery.click()}><Images size={18} />Choose photo</button>
    {#if found}<button class="link" onclick={() => create(found!.seen, barcode)}>
        <Plus size={17} />New drink
      </button>{/if}
  </div>
{/if}

<style>
  .photo {
    position: relative;
    overflow: hidden;
    border-radius: 18px;
    margin-bottom: 12px;
  }
  img {
    display: block;
    width: 100%;
    height: 240px;
    object-fit: contain;
    background: var(--wash);
  }
  .busy::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(transparent 30%, #fff9 50%, transparent 70%);
    animation: scan 1.3s linear infinite;
  }
  @keyframes scan {
    from {
      translate: 0 -70%;
    }
    to {
      translate: 0 70%;
    }
  }
  p {
    margin: 4px 0 14px;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin-top: 14px;
  }
  .actions .primary {
    flex: 1 0 100%;
  }
  .filter,
  .primary {
    min-height: 46px;
  }
</style>
