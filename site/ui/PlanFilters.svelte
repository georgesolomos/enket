<script lang="ts">
  import FilterToggle from './FilterToggle.svelte'
  import ShortlistFilter from './ShortlistFilter.svelte'
  import { defaultTariff, type HouseholdTariff } from './usage.ts'

  let {
    solar,
    battery,
    count,
    inline = false,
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
    inline?: boolean
    rates?: HouseholdTariff['rates']
    shortlistButton?: HTMLButtonElement | undefined
    noVppOnly?: boolean
    freeHoursOnly?: boolean
    eveningBoostOnly?: boolean
    shortlistOnly?: boolean
  } = $props()

  let excludeRequiredVpp = $derived(battery && noVppOnly)
  let filterEvening = $derived(solar && battery && eveningBoostOnly)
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
  <ShortlistFilter {count} bind:button={shortlistButton} bind:pressed={shortlistOnly} />
  {#if rates !== 'any' || excludeRequiredVpp || freeHoursOnly || filterEvening || shortlistOnly}
    <button class={['clear', { inline }]} type="button" aria-label="Clear filters" onclick={clear}>
      Clear
    </button>
  {/if}
</div>

<style>
  [role='group'] {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  @container (17rem <= width <= 27rem) {
    .clear {
      grid-column: 1/-1;
    }
    [role='group'] {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.32rem;
    }
  }
  @container (17rem <= width <= 40rem) {
    .clear.inline {
      position: absolute;
      grid-column: auto;
      width: 3.25rem;
      padding-inline: 0;
      top: 0.125rem;
      right: 0.5rem;
    }
  }
  .clear {
    color: var(--green);
    font-weight: 700;
    font-size: 0.875rem;
    text-decoration: underline;
    text-underline-offset: 0.15em;
    min-height: 2.75rem;
    padding-inline: 0.5rem;
  }
</style>
