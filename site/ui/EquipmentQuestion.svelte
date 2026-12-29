<script lang="ts">
  import YesNo from './YesNo.svelte'
  import CapacityField from './CapacityField.svelte'

  let {
    equipment,
    owned = $bindable(),
    size = $bindable(),
  }: {
    equipment: 'solar' | 'battery'
    owned?: boolean | undefined
    size?: number | undefined
  } = $props()
</script>

<div class="equipment">
  <YesNo
    name={equipment}
    question={equipment === 'solar' ? 'Do you have solar?' : 'Do you have a battery?'}
    bind:value={owned}
  />
  {#if owned}
    <CapacityField {equipment} bind:value={size} />
  {/if}
</div>

<style>
  .equipment {
    display: grid;
    gap: 0.625rem;
  }
</style>
