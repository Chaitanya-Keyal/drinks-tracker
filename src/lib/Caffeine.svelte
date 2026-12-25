<script lang="ts">
  import { Zap, Info, X } from '@lucide/svelte';
  import { number, type Entry } from './demo';
  import { caffeineCurve } from './insights';
  import Trend from './Trend.svelte';
  let {
    entries,
    now,
    halfLife = $bindable(5),
  }: { entries: Entry[]; now: Date; halfLife: number } = $props();
  let info: HTMLDialogElement;
  const curve = $derived(caffeineCurve(entries, now, halfLife));
</script>

<section class="panel caffeine">
  <div class="heading">
    <h2><Zap size={20} fill="currentColor" /> Active caffeine</h2>
    <button class="icon" aria-label="About the caffeine estimate" onclick={() => info.showModal()}>
      <Info size={19} />
    </button>
  </div>
  <div class="row">
    <strong>{curve.remaining}<span> mg</span></strong><small>estimated now</small>
  </div>
  <Trend
    rolling
    points={curve.points}
    metric="caffeine"
    title="Estimated caffeine remaining, last 24 hours"
  />
  <div class="foot"><span>Last 24h intake</span><b>{number(curve.intake)} mg</b></div>
</section>
<dialog bind:this={info} aria-label="About the caffeine estimate" closedby="any">
  <div class="heading">
    <h2>Active caffeine</h2>
    <button class="icon" aria-label="Close" onclick={() => info.close()}><X /></button>
  </div>
  <p>
    This estimates how much caffeine from your logged drinks may remain. It counts each serving at
    the time you logged it, then halves the remaining amount every {halfLife} hours. Earlier drinks still
    count after midnight.
  </p>
  <label>
    Assumed half-life: {halfLife} hours<input
      style:--fill="{((halfLife - 2) / 6) * 100}%"
      type="range"
      min="2"
      max="8"
      step="0.5"
      bind:value={halfLife}
    />
    <span class="ends"><span>2 hours, fast</span><span>8 hours, slow</span></span>
  </label>
  <p>
    Intake is the amount you drank in the last 24 hours. Neither number measures your personal
    tolerance or tells you what’s safe to drink.
  </p>
</dialog>

<style>
  .caffeine {
    background: linear-gradient(
      150deg,
      color-mix(in srgb, var(--mint) 9%, var(--paper)),
      var(--paper) 53%
    );
  }
  h2 {
    display: flex;
    gap: 7px;
    align-items: center;
  }
  h2 :global(svg) {
    color: var(--mint);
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
  .row {
    gap: 10px;
    align-items: baseline;
    margin-top: 5px;
  }
  .ends {
    display: flex;
    justify-content: space-between;
    margin-top: -8px;
    color: var(--sub);
    font-size: 13px;
    font-weight: 500;
  }
  .foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    font-size: 14px;
  }
  .foot span {
    color: var(--sub);
  }
</style>
