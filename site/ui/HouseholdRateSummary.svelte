<script lang="ts">
  import type { HouseholdRates } from './household.ts'

  let { rates, solar }: { rates: HouseholdRates; solar: boolean } = $props()
</script>

<div>
  <strong>Household rates · {rates.name}</strong>
  <p>Supply ${rates.supplyAUD}/day · Ordinary ${rates.usageAUDPerKWh}/kWh</p>
  {#if rates.peakAUDPerKWh}
    <p>4–8 pm ${rates.peakAUDPerKWh}/kWh</p>
  {:else}
    <p>4–8 pm uses the ordinary rate.</p>
  {/if}
  {#if solar}
    {#if rates.directAUDPerKWh !== undefined}
      <p>Solar feed-in ${rates.directAUDPerKWh}/kWh</p>
    {:else}
      <p>Solar feed-in unknown. We can’t estimate savings for days you export solar.</p>
    {/if}
  {/if}
</div>

<style>
  div {
    color: var(--secondary);
    font-size: 0.875rem;
  }
  strong {
    color: var(--green);
    font-size: 1rem;
    font-weight: 800;
  }
</style>
