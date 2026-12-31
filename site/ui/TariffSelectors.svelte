<script lang="ts">
  import { defaultTariff, type HouseholdTariff } from './usage.ts'
  import SegmentedSelector from './SegmentedSelector.svelte'

  let {
    usage = $bindable(defaultTariff.rates),
    circuit = $bindable(defaultTariff.circuit),
  }: {
    usage?: HouseholdTariff['rates']
    circuit?: HouseholdTariff['circuit']
  } = $props()
</script>

<div class="tariffs">
  <SegmentedSelector
    name="usage"
    label="Usage rates"
    options={[
      ['timed', 'Time of use'],
      ['single', 'Single rate'],
      ['any', 'Any'],
    ]}
    bind:value={usage}
  />
  <SegmentedSelector
    name="circuit"
    label="Controlled load"
    options={[
      ['yes', 'Yes'],
      ['no', 'No'],
    ]}
    bind:value={circuit}
    hint="For example, hot water billed separately."
  />
  <p role="status">
    {circuit === 'yes' ? 'We can’t compare whole-home costs with a controlled load.' : ''}
  </p>
</div>

<style>
  .tariffs {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem 1.5rem;
    flex-wrap: wrap;
  }
  p {
    max-width: 22rem;
    font-size: 0.875rem;
    color: var(--check);
    font-weight: 700;
    align-self: center;
  }
  p:empty {
    position: absolute;
  }
  @container (max-width: 41rem) {
    .tariffs {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
