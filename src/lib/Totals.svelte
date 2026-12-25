<script lang="ts">
  import { Zap, Box, Wallet, GlassWater } from '@lucide/svelte';
  import { totals, number, type Entry } from './drinks';
  import { dayLevel } from './insights';
  let { entries, limit }: { entries: Entry[]; limit: number } = $props();
  const t = $derived(totals(entries));
  const level = $derived(dayLevel(t.caffeine, limit));
  const figures = $derived([
    { label: 'Caffeine', value: number(t.caffeine), unit: 'mg', icon: Zap },
    { label: 'Sugar', value: number(t.sugar), unit: 'g', icon: Box },
    { label: 'Spent', value: `₹${number(t.price)}`, unit: '', icon: Wallet },
    { label: 'Drinks', value: number(t.count), unit: '', icon: GlassWater },
  ]);
</script>

<dl>
  {#each figures as f, i}
    <div style:--level={i === 0 && level !== 'ok' ? `var(--${level})` : undefined}>
      <dt><f.icon size={17} />{f.label}</dt>
      <dd>{f.value} <small>{f.unit}</small></dd>
    </div>
  {/each}
</dl>

<style>
  dl {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    padding: 22px 0;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }
  dl div {
    padding-inline: clamp(12px, 3vw, 44px);
    border-left: 1px solid var(--line);
  }
  dl div:first-child {
    border: none;
  }
  dt {
    display: flex;
    gap: 7px;
    align-items: center;
    color: var(--sub);
    font-size: 15px;
    font-weight: 600;
  }
  dt :global(svg) {
    color: var(--level, var(--accent));
  }
  dd {
    font-size: clamp(24px, 3vw, 34px);
    font-weight: 750;
    color: var(--level, inherit);
    letter-spacing: -0.05em;
    margin: 6px 0 0;
    line-height: 1.15;
    overflow-wrap: anywhere;
  }
  small {
    display: inline;
    font-size: 0.55em;
    font-weight: 550;
    letter-spacing: 0;
    color: var(--sub);
  }
  @media (max-width: 620px) {
    dl {
      padding: 15px 0;
      grid-template-columns: 1.22fr 1fr 1fr 0.8fr;
    }
    dl div {
      text-align: center;
      padding: 0 3px;
    }
    dt {
      font-size: 13px;
      justify-content: center;
      gap: 3px;
    }
    dt :global(svg) {
      width: 14px;
    }
    dd {
      font-size: clamp(18px, 5vw, 24px);
    }
    small {
      font-size: 13px;
    }
  }
  @media (max-width: 390px) {
    dt :global(svg) {
      display: none;
    }
  }
  @media (max-width: 540px) {
    :global(.stats) dl {
      grid-template-columns: 1fr 1fr;
      row-gap: 16px;
    }
    :global(.stats) dl div:nth-child(3) {
      border: none;
    }
  }
</style>
