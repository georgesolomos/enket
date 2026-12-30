<script lang="ts">
  import type { Snippet } from 'svelte'
  import EnketHeader from './ui/EnketHeader.svelte'
  import type { Model } from './model.ts'
  import { amount, words, energy } from './format.ts'
  import { planDate } from './ui/details.ts'

  import PlanDetails from './ui/PlanDetails.svelte'
  import { offerGuide, listedPrices, restrictions } from './offers.ts'
  let {
    postcode,
    distributor,
    area,
    comparison,
    catalogueNotice,
    onchangehome,
  }: {
    postcode: string
    distributor: string
    area?: string
    comparison: Model
    catalogueNotice?: Snippet
    onchangehome: () => void
  } = $props()
  let heading: HTMLHeadingElement
  let home = $derived(comparison.assumptions)

  export function focusHeading() {
    heading.focus({ preventScroll: true })
  }
</script>

<EnketHeader location={postcode + ' · ' + distributor} {onchangehome} />
<main>
  {@render catalogueNotice?.()}
  <h1 tabindex="-1" bind:this={heading}>Compare plans</h1>
  <p>
    {home.solar ? home.solarKW + ' kW solar' : 'No solar'} · {home.battery
      ? home.usableKWh + ' kWh usable battery'
      : 'No battery'}
  </p>
  {#each comparison.comparison.matchingKeys as key (key)}
    {let row = $derived(comparison.versions[key]!)}
    <article aria-label={row.label}>
      <p class="network">
        {distributor}{area ? ' · ' + area : ''}
      </p>
      <h2>{row.label}</h2>
      {#if row.facts.kind === 'recurring'}
        <p>{restrictions(row)}</p>
        {#if row.status !== 'review-inactive'}
          <details>
            <summary>{row.label} details</summary>
            <PlanDetails
              {row}
              {home}
              guide={offerGuide(row, home)}
              bands={listedPrices(row, home)}
            />
          </details>
        {/if}
      {:else if row.datedExamples}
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
            Price disputed. The listing conflicts with the free claim and lacks a price unit. Wait
            before setting a timer. Ask the retailer for the price per kWh and the shared daily
            limit.
          </p>
        {:else}
          <p>
            The listed hours can shift with daylight saving. Check whether you qualify for the
            conditional hours before setting a timer.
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
      {#if row.annualAUD.status === 'indicative'}
        <p>Estimated yearly cost · {amount(row.annualAUD.value)}</p>
      {:else if row.annualAUD.status === 'held'}
        <p class="held">Yearly estimate unavailable · {words(row.annualAUD.reasons)}</p>
      {/if}
    </article>
  {/each}
  <p>Fictional example only · Eligibility unconfirmed</p>
</main>

<style>
  main {
    max-width: 40rem;
    margin: 3rem auto;
    padding-inline: var(--gutter);
  }
  h1,
  h2 {
    line-height: 1.15;
    letter-spacing: -0.035em;
    margin-bottom: 0.45rem;
  }
  article {
    margin-block: 1.5rem 1rem;
    padding: clamp(1rem, 4vw, 2rem);
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
  }
  p {
    color: var(--secondary);
  }
  .network {
    font-weight: 750;
    margin-bottom: 0.35rem;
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
