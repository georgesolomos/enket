<script lang="ts">
  import { describePeriod, sides, title, type HouseholdRates } from './household.ts'

  import { householdPeriods } from '../../src/national/request.ts'
  let { rates, solar }: { rates: HouseholdRates; solar: boolean } = $props()
</script>

<div>
  <strong>Household rates · {rates.name}</strong>
  <p>Supply ${rates.supplyAUD}/day · Ordinary ${rates.usageAUDPerKWh}/kWh</p>
  {#each sides as side}
    {#if solar || side === 'buy'}
      {#each householdPeriods(rates)[side] as row}
        <p>{title[side]} · {describePeriod(row)}</p>
      {/each}
    {/if}
  {/each}
  {#if solar}
    {#if rates.directAUDPerKWh !== undefined}
      <p>Solar feed-in ${rates.directAUDPerKWh}/kWh</p>
    {:else}
      <p>
        Solar feed-in unknown outside any Sell periods. Exports in those hours leave costs unpriced.
      </p>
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
