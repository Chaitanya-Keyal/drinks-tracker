<script lang="ts">
  import { Zap, Settings2, X, Moon, Check, TriangleAlert } from '@lucide/svelte';
  import { number, type Entry } from './drinks';
  import {
    HOUR,
    bedtimeFor,
    caffeineCurve,
    caffeineLevel,
    clock,
    dayLevel,
    type Habits,
  } from './insights';
  import Clock from './Clock.svelte';
  import Trend from './Trend.svelte';
  let {
    entries,
    now,
    habits: saved,
    change,
  }: { entries: Entry[]; now: Date; habits: Habits; change: (h: Habits) => void } = $props();
  // Follows the slider while it moves. Only the final value is saved.
  let sliding = $state<number>();
  const habits = $derived({ ...saved, halfLife: sliding ?? saved.halfLife });
  const halfLife = $derived(habits.halfLife);
  let settings: HTMLDialogElement;
  const time = $derived(now.getTime());
  const bed = $derived(bedtimeFor(time, habits.bedtime));
  // Show the last day, then what's still to come up to bedtime.
  const start = $derived(time - 24 * HOUR);
  const end = $derived(Math.max(bed, time + 3 * HOUR) + HOUR);
  const curve = $derived(caffeineCurve(entries, now, halfLife, end));
  const points = $derived(
    curve.points.map((p) => ({ ...p, level: caffeineLevel(p.value, p.at, habits).level })),
  );
  const current = $derived(caffeineLevel(curve.remaining, time, habits));
  const status = $derived(
    current.sleep === 'high'
      ? 'Likely to affect sleep'
      : current.sleep === 'warn'
        ? 'May affect sleep'
        : current.level === 'ok'
          ? 'Fine for sleep'
          : 'A lot at once',
  );
  const place = (at: number) => (at - start) / (end - start);
  const beds = $derived([bed - 24 * HOUR, bed].filter((at) => at > start && at < end));
  // Every six hours on the clock, or every twelve when the chart covers more than a day and a half.
  const ticks = $derived.by(() => {
    const step = end - start > 36 * HOUR ? 12 : 6;
    const at = new Date(start);
    at.setMinutes(0, 0, 0);
    const list = [];
    while (at.getTime() < end) {
      if (at.getTime() > start && at.getHours() % step === 0)
        list.push({ x: place(at.getTime()), label: clock(at.getTime()) });
      at.setHours(at.getHours() + 1);
    }
    return list;
  });
</script>

<section class="panel caffeine" style:--level="var(--{current.level})">
  <div class="heading">
    <h2><Zap size={20} fill="currentColor" /> Active caffeine</h2>
    <button class="icon" aria-label="Caffeine settings" onclick={() => settings.showModal()}>
      <Settings2 size={19} />
    </button>
  </div>
  <div class="row now">
    <strong>{curve.remaining}<span> mg</span></strong>
    <span class="status">
      {#if current.level === 'ok'}<Check size={15} strokeWidth={3} />{:else}<TriangleAlert
          size={15}
          strokeWidth={2.5}
        />{/if}{status}
    </span>
  </div>
  <Trend
    rolling
    {points}
    {ticks}
    rest={curve.current}
    marks={beds.map(place)}
    metric="caffeine"
    title="Estimated active caffeine, from 24 hours ago to bedtime"
  />
  <dl>
    <div>
      <dt><Moon size={15} /> {time < bed ? 'At bedtime' : 'Past bedtime'}, {habits.bedtime}</dt>
      <dd>{number(Math.round(current.left))} mg {time < bed ? 'left' : 'active'}</dd>
    </div>
    <div>
      <dt>Last 24 hours</dt>
      <dd>{number(curve.intake)} of {number(habits.limit)} mg</dd>
      <div class="meter" style:--level="var(--{dayLevel(curve.intake, habits.limit)})">
        <span style:width="{Math.min(100, (100 * curve.intake) / habits.limit)}%"></span>
      </div>
    </div>
  </dl>
</section>
<dialog bind:this={settings} aria-label="Caffeine settings" closedby="any">
  <div class="heading">
    <h2>Caffeine settings</h2>
    <button class="icon" aria-label="Close" onclick={() => settings.close()}><X /></button>
  </div>
  <div class="fields">
    <label>
      Usual bedtime<Clock
        bind:value={() => habits.bedtime, (bedtime) => change({ ...habits, bedtime })}
      />
    </label>
    <label>
      Daily limit (mg)<input
        type="number"
        min="50"
        max="1000"
        step="10"
        inputmode="numeric"
        value={habits.limit}
        onchange={(e) => {
          if (e.currentTarget.value && e.currentTarget.checkValidity())
            change({ ...habits, limit: e.currentTarget.valueAsNumber });
          else e.currentTarget.value = String(habits.limit);
        }}
      />
    </label>
  </div>
  <label>
    Half-life: {halfLife} hours<input
      style:--fill="{((halfLife - 2) / 6) * 100}%"
      type="range"
      min="2"
      max="8"
      step="0.5"
      value={halfLife}
      oninput={(e) => (sliding = e.currentTarget.valueAsNumber)}
      onchange={(e) => {
        change({ ...habits, halfLife: e.currentTarget.valueAsNumber });
        sliding = undefined;
      }}
    />
    <span class="ends"><span>2 hours, fast</span><span>8 hours, slow</span></span>
  </label>
  <ul aria-label="Caffeine left at bedtime">
    <li><i style:background="var(--ok)"></i>Under 35 mg at bedtime</li>
    <li><i style:background="var(--warn)"></i>35 mg or more</li>
    <li><i style:background="var(--high)"></i>100 mg or more</li>
  </ul>
</dialog>

<style>
  .caffeine {
    background: linear-gradient(
      150deg,
      color-mix(in srgb, var(--level) 11%, var(--paper)),
      var(--paper) 53%
    );
  }
  h2 {
    display: flex;
    gap: 7px;
    align-items: center;
  }
  h2 :global(svg),
  .status :global(svg) {
    color: var(--level);
  }
  strong {
    font-size: 40px;
    letter-spacing: -0.06em;
  }
  strong span {
    margin-left: 5px;
    font-size: 22px;
    letter-spacing: -0.03em;
  }
  .now {
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px 10px;
    margin-top: 5px;
  }
  .status {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px 6px 10px;
    border-radius: 20px;
    background: color-mix(in srgb, var(--level) 16%, var(--paper));
    font-size: 14px;
    font-weight: 650;
  }
  dl {
    display: grid;
    gap: 10px;
    margin: 14px 0 0;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    font-size: 14px;
  }
  dl > div {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
  }
  dt {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--sub);
  }
  dd {
    margin: 0;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .meter {
    flex-basis: 100%;
    height: 7px;
    margin-top: 7px;
    border-radius: 7px;
    background: var(--line);
    overflow: hidden;
  }
  .meter span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--level);
  }
  .fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin: 6px 0 20px;
  }
  .ends {
    display: flex;
    justify-content: space-between;
    margin-top: -8px;
    color: var(--sub);
    font-size: 13px;
    font-weight: 500;
  }
  ul {
    display: grid;
    gap: 8px;
    margin: 22px 0 0;
    padding: 0;
    list-style: none;
    font-size: 15px;
  }
  li {
    display: flex;
    gap: 10px;
  }
  li i {
    flex: none;
    width: 12px;
    height: 12px;
    margin-top: 5px;
    border-radius: 50%;
  }
</style>
