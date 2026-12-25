<script lang="ts">
  import type { Drink } from './demo';
  const id = $props.id();
  let { drink: d }: { drink: Drink } = $props();
  let bottle = $derived(d.brand === 'Paper Boat');
  let cola = $derived(d.brand === 'Coca-Cola');
  const can =
    'M13 6H67C67 13 73 13 73 23V161Q73 165 68 169L66 173H14L12 169Q7 165 7 161V23C7 13 13 13 13 6Z';
  const pet =
    'M27 16H53V32C53 42 70 46 70 64V85Q65 90 70 96V141Q65 146 70 151V165Q70 180 55 176Q40 173 25 176Q10 180 10 165V151Q15 146 10 141V96Q15 90 10 85V64C10 46 27 42 27 32Z';
</script>

<svg
  class={['pack', { cola, bottle, small: d.ml === 250 }]}
  viewBox="0 0 80 180"
  preserveAspectRatio="none"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{id}-steel">
      <stop stop-color="#747c86" /><stop offset=".09" stop-color="#eaedf1" /><stop
        offset=".19"
        stop-color="#9199a2"
      /><stop offset=".36" stop-color="white" /><stop offset=".7" stop-color="#b3bbc2" /><stop
        offset=".9"
        stop-color="#717b83"
      /><stop offset="1" stop-color="#dbe4e7" />
    </linearGradient>
    <linearGradient id="{id}-light">
      <stop stop-opacity=".47" /><stop offset=".045" stop-color="white" stop-opacity=".19" /><stop
        offset=".1"
        stop-opacity=".09"
      /><stop offset=".24" stop-color="white" stop-opacity=".35" /><stop
        offset=".36"
        stop-color="white"
        stop-opacity=".06"
      /><stop offset=".65" stop-opacity="0" /><stop offset=".89" stop-opacity=".29" /><stop
        offset=".96"
        stop-color="white"
        stop-opacity=".19"
      /><stop offset="1" stop-opacity=".45" />
    </linearGradient>
    <pattern
      id="{id}-print"
      width="22"
      height="32"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(28)"
    >
      <path
        d="M11 0Q31 16 11 32Q-9 16 11 0Zm0 5q12 10 0 20q-12-10 0-20M0 2l5 6M22 2l-5 6M0 29l5-6M22 29l-5-6"
        fill="none"
        stroke={d.ink}
        stroke-width="1"
      />
      <circle cx="11" cy="16" r="2" fill={d.ink} />
    </pattern>
    <clipPath id="{id}-shape"><path d={bottle ? pet : can} /></clipPath>
  </defs>
  <g clip-path="url(#{id}-shape)">
    <path fill={d.colour} d="M0 0H80V180H0Z" />
    {#if bottle}
      <path fill="#fff" d="M0 70H80V143H0Z" />
      <path
        fill="none"
        stroke="#fff8"
        stroke-width="1.5"
        d="M10 63H70M10 67H70M10 151H70M10 155H70M10 159H70M23 31H57"
      />
      <path fill={d.colour} d="M23 80L58 74L49 88H33L19 77L39 81L52 77L40 85Z" />
      <text y="100" font-size="11" fill="#1d2331">paper boat</text>
      <text y="111" font-size="7" fill={d.colour}>sparkling</text>
      {#each [22, 34, 46, 57] as x}
        <circle cx={x} cy={129 + (x % 8)} r="9" fill={d.colour} stroke="white" /><circle
          cx={x - 3}
          cy={126 + (x % 8)}
          r="2"
          fill="#fff9"
        />
      {/each}
      <path
        fill="#80ae25"
        d="M39 127Q38 111 54 114Q55 123 39 127M37 126Q21 124 24 116Q36 116 37 126"
      />
    {:else if cola}
      <path fill="#fff" opacity=".9" d="M0 135Q25 113 47 123T80 114V120Q65 137 46 129T0 140" />
      <g fill={d.ink} transform="rotate(-12 40 90)">
        <text y="58" font-size="15" font-style="italic">
          {d.id === 'diet' ? 'Diet' : d.id === 'zero' ? 'Zero' : 'Classic'}
        </text>
        <text
          y="105"
          font-size="50"
          textLength="70"
          lengthAdjust="spacingAndGlyphs"
          style="font-family:Georgia,serif;font-weight:900;font-style:italic"
        >
          Coke
        </text>
      </g>
      <text y="149" font-size="6.5" fill={d.ink}>
        {d.id === 'red' ? 'ORIGINAL TASTE' : 'NO SUGAR'}
      </text>
    {:else}
      <path fill="url(#{id}-print)" opacity=".21" d="M0 0H80V180H0Z" />
      <path
        fill={d.ink}
        d="M14 45L24 36L39 63L53 36L65 43L58 96L49 101L52 59L39 82L28 59L31 103L21 94Z"
      />
      <path fill={d.colour} d="M35 92L44 72L41 88H47L36 108L40 92Z" />
      <text
        y="120"
        font-size="14"
        textLength="58"
        lengthAdjust="spacingAndGlyphs"
        fill={d.id === 'black' ? 'white' : d.ink}
      >
        MONSTER
      </text>
      <text y="131" font-size="7.5" fill={d.ink}>{d.name.toUpperCase()}</text>
      <text y="24" font-size="6.3" fill={d.ink}>{d.sugar === 0 ? 'ZERO SUGAR' : 'ENERGY'}</text>
    {/if}
    {#if !bottle}
      <path fill="url(#{id}-steel)" d="M0 0H80V10Q40 13 0 10ZM0 166Q40 169 80 166V180H0Z" />
      <text y="159" font-size="6.5" fill={d.ink}>{d.ml} ml</text>
    {/if}
    <path fill="url(#{id}-light)" d="M0 0H80V180H0Z" />
  </g>
  {#if bottle}
    <rect x="24" y="3" width="32" height="17" rx="3" fill="#26253f" />
    <rect x="24" y="3" width="32" height="17" rx="3" fill="url(#{id}-light)" />
  {:else}
    {#each [4, 172] as y}<rect
        x="12"
        {y}
        width="56"
        height="4"
        rx="2"
        fill="url(#{id}-steel)"
        stroke="#565960"
        stroke-width=".6"
      />{/each}
  {/if}
</svg>

<style>
  .pack {
    display: block;
    height: var(--size, 48px);
    width: calc(var(--size, 48px) * 0.47);
    flex: none;
    filter: drop-shadow(1px 2px 1px #0a253623);
  }
  .cola {
    height: calc(var(--size, 48px) * 0.87);
  }
  .bottle {
    height: calc(var(--size, 48px) * 1.12);
  }
  .small {
    height: calc(var(--size, 48px) * 0.85);
  }
  text {
    text-anchor: middle;
    transform: translateX(40px);
    font-family: Arial, sans-serif;
    font-weight: 900;
  }
</style>
