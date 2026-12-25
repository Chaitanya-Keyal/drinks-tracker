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
  const unit = $derived(10 ** Math.floor(Math.log10(max)));
  const spacing = $derived(
    Math.max(metric === 'count' ? 1 : 0.25, (Math.ceil((max / unit) * 2) * unit) / 8),
  );
  const ceiling = $derived(spacing * 4);
  const line = $derived(
    points.map((p) => `${p.x * 1000},${200 - (p.value / ceiling) * 200}`).join(' '),
  );
  const point = $derived(selected === null ? undefined : points[selected]);
  const ticks = $derived(
    rolling
      ? ['24h ago', '18h', '12h', '6h', 'Now']
      : Array.from(
          { length: Math.min(5, points.length) },
          (_, i) =>
            points[
              Math.round((i * (points.length - 1)) / Math.min(4, points.length - 1))
            ].label.split(' – ')[0],
        ),
  );
  function inspect(e: PointerEvent & { currentTarget: HTMLInputElement }) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    selected = points.reduce(
      (a, p, i) => (Math.abs(x - p.x) <= Math.abs(x - points[a].x) ? i : a),
      0,
    );
  }
</script>

{#if points.length}
  <div class={['graph', { rolling }]}>
    <div class="canvas">
      {#each [0, 1, 2, 3, 4] as i}
        {#if metric !== 'count' || Number.isInteger((ceiling * i) / 4)}<span
            class="gridline"
            style:bottom="{25 * i}%"
          >
            <span>{number((ceiling * i) / 4)}</span>
          </span>{/if}
      {/each}
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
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
      </svg>
      {#if !rolling && points.length <= 31}{#each points as p}<i
            style:left="{100 * p.x}%"
            style:bottom="{(100 * p.value) / ceiling}%"
          ></i>{/each}{/if}
      {#if point}
        <div class="cross" style:left="{point.x * 100}%"></div>
        <output style:left="clamp(86px, {point.x * 100}%, 100% - 86px)">
          {point.label} · <b>{format(point.value, metric)}</b>
        </output>
      {/if}
      {#each [point ?? points[points.length - 1]] as p}<i
          class="active"
          style:left="{100 * p.x}%"
          style:bottom="{(100 * p.value) / ceiling}%"
        ></i>{/each}
      <input
        type="range"
        min="0"
        max={points.length - 1}
        value={selected ?? points.length - 1}
        aria-label={title}
        aria-valuetext={point ? `${point.label}, ${format(point.value, metric)}` : undefined}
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
      {#each ticks as tick}<span>{tick}</span>{/each}
    </div>
  </div>
  <details>
    <summary>View values</summary>
    <div class="values">
      <table>
        <caption>{title}</caption><tbody>
          {#each points as p}<tr>
              <th scope="row">{p.label}</th><td>{format(p.value, metric)}</td>
            </tr>{/each}
        </tbody>
      </table>
    </div>
  </details>
{/if}

<style>
  .graph {
    --series: var(--chart);
    margin: 38px 8px 0 40px;
    color: var(--series);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }
  .rolling {
    --series: var(--mint);
    margin-top: 34px;
  }
  .canvas {
    position: relative;
    height: clamp(145px, 17vw, 222px);
  }
  .rolling .canvas {
    height: 112px;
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
    background: var(--paper);
    border: 2px solid currentColor;
    width: 8px;
    height: 8px;
  }
  .active {
    width: 12px;
    height: 12px;
    background: currentColor;
    border-color: var(--paper);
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
  .ticks {
    display: flex;
    justify-content: space-between;
    margin: 14px -6px 0;
    color: var(--sub);
  }
  summary {
    cursor: pointer;
    font-size: 13px;
    color: var(--sub);
    margin-top: 14px;
  }
  .values {
    max-height: 165px;
    overflow: auto;
  }
  table {
    width: 100%;
    font-size: 14px;
  }
  th {
    text-align: left;
    font-weight: 500;
  }
  td {
    text-align: right;
  }
  @media (max-width: 480px) {
    .ticks span:nth-child(even):not(:last-child) {
      display: none;
    }
  }
</style>
