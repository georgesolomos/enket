<script lang="ts">
  import type { Row, Model } from './model.ts'
  import { amount, words, energy } from './format.ts'
  import { planDate } from './ui/details.ts'
  let { row, home }: { row: Row; home: Model['assumptions'] } = $props()
</script>

{#if row.datedExamples}
  <p>Local hours for this offer</p>
  <dl>
    {#each [row.datedExamples.january, row.datedExamples.june] as day}
      {#if day.status === 'held'}
        <dt>{planDate(day.date, home.zone)}</dt>
        <dd>{words([day.reason])}</dd>
      {:else}
        <dt>{planDate(day.date, home.zone)}</dt>
        <dd>
          <span>{day.listedLocal.from}–{day.listedLocal.until} listed</span>
          {#if day.status === 'physical-only'}
            <span>{energy(day.charging.usefulInputKWh)} physical room only</span>
          {:else if day.charging.conditional}
            <span>{day.charging.from}–{day.charging.until} conditional</span>
          {:else}
            <span>Daily allowance unknown</span>
          {/if}
        </dd>
      {/if}
    {/each}
  </dl>
  {#if row.datedExamples.june.status === 'physical-only' || row.datedExamples.january.status === 'physical-only'}
    <p>
      Price disputed. The listing conflicts with the free claim and lacks a price unit. Wait before
      setting a timer. Ask the retailer for the price per kWh and the shared daily limit.
    </p>
  {:else}
    <p>
      The listed hours can shift with daylight saving. Check whether you qualify for the conditional
      hours before setting a timer.
    </p>
  {/if}
{:else if row.day}
  {#if row.day.unchangedPriceBasis === 'held-missing-unit'}
    <p>The listing is missing a price unit. Check the rate before comparing costs.</p>
  {:else if row.day.priceBasis === 'indicative-including-supply-and-gst'}
    <p>
      Example day with {row.day.generalUseKWh.midday +
        row.day.generalUseKWh.evening +
        row.day.generalUseKWh.night} kWh of grid purchases
    </p>
    <dl>
      <dt>Usual routine</dt>
      <dd>{amount(row.day.unchangedAUD)}</dd>
      <dt>Move {row.day.moveAppliances.kWh} kWh to midday</dt>
      <dd>{amount(row.day.moveAppliances.purchasesAUD)}</dd>
    </dl>
    <p>These estimates include supply and GST.</p>
  {/if}
{/if}
{#if row.shift?.comparison}
  {let shift = $derived(row.shift.comparison)}
  <p>Moving {shift.kWh} kWh · Energy component only</p>
  <dl>
    <dt>{shift.noon.from}–{shift.noon.until}</dt>
    <dd>{amount(shift.noonAUD)}</dd>
    <dt>{shift.evening.from}–{shift.evening.until}</dt>
    <dd>{amount(shift.eveningAUD)}</dd>
  </dl>
{/if}

{#if row.annualAUD.status === 'held'}
  <p class="held">Yearly estimate unavailable · {words(row.annualAUD.reasons)}</p>
{/if}

<style>
  p {
    color: var(--secondary);
  }
  dl {
    margin-block: 0.85rem;
    padding-block: 0.85rem;
    border-block: 1px solid var(--rule);
    display: grid;
    grid-template-columns: 1fr minmax(0, max-content);
    gap: 0.35rem;
  }
  dd {
    font-weight: 800;
    text-align: right;
  }
  dd span {
    display: block;
  }
  .held {
    margin-top: 1rem;
    font-weight: 700;
    font-size: 0.94rem;
  }
  @container (max-width: 23rem) {
    dl {
      grid-template-columns: 1fr;
    }
    dd {
      text-align: left;
    }
  }
</style>
