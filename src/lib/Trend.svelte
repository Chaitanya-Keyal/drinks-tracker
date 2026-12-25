<script lang="ts">
  import { Moon } from '@lucide/svelte';
  import { format, type Point, type Metric } from './insights';
  import { number } from './drinks';
  const id = $props.id();
  let {
    points,
    metric,
    rolling = false,
    title,
    limit = 0,
    rest = points.length - 1,
    marks = [],
    ticks: given,
  }: {
    points: Point[];
    metric: Metric;
    rolling?: boolean;
    title: string;
    limit?: number;
    /** The point to rest on when nothing is selected; anything after it is a forecast. */
    rest?: number;
    /** Where bedtimes fall, from 0 to 1. */
    marks?: number[];
    ticks?: { x: number; label: string }[];
  } = $props();
  let selected = $state<number | null>(null);
  const max = $derived(Math.max(1, limit, ...points.map((p) => p.value)));
  // Round steps (1, 2, 5, 10...) so every gridline has a sensible label.
  const spacing = $derived.by(() => {
    const unit = 10 ** Math.floor(Math.log10(max / 4));
    const steps = metric === 'count' ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
    return Math.max(metric === 'count' ? 1 : 0.25, unit * steps.find((s) => s * unit * 4 >= max)!);
  });
  const lines = $derived(Math.ceil(max / spacing));
  const ceiling = $derived(spacing * lines);
  const path = (part: Point[]) =>
    part.map((p) => `${p.x * 1000},${200 - (p.value / ceiling) * 200}`).join(' ');
  const colour = (p: Point) => (p.level ? `var(--${p.level})` : 'currentColor');
  // The line changes colour where the level changes, with hard edges. The edge sits just
  // before the point, so the upright line of a new drink is all one colour.
  const stops = $derived(
    points.flatMap((p, i) =>
      i && points[i - 1].level === p.level
        ? []
        : [
            { x: p.x - 0.006, colour: colour(points[Math.max(0, i - 1)]) },
            { x: p.x - 0.006, colour: colour(p) },
          ],
    ),
  );
  // Totals per day are separate amounts, so they're bars. The rolling estimate is a line.
  const at = (i: number) => (rolling ? points[i].x : (i + 0.5) / points.length);
  const point = $derived(selected === null ? undefined : points[selected]);
  const shown = $derived(point ?? points[rest]);
  const ticks = $derived(
    given ??
      (points[0]?.label === '00:00'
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
            <linearGradient {id} gradientUnits="userSpaceOnUse" x1="0" x2="1000">
              {#each stops as stop}<stop offset={stop.x} style:stop-color={stop.colour} />{/each}
            </linearGradient>
          </defs>
          <polygon points="0,200 {path(points)} 1000,200" fill="url(#{id})" fill-opacity=".17" />
          {#each [points.slice(0, rest + 1), points.slice(rest)] as part, i}<polyline
              points={path(part)}
              fill="none"
              stroke="url(#{id})"
              stroke-width="2.5"
              stroke-dasharray={i ? '2 5' : undefined}
              stroke-linejoin="round"
              stroke-linecap="round"
              vector-effect="non-scaling-stroke"
            />{/each}
        </svg>{:else}
        <div class="bars" aria-hidden="true">
          {#each points as p, i}<span
              class={{ on: selected === i }}
              style:color={colour(p)}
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
      {#each marks as x}<span class="bed" style:left="{100 * x}%"><Moon size={13} /></span>{/each}
      {#if limit}<div class="limit" style:bottom="{(100 * limit) / ceiling}%">
          <span>{number(limit)} mg limit</span>
        </div>{/if}
      {#each rolling ? [shown] : [] as p}<i
          style:color={colour(p)}
          style:left="{100 * p.x}%"
          style:bottom="{(100 * p.value) / ceiling}%"
        ></i>{/each}
      <input
        type="range"
        min="0"
        max={points.length - 1}
        value={selected ?? rest}
        aria-label={title}
        aria-valuetext="{shown.label}, {format(shown.value, metric)}"
        oninput={(e) => (selected = e.currentTarget.valueAsNumber)}
        onfocus={() => (selected ??= rest)}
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
    --series: var(--ok);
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
  .bed {
    position: absolute;
    top: -20px;
    bottom: 0;
    display: grid;
    justify-items: center;
    align-content: start;
    width: 14px;
    margin-left: -7px;
    color: var(--sub);
  }
  .bed::after {
    content: '';
    position: absolute;
    inset: 17px auto 0;
    border-left: 1.5px dashed;
    opacity: 0.6;
  }
  .limit {
    position: absolute;
    inset-inline: 0;
    border-top: 1.5px dashed var(--sub);
    pointer-events: none;
  }
  .limit span {
    position: absolute;
    right: 0;
    bottom: 3px;
    color: var(--sub);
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
