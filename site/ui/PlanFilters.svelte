<script lang="ts">
  import Retailers from './Retailers.svelte'
  import FilterToggle from './FilterToggle.svelte'
  import ShortlistFilter from './ShortlistFilter.svelte'
  import { defaultTariff, type HouseholdTariff } from './usage.ts'

  let {
    solar,
    battery,
    count,
    brands,
    hiddenRetailers = $bindable(),
    rates = $bindable(defaultTariff.rates),
    shortlistButton = $bindable(),
    noVppOnly = $bindable(false),
    freeHoursOnly = $bindable(false),
    eveningBoostOnly = $bindable(false),
    shortlistOnly = $bindable(false),
  }: {
    solar: boolean
    battery: boolean
    count: number
    brands: Map<string, number>
    hiddenRetailers: string[]
    rates?: HouseholdTariff['rates']
    shortlistButton?: HTMLButtonElement | undefined
    noVppOnly?: boolean
    freeHoursOnly?: boolean
    eveningBoostOnly?: boolean
    shortlistOnly?: boolean
  } = $props()

  let freeWindow = $state<HTMLButtonElement>()
  export function clear() {
    freeWindow?.focus()
    rates = 'any'
    noVppOnly = false
    freeHoursOnly = false
    eveningBoostOnly = false
    shortlistOnly = false
  }
</script>

<div role="group" aria-label="Combine filters">
  {#if battery}
    <FilterToggle label="No required VPP" bind:pressed={noVppOnly} />
  {/if}
  <FilterToggle
    label={battery ? 'Free charging' : 'Free window'}
    bind:pressed={freeHoursOnly}
    bind:button={freeWindow}
  />
  {#if solar && battery}
    <FilterToggle label="Evening boost" bind:pressed={eveningBoostOnly} />
  {/if}
  <Retailers {brands} bind:hidden={hiddenRetailers} />
  <ShortlistFilter {count} bind:button={shortlistButton} bind:pressed={shortlistOnly} />
</div>

<style>
  [role='group'] {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  @container (17rem <= width <= 27rem) {
    [role='group'] {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.32rem;
    }
  }
</style>
