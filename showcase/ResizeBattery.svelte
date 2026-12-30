<script lang="ts">
  import SystemSettings from '../site/ui/SystemSettings.svelte'
  let {
    solar,
    battery,
    open = true,
  }: { solar: boolean; battery: boolean; open?: boolean } = $props()
  let usableKWh = $state(32)
</script>

<label>
  Usable battery
  <select bind:value={usableKWh}>
    {#each [32, 13.5, 9.5] as capacity}
      <option value={capacity}>{capacity} kWh</option>
    {/each}
  </select>
</label>
<SystemSettings {solar} {battery} {open} {usableKWh} />

<style>
  label {
    color: var(--green);
    font-weight: 750;
  }
  select {
    font: inherit;
    color: var(--ink);
    padding: 0.45rem;
    min-height: 2.75rem;
    background: var(--surface);
    border: 1px solid var(--field-border);
    border-radius: var(--field-radius);
    margin-left: 0.5rem;
  }
</style>
