<script lang="ts">
  import { format, type Point, type Metric } from './insights';
  import { number } from './demo';
  const id = $props.id();
  let {
    points,
    metric,
    rolling = false,
    title,
  }: { points: Point[]; metric: Metric; rolling?: boolean; title: string } = $props();
  let selected = $state<number | null>(null);
  const max = $derived(Math.max(1, ...points.map((p) => p.value)));
  // Round steps (1, 2, 5, 10...) so every gridline has a sensible label.
  const spacing = $derived.by(() => {
    const unit = 10 ** Math.floor(Math.log10(max / 4));
    const steps = metric === 'count' ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
    return Math.max(metric === 'count' ? 1 : 0.25, unit * steps.find((s) => s * unit * 4 >= max)!);
  });
  const lines = $derived(Math.ceil(max / spacing));
  const ceiling = $derived(spacing * lines);
  const line = $derived(
    points.map((p) => `${p.x * 1000},${200 - (p.value / ceiling) * 200}`).join(' '),
  );
  // Totals per day are separate amounts, so they're bars. The rolling estimate is a line.
  const at = (i: number) => (rolling ? points[i].x : (i + 0.5) / points.length);
  const point = $derived(selected === null ? undefined : points[selected]);
  const ticks = $derived(
    rolling
      ? ['24h ago', '18h', '12h', '6h', 'Now'].map((label, i) => ({ label, x: i / 4 }))
      : (points[0]?.label === '00:00'
          ? [0, 6, 12, 18, 23]
          : Array.from({ length: Math.min(5, points.length) }, (_, i) =>
              Math.round((i * (points.length - 1)) / Math.max(1, Math.min(4, points.length - 1))),
            )
        ).map((i) => ({ label: points[i].label.split(' – ')[0], x: at(i) })),
  );
  function inspect(e: PointerEvent & { currentTarget: HTMLInputElement }) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    selected = points.reduce((a, _, i) => (Math.abs(x - at(i)) <= Math.abs(x - at(a)) ? i : a), 0);
  }
</script>

{#if points.length}
  <div class={['graph', { rolling }]}>
    <div class="canvas">
      {#each { length: lines + 1 } as _, i}<span
          class="gridline"
          style:bottom="{(100 * i) / lines}%"
        >
          <span>{number(spacing * i)}</span>
        </span>{/each}
      {#if rolling}<svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient {id} x1="0" x2="0" y1="0" y2="1">
              <stop stop-color="currentColor" stop-opacity=".35" /><stop
                offset="1"
                stop-color="currentColor"
                stop-opacity=".015"
              />
            </linearGradient>
          </defs>
          <polygon points="0,200 {line} 1000,200" fill="url(#{id})" />
          <polyline
            points={line}
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linejoin="round"
            stroke-linecap="round"
            vector-effect="non-scaling-stroke"
          />
        </svg>{:else}
        <div class="bars" aria-hidden="true">
          {#each points as p, i}<span
              class={{ on: selected === i }}
              style:height="{(100 * p.value) / ceiling}%"
            ></span>{/each}
        </div>
      {/if}
      {#if point}
        {#if rolling}<div class="cross" style:left="{point.x * 100}%"></div>{/if}
        <output style:left="clamp(86px, {at(selected!) * 100}%, 100% - 86px)">
          {point.label} · <b>{format(point.value, metric)}</b>
        </output>
      {/if}
      {#each rolling ? [point ?? points[points.length - 1]] : [] as p}<i
          style:left="{100 * p.x}%"
          style:bottom="{(100 * p.value) / ceiling}%"
        ></i>{/each}
      <input
        type="range"
        min="0"
        max={points.length - 1}
        value={selected ?? points.length - 1}
        aria-label={title}
        aria-valuetext={`${(point ?? points[points.length - 1]).label}, ${format((point ?? points[points.length - 1]).value, metric)}`}
        oninput={(e) => (selected = e.currentTarget.valueAsNumber)}
        onfocus={() => (selected ??= points.length - 1)}
        onblur={() => (selected = null)}
        onpointermove={inspect}
        onpointerup={inspect}
        onpointerleave={(e) => {
          if (e.pointerType === 'mouse') selected = null;
        }}
      />
    </div>
    <div class="ticks">
      {#each ticks as tick}<span style:left="clamp(14px, {tick.x * 100}%, 100% - 14px)">
          {tick.label}
        </span>{/each}
    </div>
  </div>
{/if}

<style>
  .graph {
    --series: var(--chart);
    margin: 38px 8px 0 40px;
    color: var(--series);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .rolling {
    --series: var(--mint);
    margin-top: 34px;
  }
  .canvas {
    position: relative;
    flex: 1;
    min-height: clamp(150px, 17vw, 222px);
    max-height: 340px;
  }
  .rolling .canvas {
    min-height: 112px;
  }
  svg,
  .canvas input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .gridline {
    position: absolute;
    inset-inline: 0;
    height: 1px;
    background: var(--line);
  }
  .gridline span {
    position: absolute;
    right: calc(100% + 9px);
    transform: translateY(-50%);
    color: var(--sub);
  }
  i {
    position: absolute;
    transform: translate(-50%, 50%);
    border-radius: 100%;
    width: 12px;
    height: 12px;
    background: currentColor;
    border: 2px solid var(--paper);
    box-shadow: 0 0 0 5px color-mix(in srgb, currentColor 20%, transparent);
  }
  .cross {
    position: absolute;
    height: 100%;
    width: 1px;
    background: var(--sub);
  }
  output {
    position: absolute;
    bottom: calc(100% + 5px);
    transform: translateX(-50%);
    color: var(--paper);
    background: var(--ink);
    padding: 5px 9px;
    border-radius: 9px;
    width: max-content;
    max-width: 100%;
    text-align: center;
    pointer-events: none;
    z-index: 1;
  }
  .canvas input {
    opacity: 0;
    cursor: crosshair;
    margin: 0;
    padding: 0;
    touch-action: pan-y;
  }
  .canvas:has(:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 4px;
  }
  .bars {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: end;
  }
  .bars span {
    flex: 1;
  }
  .bars span::before {
    content: '';
    display: block;
    width: min(72%, 34px);
    height: 100%;
    margin: auto;
    border-radius: 4px 4px 0 0;
    background: currentColor;
  }
  .bars:has(.on) span:not(.on) {
    opacity: 0.42;
  }
  .ticks {
    position: relative;
    height: 17px;
    margin-top: 12px;
    color: var(--sub);
  }
  .ticks span {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }
</style>
