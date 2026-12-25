<script lang="ts">
  import { untrack } from 'svelte';
  import { ChevronLeft, ChevronRight, Download, Share2 } from '@lucide/svelte';
  import { day, type Entry } from './drinks';
  import { download } from './export';
  import { bounds, isYear, periodName, recap, shift } from './recap';
  import { cardDrinks, cards, HEIGHT, loadPacks, WIDTH, type Card } from './cards';
  let {
    entries,
    today,
    ratings,
  }: { entries: Entry[]; today: Date; ratings: Record<string, number> } = $props();
  let period = $state(untrack(() => day(0, today).slice(0, 7)));
  const now = $derived(day(0, today));
  const first = $derived(entries.at(-1)?.date ?? now);
  const summary = $derived(recap(entries, period, today, ratings));
  const list = $derived(summary ? cards(summary, period) : []);
  const packs = $derived(summary && loadPacks(cardDrinks(summary)));
  const title = $derived(isYear(period) ? period : `${periodName(period)} ${period.slice(0, 4)}`);
  // Sharing pictures works on phones. Elsewhere they download.
  const shares = !!navigator.canShare?.({
    files: [new File([''], 'a.png', { type: 'image/png' })],
  });

  const paint = (card: Card) => (canvas: HTMLCanvasElement) => {
    let current = true;
    packs?.then((images) => current && card.draw(canvas.getContext('2d')!, images));
    return () => (current = false);
  };
  async function share(card: Card, event: MouseEvent & { currentTarget: HTMLElement }) {
    const canvas = event.currentTarget.closest('figure')!.querySelector('canvas')!;
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    if (!blob) return;
    const name = `pulltab-${period}-${card.name.toLowerCase().replaceAll(' ', '-')}.png`;
    if (!shares) return download(name, blob, 'image/png');
    // Rejects when the person closes the share sheet, which is fine.
    await navigator
      .share({ files: [new File([blob], name, { type: 'image/png' })] })
      .catch(() => {});
  }
</script>

<div class="row controls">
  <div class="segmented" role="group" aria-label="Recap for">
    <button aria-pressed={!isYear(period)} onclick={() => (period = now.slice(0, 7))}>Month</button>
    <button aria-pressed={isYear(period)} onclick={() => (period = now.slice(0, 4))}>Year</button>
  </div>
  <div class="row when">
    <button
      class="icon"
      aria-label="Earlier"
      disabled={bounds(period)[0] <= first}
      onclick={() => (period = shift(period, -1))}
    >
      <ChevronLeft />
    </button>
    <b aria-live="polite">{title}</b>
    <button
      class="icon"
      aria-label="Later"
      disabled={bounds(period)[1] >= now}
      onclick={() => (period = shift(period, 1))}
    >
      <ChevronRight />
    </button>
  </div>
</div>
{#if list.length}
  {#key period}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboards scroll it) -->
    <div class="cards" role="group" aria-label="Recap cards" tabindex="0">
      {#each list as card (card.name)}
        <figure aria-label={card.text}>
          <canvas width={WIDTH} height={HEIGHT} {@attach paint(card)}>{card.text}</canvas>
          <button class="filter" aria-label="Share {card.name}" onclick={(e) => share(card, e)}>
            {#if shares}<Share2 size={17} />Share{:else}<Download size={17} />Save{/if}
          </button>
        </figure>
      {/each}
    </div>
  {/key}
{:else}<p>No drinks logged in {title}.</p>{/if}

<style>
  .controls {
    justify-content: space-between;
    flex-wrap: wrap;
  }
  .segmented button {
    padding-inline: 18px;
  }
  .when {
    gap: 4px;
  }
  .when b {
    min-width: 136px;
    text-align: center;
  }
  .icon:disabled {
    opacity: 0.3;
    cursor: default;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 28px 22px;
    border-radius: 24px;
  }
  figure {
    margin: 0;
    display: grid;
    justify-items: center;
    gap: 12px;
  }
  canvas {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 24px;
    background: var(--line);
  }
  @media (max-width: 620px) {
    .cards {
      display: flex;
      gap: 12px;
      margin-inline: calc(-1 * var(--gutter));
      padding-inline: var(--gutter);
      scroll-padding-inline: var(--gutter);
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
      border-radius: 0;
    }
    figure {
      flex: 0 0 min(84vw, 380px);
      scroll-snap-align: center;
    }
  }
</style>
