<script lang="ts">
  import { tick } from 'svelte';
  import { Plus, Pencil } from '@lucide/svelte';
  import Pack from './Pack.svelte';
  import type { Drink } from './demo';
  let {
    favourites,
    log,
    edit,
    manage,
    reorder,
  }: {
    favourites: Drink[];
    log: (drink: Drink, source: HTMLElement) => void;
    edit: (drink: Drink) => void;
    manage: () => void;
    reorder: (drinks: Drink[]) => void;
  } = $props();
  const rows = $derived(
    Array.from({ length: Math.ceil(favourites.length / 4) }, (_, i) =>
      favourites.slice(i * 4, i * 4 + 4),
    ),
  );

  // Tap logs. Hold picks a can up: drag it to a new place, or let go to edit it. A mouse can
  // drag straight away. During a drag nothing moves in the DOM, because removing the pressed
  // button would cut off its touch events; the cans only slide with transforms until the drop.
  type Spot = { x: number; y: number };
  let fridge = $state<HTMLElement>();
  let moved = $state('');
  let timer: ReturnType<typeof setTimeout>;
  let start: Spot = { x: 0, y: 0 };
  let handled = false;
  let spots: Spot[] = [];
  let drag = $state.raw<{ from: number; to: number; dx: number; dy: number; moved: boolean }>();

  const cans = () => [...(fridge?.querySelectorAll<HTMLElement>('[data-drink]') ?? [])];
  // Where a can stands: the middle of its slot, on the shelf.
  function spot(can: HTMLElement): Spot {
    const box = can.querySelector('.slot')!.getBoundingClientRect();
    return { x: box.left + box.width / 2 + scrollX, y: box.bottom + scrollY };
  }
  function press(e: PointerEvent, index: number) {
    clearTimeout(timer);
    handled = false;
    if (e.button !== 0 || !e.isPrimary) return;
    start = { x: e.pageX, y: e.pageY };
    const can = e.currentTarget as HTMLElement;
    timer = setTimeout(() => lift(can, index, e.pointerId), 450);
  }
  function lift(can: HTMLElement, index: number, pointer?: number) {
    clearTimeout(timer);
    if (drag || handled) return;
    handled = true;
    spots = cans().map(spot);
    if (pointer !== undefined) can.setPointerCapture(pointer);
    navigator.vibrate?.(12);
    drag = { from: index, to: index, dx: 0, dy: 0, moved: false };
  }
  function move(e: PointerEvent, index: number) {
    const [dx, dy] = [e.pageX - start.x, e.pageY - start.y];
    const far = Math.hypot(dx, dy) > 8;
    if (!drag) {
      if (!far || !(e.buttons & 1)) return;
      clearTimeout(timer);
      if (e.pointerType !== 'mouse' || handled) return;
      lift(e.currentTarget as HTMLElement, index, e.pointerId);
    }
    if (!drag || !(drag.moved || far)) return;
    const { from } = drag;
    const distance = (s: Spot) => Math.hypot(s.x - spots[from].x - dx, s.y - spots[from].y - dy);
    const to = spots.reduce((a, s, i) => (distance(s) < distance(spots[a]) ? i : a), from);
    drag = { from, to, dx, dy, moved: true };
  }
  function release(d: Drink) {
    clearTimeout(timer);
    if (!drag) return;
    if (drag.moved) place(drag.from, drag.to);
    else {
      drag = undefined;
      // Wait for the release to finish, or it would count as a tap outside the sheet.
      setTimeout(() => edit(d), 40);
    }
  }
  function cancel() {
    clearTimeout(timer);
    drag = undefined;
  }
  async function place(from: number, to: number) {
    const before = new Map(cans().map((can) => [can.dataset.drink, spot(can)]));
    if (from !== to) {
      const next = [...favourites];
      const [drink] = next.splice(from, 1);
      next.splice(to, 0, drink);
      reorder(next);
      moved = `${drink.name} moved to place ${to + 1} of ${next.length}`;
    }
    drag = undefined;
    await tick();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const can of cans()) {
      const [a, b] = [before.get(can.dataset.drink)!, spot(can)];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 1) continue;
      can.animate([{ translate: `${a.x - b.x}px ${a.y - b.y}px` }, { translate: '0 0' }], {
        duration: 220,
        easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
      });
    }
  }
  async function key(e: KeyboardEvent, index: number, d: Drink) {
    if (!e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    const to = index + (e.key === 'ArrowLeft' ? -1 : 1);
    if (to < 0 || to >= favourites.length) return;
    await place(index, to);
    cans()
      .find((can) => can.dataset.drink === d.id)
      ?.focus();
  }
  function offset(index: number) {
    if (!drag) return;
    const { from, to } = drag;
    if (index === from) return `${drag.dx}px ${drag.dy}px`;
    const slot =
      from < index && index <= to ? index - 1 : to <= index && index < from ? index + 1 : index;
    return `${spots[slot].x - spots[index].x}px ${spots[slot].y - spots[index].y}px`;
  }
  // Stops the page scrolling under a lifted can, and the stray click browsers send afterwards.
  function guard(node: HTMLElement) {
    const block = (e: TouchEvent) => {
      if ((drag || (handled && e.type === 'touchend')) && e.cancelable) e.preventDefault();
    };
    node.addEventListener('touchmove', block, { passive: false });
    node.addEventListener('touchend', block, { passive: false });
    return () => {
      clearTimeout(timer);
      node.removeEventListener('touchmove', block);
      node.removeEventListener('touchend', block);
    };
  }
</script>

<section>
  <div class="heading">
    <h2>Favourites</h2>
    <button class="link" onclick={manage}><Pencil size={15} /> Edit</button>
  </div>
  {#if rows.length}
    <div class={['fridge', { sorting: drag }]} bind:this={fridge} {@attach guard}>
      {#each rows as row, i}
        <div
          class="shelf"
          style:--room={row.some((d) => d.brand === 'Paper Boat' && d.ml > 400) ? 1.64 : 1.24}
        >
          {#each row.map((d, j) => ({ d, index: i * 4 + j })) as { d, index } (d.id)}
            <button
              data-drink={d.id}
              class={{ lifted: drag?.from === index, moved: drag?.from === index && drag.moved }}
              style:translate={offset(index)}
              aria-label="Log {d.name}, {d.ml} ml"
              aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight"
              onpointerdown={(e) => press(e, index)}
              onpointermove={(e) => move(e, index)}
              onpointerup={() => release(d)}
              onpointercancel={cancel}
              onkeydown={(e) => key(e, index, d)}
              ondragstart={(e) => e.preventDefault()}
              oncontextmenu={(e) => {
                e.preventDefault();
                if (e instanceof PointerEvent && e.pointerType === 'touch')
                  lift(e.currentTarget, index);
              }}
              onclick={(e) => {
                if (handled && e.detail > 0) handled = false;
                else log(d, e.currentTarget);
              }}
            >
              <span class="slot">
                {#if drag?.from === index && !drag.moved}<span class="tip">
                    Let go to edit
                  </span>{/if}
                <Pack drink={d} /><span class="plus"><Plus size={16} strokeWidth={2.6} /></span>
              </span>
              <span class="name">{d.name}</span><small>{d.ml} ml</small>
            </button>
          {/each}
        </div>
      {/each}
    </div>
    <p>Tap to log. Hold to edit, or drag to reorder.</p>
    <div class="sr" role="status">{moved}</div>
  {:else}
    <div class="panel empty">
      <p>Keep the drinks you have most often here and log them with one tap.</p>
      <button class="primary" onclick={manage}>Choose favourites</button>
    </div>
  {/if}
</section>

<style>
  .fridge {
    border-radius: var(--radius);
    background: var(--paper);
    border: 1px solid var(--line);
    container-type: inline-size;
    isolation: isolate;
  }
  .shelf {
    --size: clamp(88px, 31cqw, 158px);
    --height: calc(var(--size) * var(--room));
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: start;
    position: relative;
    padding: 0 2% 17px;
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
  .shelf:first-child::before {
    border-radius: calc(var(--radius) - 1px) calc(var(--radius) - 1px) 0 0;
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
  .sorting button {
    transition: translate 200ms ease-out;
  }
  .sorting .lifted {
    z-index: 2;
    transition: none;
    cursor: grabbing;
  }
  .sorting .lifted .slot :global(.pack) {
    transform: translateY(-10px) scale(1.12);
    filter: drop-shadow(0 10px 9px #0f242b59);
  }
  .sorting .plus,
  .moved :is(.name, small),
  .lifted .slot::before {
    opacity: 0;
  }
  .tip {
    position: absolute;
    z-index: 1;
    bottom: calc(100% - 26px);
    padding: 5px 9px;
    border-radius: 9px;
    background: var(--ink);
    color: var(--paper);
    font-size: 13px;
    white-space: nowrap;
  }
  .empty {
    display: grid;
    justify-items: center;
    gap: 16px;
  }
  .empty p {
    margin: 0;
  }
  .shelf button:is(:focus-visible, :active) .slot :global(.pack) {
    transform: translateY(-6px) rotate(-5deg);
  }
  @media (hover: hover) {
    .shelf button:hover .slot :global(.pack) {
      transform: translateY(-6px) rotate(-5deg);
    }
    .shelf button:hover .plus {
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
