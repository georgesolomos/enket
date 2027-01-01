<script lang="ts">
  import { amount } from '../format.ts'
  import { days, sides, title, type HouseholdRates } from './household.ts'

  import { cents } from './prices.ts'
  import { householdPeriods } from '../../src/national/request.ts'
  let { rates, solar }: { rates: HouseholdRates; solar: boolean } = $props()
</script>

<div>
  <strong>Household rates · {rates.name}</strong>
  <p>Supply {amount(rates.supplyAUD)}/day · Ordinary {cents(rates.usageAUDPerKWh)}/kWh</p>
  {#each sides as side}
    {#if solar || side === 'buy'}
      {#each householdPeriods(rates)[side] as row}
        <p>
          {title[side]} · {days[row.days]}
          {row.from}–{row.until}{row.from > row.until ? ' next day' : ''} · {cents(row.price)}/kWh
          {#if row.allowance === 'uncapped'}
            · No cap
          {:else if row.allowance}
            for {row.allowance.firstKWh} kWh, then {cents(row.allowance.excess)}/kWh{/if}
        </p>
      {/each}
    {/if}
  {/each}
  {#if solar}
    {#if rates.directAUDPerKWh !== undefined}
      <p>Solar feed-in {cents(rates.directAUDPerKWh)}/kWh</p>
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
