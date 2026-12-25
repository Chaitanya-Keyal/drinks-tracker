<script lang="ts">
  import { Zap, Settings2, X, Moon, Check, TriangleAlert } from '@lucide/svelte';
  import { number, type Entry } from './demo';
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
    habits = $bindable(),
  }: { entries: Entry[]; now: Date; habits: Habits } = $props();
  let settings: HTMLDialogElement;
  const time = $derived(now.getTime());
  const bed = $derived(bedtimeFor(time, habits.bedtime));
  // Show the last day, then what's still to come up to bedtime.
  const start = $derived(time - 24 * HOUR);
  const end = $derived(Math.max(bed, time + 3 * HOUR) + HOUR);
  const curve = $derived(caffeineCurve(entries, now, habits.halfLife, end));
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
    <label>Usual bedtime<Clock bind:value={habits.bedtime} /></label>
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
            habits.limit = e.currentTarget.valueAsNumber;
          else e.currentTarget.value = String(habits.limit);
        }}
      />
    </label>
  </div>
  <label>
    Half-life: {habits.halfLife} hours<input
      style:--fill="{((habits.halfLife - 2) / 6) * 100}%"
      type="range"
      min="2"
      max="8"
      step="0.5"
      bind:value={habits.halfLife}
    />
    <span class="ends"><span>2 hours, fast</span><span>8 hours, slow</span></span>
  </label>
  <h3>What the colours mean</h3>
  <ul>
    <li><i style:background="var(--ok)"></i>Under 35 mg left at bedtime</li>
    <li>
      <i style:background="var(--warn)"></i>35 mg or more left, or half your daily limit active at
      once
    </li>
    <li>
      <i style:background="var(--high)"></i>100 mg or more left, or your whole daily limit active at
      once
    </li>
  </ul>
  <p>
    Most healthy adults are fine with up to 400 mg a day, or 200 mg in pregnancy, according to
    <a href="https://efsa.europa.eu/en/efsajournal/pub/4102" rel="noreferrer" target="_blank">
      EFSA
    </a>. It also says 100 mg close to bedtime can affect sleep. The 35 mg level is our estimate
    from the cut-off times in
    <a href="https://pubmed.ncbi.nlm.nih.gov/36870101/" rel="noreferrer" target="_blank">
      a 2023 review
    </a>. People vary a lot, so treat this as a guide, not medical advice.
  </p>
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
  h3 {
    margin: 22px 0 8px;
    font-size: 16px;
  }
  ul {
    display: grid;
    gap: 8px;
    margin: 0;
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
  dialog p {
    margin-bottom: 0;
    font-size: 14px;
  }
  dialog a {
    color: var(--accent);
    font-weight: 600;
  }
</style>
