<script lang="ts">
  import FilterToggle from './FilterToggle.svelte'
  import ShortlistFilter from './ShortlistFilter.svelte'

  let {
    solar,
    battery,
    count,
    noVppOnly = $bindable(false),
    freeHoursOnly = $bindable(false),
    eveningBoostOnly = $bindable(false),
    shortlistOnly = $bindable(false),
  }: {
    solar: boolean
    battery: boolean
    count: number
    noVppOnly?: boolean
    freeHoursOnly?: boolean
    eveningBoostOnly?: boolean
    shortlistOnly?: boolean
  } = $props()

  let excludeRequiredVpp = $derived(battery && noVppOnly)
  let filterEvening = $derived(solar && battery && eveningBoostOnly)
  let freeWindow = $state<HTMLButtonElement>()
  function clear() {
    freeWindow?.focus()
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
  <FilterToggle label="Free window" bind:pressed={freeHoursOnly} bind:button={freeWindow} />
  {#if solar && battery}
    <FilterToggle label="Evening boost" bind:pressed={eveningBoostOnly} />
  {/if}
  <ShortlistFilter {count} bind:pressed={shortlistOnly} />
  {#if excludeRequiredVpp || freeHoursOnly || filterEvening || shortlistOnly}
    <button class="clear" type="button" aria-label="Clear filters" onclick={clear}>Clear</button>
  {/if}
</div>
<div role="status">
  {#if excludeRequiredVpp}
    <p>Plans where joining a virtual power plant (VPP) is optional can still appear.</p>
  {/if}
  {#if shortlistOnly && count === 0}
    <p>Turn off Shortlist and star a plan to add it here.</p>
  {/if}
</div>

<style>
  p {
    margin-top: 0.35rem;
    font-size: 0.875rem;
    color: var(--secondary);
  }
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
