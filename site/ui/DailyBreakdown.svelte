<script lang="ts">
  import type { Day, Row } from '../model.ts'
  import { energy } from '../format.ts'
  import { dailySupply, lineAmount, dayTotal, type DetailHome } from './details.ts'
  let {
    facts,
    summer,
    winter,
    home,
  }: {
    facts: Extract<Row['facts'], { kind: 'recurring' }>
    summer: Day
    winter: Day
    home: DetailHome
  } = $props()
  let days = $derived([summer, winter])
  let supply = $derived(dailySupply(facts))
  let activity = $derived(
    [
      { label: 'Home in free hours', values: days.map((d) => d.freeHouseKWh) },
      { label: 'Free refill', values: days.map((d) => d.freeChargeKWh) },
      { label: 'Paid top-up', values: days.map((d) => d.paidChargeKWh) },
      { label: 'Solar stored for home', values: days.map((d) => d.solarChargeKWh) },
      { label: 'Battery to home', values: days.map((d) => d.deliveredKWh) },
      { label: 'Evening purchases', values: days.map((d) => d.peakKWh) },
      { label: 'Dedicated circuit', values: days.map((d) => d.dedicatedKWh ?? '0') },
      { label: 'Overnight purchases', values: days.map((d) => d.overnightKWh) },
      { label: 'Direct solar exports', values: days.map((d) => d.directSolarKWh) },
      { label: 'Stored solar sold', values: days.map((d) => d.storedSolarKWh) },
    ].filter((line) => line.values.some((v) => v === null || Number(v) > 0)),
  )
</script>

{#snippet headings(label: string)}
  <thead>
    <tr><th scope="col">{label}</th><th scope="col">Summer</th><th scope="col">Winter</th></tr>
  </thead>
{/snippet}
{#snippet line(label: string, values: string[], total = false)}
  <tr class={{ total }}>
    <th scope="row">{label}</th>
    {#each values as value, i (i)}
      <td><span aria-hidden="true">{i === 0 ? 'Summer' : 'Winter'}</span>{value}</td>
    {/each}
  </tr>
{/snippet}

<div class="tables">
  <div>
    <table aria-label="Average daily costs">
      {@render headings('Cost per day')}
      <tbody>
        {@render line(
          facts.automatic?.peak ? 'Supply and demand' : 'Supply',
          days.map((d) => (d.fixedAUD === undefined ? supply : lineAmount(d.fixedAUD, 'charge'))),
        )}
        {@render line(
          'Electricity bought',
          days.map((d) => lineAmount(d.purchasesAUD, 'charge')),
        )}
        {#if facts.payment || facts.automatic?.guaranteed || facts.schedule?.rebate}
          {@render line(
            facts.payment ? 'Payment discount' : 'Guaranteed discount',
            days.map((d) => lineAmount(d.paymentDiscountAUD, 'credit')),
          )}
        {/if}
        {#if facts.reward}
          {@render line(
            'Evening reward',
            days.map((d) => lineAmount(d.lowImportRewardAUD, 'credit')),
          )}
        {/if}
        {#if home.solar}
          {@render line(
            'Export credit',
            days.map((d) => lineAmount(d.creditAUD, 'credit')),
          )}
        {/if}
        {@render line('Net per day', days.map(dayTotal), true)}
      </tbody>
    </table>
    <p>We round each daily average separately.</p>
  </div>
  {#if activity.length}
    <div>
      <table aria-label="Average daily energy">
        {@render headings('Energy per day')}
        <tbody>
          {#each activity as item (item.label)}
            {@render line(
              item.label,
              item.values.map((value) => energy(value)),
            )}
          {/each}
        </tbody>
      </table>
      <p>Summer runs from October to March and winter from April to September.</p>
    </div>
  {/if}
</div>

<style>
  .tables {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2rem;
  }
  .tables > div {
    container-type: inline-size;
    min-width: 0;
  }
  @container (max-width:44rem) {
    .tables {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.85rem;
    }
  }
  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 0.9rem;
    line-height: 1.3;
    table-layout: fixed;
  }
  th,
  td {
    text-align: right;
    padding: 0.34rem 0.25rem;
    border-bottom: 1px solid var(--rule);
  }
  th:first-child {
    text-align: left;
    width: 42%;
    padding-left: 0;
  }
  td:last-child,
  th:last-child {
    padding-right: 0;
  }
  th {
    font-weight: 600;
  }
  thead th,
  .total th,
  .total td {
    font-weight: 850;
    color: var(--green);
  }
  thead th:first-child {
    font-size: 1.02rem;
  }
  td span {
    display: none;
  }
  p {
    margin-top: 0.4rem;
    font-size: 0.8125rem;
    color: var(--secondary);
  }

  @container (max-width:22rem) {
    table {
      font-size: 0.8125rem;
    }
    th:first-child {
      width: 39%;
    }
    th,
    td {
      padding-inline: 0.125rem;
    }
    thead th:first-child {
      font-size: 0.875rem;
    }
  }
  @container (max-width:15rem) {
    table,
    thead,
    tbody,
    tr,
    th,
    td {
      display: block;
    }
    th:first-child {
      width: auto;
    }
    thead th:not(:first-child) {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    tbody th {
      border: 0;
      font-weight: 800;
    }
    td {
      display: flex;
      justify-content: space-between;
      gap: 0.2rem;
      flex-wrap: wrap;
    }
    td span {
      display: inline;
      color: var(--secondary);
      font-weight: 500;
    }
  }
</style>
