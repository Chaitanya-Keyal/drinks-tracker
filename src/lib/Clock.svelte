<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  let { value = $bindable() }: { value: string } = $props();
  // Phones open their own clock; desktop gets a plain 24-hour field.
  const touch = new MediaQuery('pointer: coarse', false);
  function commit(e: Event & { currentTarget: HTMLInputElement }) {
    if (e.currentTarget.checkValidity()) value = e.currentTarget.value;
  }
</script>

{#if touch.current}
  <input type="time" required {value} onchange={commit} />
{:else}
  <input
    type="text"
    required
    pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
    title="Use 24-hour time (HH:MM)"
    {value}
    onchange={commit}
  />
{/if}
