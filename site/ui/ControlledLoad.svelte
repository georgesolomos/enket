<script lang="ts">
  import { defaultTariff, type HouseholdTariff } from './usage.ts'
  import SegmentedSelector from './SegmentedSelector.svelte'

  let {
    separate = false,
    circuit = $bindable(defaultTariff.circuit),
  }: {
    separate?: boolean
    circuit?: HouseholdTariff['circuit']
  } = $props()
</script>

<div>
  <SegmentedSelector
    name="circuit"
    label="Controlled load"
    options={[...(separate ? [['unsure', 'Unsure'] as const] : []), ['yes', 'Yes'], ['no', 'No']]}
    bind:value={circuit}
    hint="Do you have a separate circuit for something like off-peak hot water? Check your bill for a controlled load charge."
  />
  <p role="status">
    {circuit === 'yes' && !separate
      ? 'We can’t compare whole-home costs with a controlled load.'
      : ''}
  </p>
</div>

<style>
  div {
    display: grid;
    gap: 0.5rem 1.5rem;
    align-items: center;
  }
  @container (min-width: 44rem) {
    div {
      grid-template-columns: minmax(0, 28rem) 1fr;
    }
  }
  p {
    font-size: 0.875rem;
    color: var(--check);
    font-weight: 700;
  }
  p:empty {
    position: absolute;
  }
</style>
