<script lang="ts">
  import { Plus, Pencil } from '@lucide/svelte';
  import Pack from './Pack.svelte';
  import type { Drink } from './demo';
  let {
    favourites,
    log,
    edit,
    manage,
  }: {
    favourites: Drink[];
    log: (drink: Drink, source: HTMLElement) => void;
    edit: (drink: Drink) => void;
    manage: () => void;
  } = $props();
  // Phones send no click after a long press, so the hold is timed here. Android's own
  // long-press event usually arrives first, along with its vibration.
  let timer: ReturnType<typeof setTimeout>;
  let start = { x: 0, y: 0 };
  let held = false;
  function press(e: PointerEvent, d: Drink) {
    held = false;
    clearTimeout(timer);
    if (e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => hold(d), 550);
  }
  function hold(d: Drink) {
    clearTimeout(timer);
    if (held) return;
    held = true;
    edit(d);
  }
  function move(e: PointerEvent) {
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) clearTimeout(timer);
  }
</script>

<section>
  <div class="heading">
    <h2>Favourites</h2>
    <button class="link" onclick={manage}><Pencil size={15} /> Edit</button>
  </div>
  <div class="fridge">
    {#each Array(Math.floor(favourites.length / 4) + 1) as _, i}
      <div
        class="shelf"
        style:--room={favourites
          .slice(i * 4, i * 4 + 4)
          .some((d) => d.brand === 'Paper Boat' && d.ml > 400)
          ? 1.64
          : 1.24}
      >
        {#each favourites.slice(i * 4, i * 4 + 4) as d (d.id)}
          <button
            aria-label="Log {d.name}, {d.ml} ml"
            onpointerdown={(e) => press(e, d)}
            onpointermove={move}
            onpointerup={() => clearTimeout(timer)}
            onpointercancel={() => clearTimeout(timer)}
            onpointerleave={() => clearTimeout(timer)}
            oncontextmenu={(e) => {
              e.preventDefault();
              if (e instanceof PointerEvent && e.pointerType === 'touch') hold(d);
            }}
            onclick={(e) => {
              if (held && e.detail > 0) held = false;
              else log(d, e.currentTarget);
            }}
          >
            <span class="slot">
              <Pack drink={d} /><span class="plus"><Plus size={16} strokeWidth={2.6} /></span>
            </span>
            <span class="name">{d.name}</span><small>{d.ml} ml</small>
          </button>
        {/each}
        {#if i === Math.floor(favourites.length / 4)}
          <button class="more" onclick={manage}>
            <span class="slot"><span class="circle"><Plus size={25} /></span></span><span
              class="name"
            >
              Add favourite
            </span>
          </button>
        {/if}
      </div>
    {/each}
  </div>
  <p>Tap to log a drink. Hold to change the details.</p>
</section>

<style>
  .fridge {
    border-radius: var(--radius);
    overflow: hidden;
    background: var(--paper);
    border: 1px solid var(--line);
    container-type: inline-size;
  }
  .shelf {
    --size: clamp(88px, 31cqw, 158px);
    --height: calc(var(--size) * var(--room));
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: start;
    position: relative;
    padding: 0 2% 17px;
    isolation: isolate;
  }
  .shelf::before,
  .shelf::after {
    content: '';
    position: absolute;
    inset: 0 0 auto;
    height: var(--height);
    z-index: -1;
  }
  .shelf::before {
    box-shadow: inset 0 8px 18px #1c383d24;
    background:
      linear-gradient(
        to bottom,
        #a0b1b352 0%,
        transparent 10%,
        transparent 80%,
        #54666e33 94%,
        #f7ffff 96%,
        #9fb6bb 100%
      ),
      radial-gradient(ellipse at 50% 0, #fff 8%, #e8f1f0 72%, #becdcd 115%);
  }
  .shelf button:focus-visible {
    outline-color: var(--accent);
  }
  .shelf::after {
    top: var(--height);
    height: 9px;
    background: linear-gradient(
      var(--paper),
      var(--line) 50%,
      var(--cold) 60%,
      var(--paper) 90%,
      var(--line)
    );
    box-shadow: 0 3px 6px #274f7815;
  }
  .shelf button {
    display: grid;
    justify-items: center;
    border-radius: 12px;
    padding: 0;
    gap: 0;
    user-select: none;
    -webkit-touch-callout: none;
    touch-action: manipulation;
    height: 100%;
    align-content: start;
    outline-offset: -4px;
  }
  .slot {
    display: flex;
    justify-content: center;
    align-items: end;
    position: relative;
    width: 100%;
    height: var(--height);
    margin-bottom: 21px;
  }
  .slot::before {
    content: '';
    position: absolute;
    bottom: -1px;
    width: 64%;
    height: 9px;
    background: radial-gradient(ellipse, #15293460, transparent 69%);
  }
  .slot :global(.pack) {
    transition: transform var(--speed);
    transform-origin: bottom;
  }
  .plus {
    position: absolute;
    bottom: 5px;
    left: calc(50% + var(--size) * 0.16);
    width: 26px;
    height: 26px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--ink);
    color: var(--paper);
    box-shadow: 0 1px 5px #122a4f42;
  }
  .name {
    font-size: clamp(13px, 3.6cqw, 16px);
    font-weight: 730;
    letter-spacing: -0.03em;
    line-height: 1.16;
    text-wrap: balance;
  }
  .shelf small {
    margin-top: 5px;
  }
  .more {
    color: var(--sub);
  }
  .more .slot {
    color: #364a49;
    align-items: center;
  }
  .more .slot::before {
    display: none;
  }
  .circle {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    border: 1.5px dashed currentColor;
  }
  .shelf button:is(:focus-visible, :active) .slot :global(.pack) {
    transform: translateY(-6px) rotate(-5deg);
  }
  @media (hover: hover) {
    .shelf button:hover .slot :global(.pack) {
      transform: translateY(-6px) rotate(-5deg);
    }
    .shelf button:hover :is(.plus, .circle) {
      color: var(--paper);
      background: var(--accent);
      border-color: transparent;
    }
  }
  p {
    margin: 12px 0 0;
    text-align: center;
    font-size: 14px;
  }
  @container (max-width:480px) {
    .shelf small {
      margin-top: 2px;
    }
  }
  @container (max-width:390px) {
    .shelf {
      padding-inline: 1%;
    }
    .plus {
      width: 22px;
      height: 22px;
    }
    .slot {
      margin-bottom: 18px;
    }
    .name {
      max-width: 100%;
      overflow-wrap: anywhere;
    }
  }
</style>
