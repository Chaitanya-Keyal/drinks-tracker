<script lang="ts">
  import { CalendarDays, ChevronLeft, ChevronRight, X } from '@lucide/svelte';
  import { day } from './drinks';
  import { shortDate } from './insights';
  let {
    value = $bindable(''),
    label = 'Choose date',
    min = '1900-01-01',
    max = day(),
    clear = false,
  }: { value: string; label?: string; min?: string; max?: string; clear?: boolean } = $props();
  let dialog: HTMLDialogElement;
  let native: HTMLInputElement;
  let month = $state(new Date());
  const jump = (n: number) => new Date(month.getFullYear(), month.getMonth() + n, 1, 12);
  const first = $derived(jump(0));
  const days = $derived(
    Array.from(
      { length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() },
      (_, i) => day(i, first),
    ),
  );
  // Phones have a good date picker of their own; desktop browsers get the calendar below.
  function open() {
    if (matchMedia('(pointer: coarse)').matches) {
      try {
        native.showPicker();
        return;
      } catch {
        // Not supported here, so fall through to the calendar.
      }
    }
    month = new Date((value || max) + 'T12:00');
    dialog.showModal();
  }
  function choose(s: string) {
    value = s;
    dialog.close();
  }
</script>

<span class="field">
  <button type="button" class="filter" aria-label="{label}: {value || 'All dates'}" onclick={open}>
    <CalendarDays size={17} />{value ? shortDate(value) + ' ' + value.slice(0, 4) : 'All dates'}
  </button>
  <input
    bind:this={native}
    type="date"
    tabindex="-1"
    aria-hidden="true"
    {value}
    {min}
    {max}
    onchange={(e) => {
      const next = e.currentTarget.value;
      if (next ? next >= min && next <= max : clear) value = next;
      else e.currentTarget.value = value;
    }}
  />
</span>
<dialog bind:this={dialog} closedby="any" aria-label={label}>
  <div class="heading">
    <h2>{label}</h2>
    <button type="button" class="icon" aria-label="Close calendar" onclick={() => dialog.close()}>
      <X size={20} />
    </button>
  </div>
  <div class="switch">
    <button
      type="button"
      class="icon"
      disabled={day(-1, first) < min}
      aria-label="Previous month"
      onclick={() => (month = jump(-1))}
    >
      <ChevronLeft />
    </button>
    <b aria-live="polite">
      {first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
    </b>
    <button
      type="button"
      class="icon"
      disabled={day(0, jump(1)) > max}
      aria-label="Next month"
      onclick={() => (month = jump(1))}
    >
      <ChevronRight />
    </button>
  </div>
  <div class="month">
    {#each ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as l}<span>{l}</span>{/each}
    {#each days as s, i}<button
        type="button"
        style:grid-column-start={i === 0 ? ((first.getDay() + 6) % 7) + 1 : undefined}
        aria-label={s}
        aria-pressed={s === value}
        disabled={s < min || s > max}
        onclick={() => choose(s)}
      >
        {i + 1}
      </button>{/each}
  </div>
  <div class="switch">
    {#if clear}<button class="link" type="button" onclick={() => choose('')}>All dates</button>{/if}
    {#if day() <= max && day() >= min}<button
        class="link"
        type="button"
        onclick={() => choose(day())}
      >
        Today
      </button>{/if}
  </div>
</dialog>

<style>
  .field {
    display: grid;
    position: relative;
  }
  .field input {
    position: absolute;
    inset: 0;
    height: 100%;
    min-height: 0;
    opacity: 0;
    pointer-events: none;
  }
  dialog {
    width: min(100%, 396px);
    margin-inline: auto;
  }
  .month {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 2px;
    text-align: center;
    margin: 10px 0;
  }
  .month span {
    padding-block: 8px;
    color: var(--sub);
    font-size: 13px;
  }
  .month button {
    border-radius: 14px;
  }
  .month button:enabled:hover {
    background: var(--wash);
  }
  .month button[aria-pressed='true']:enabled {
    background: var(--accent);
    color: var(--paper);
  }
  .switch {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  button:disabled {
    opacity: 0.3;
    cursor: default;
  }
</style>
