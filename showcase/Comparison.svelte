<script lang="ts">
  import CurrentPlan from '../site/ui/CurrentPlan.svelte'
  import SavingsSummary from '../site/ui/SavingsSummary.svelte'
  import { savingsSummary } from '../site/ui/savings.ts'
  import type { Reference } from '../site/ui/household.ts'
  import { compare } from './savings.ts'
  import { examples } from './generated/cases.ts'
  import { chargingSteps } from '../site/ui/charging.ts'
  import { picks, disputedTimer } from './routines.ts'
  import { solarRates, batteryRates } from './rates.ts'
  import { cents, describePrice } from '../site/ui/prices.ts'
  import { amount, energy, type Row } from '../site/html.ts'
  import { daily } from '../site/words.ts'
  import type { Query } from '../src/national/request.ts'
  import ShortlistFilter from '../site/ui/ShortlistFilter.svelte'
  import PriceLegend from '../site/ui/PriceLegend.svelte'
  import PlanTable from '../site/ui/PlanTable.svelte'
  import RoutineChoice from '../site/ui/RoutineChoice.svelte'
  import RoutineSummary from '../site/ui/RoutineSummary.svelte'

  function winterSteps(row: Row) {
    return chargingSteps(row.timeline.find((t) => t.period === 'winter')?.bands ?? [])
  }
  let { scenario, initial = null }: { scenario: keyof typeof examples; initial?: Reference } =
    $props()
  let current = $derived(initial)
  let disputed = $derived(scenario === 'disputed')
  let solar = $derived(scenario === 'solar')
  let prices = $derived(solar ? solarRates : batteryRates)
  let strategy = $state<Query['strategy']>('balanced')
  let editable = $derived(scenario === 'disputed' ? null : compare(scenario, strategy, current))
  let model = $derived(editable ?? examples.disputed)
  let reference = $derived(editable?.reference ?? null)
  let supply = $derived({
    postcode: '5000',
    solar,
    distributor: solar ? 'Example network' : 'Local',
  })
  let rows = $derived(model.comparison.displayKeys.map((key) => model.versions[key]!))
  let starred = $state<string[]>([])
  let filter = $state<HTMLButtonElement>()
  let shortlist = $state(false)
  let shown = $derived(shortlist ? rows.filter((r) => starred.includes(r.facts.key)) : rows)
  let savings = $derived.by(() => {
    if (!editable || !reference) return null
    // Keep the worker's exact order even if the current plan is cheapest.
    const alternatives = shown.filter((row) => row.facts.key !== reference.key)
    const key = editable.comparison.comparableKeys.find((key) =>
      alternatives.some((row) => row.facts.key === key),
    )
    const row = key ? editable.versions[key] : alternatives[0]
    if (!row) return null
    const result = savingsSummary(editable, row)
    // Evening Boost is the only stored-sale offer here. The routine already
    // asks about the exact rate and cap when that plan wins summer.
    if (result && summary.check) return { ...result, saleCheck: '' }
    return result
  })
  let schedules = $derived(shown.map(prices))
  let hasBoost = $derived(schedules.some((bands) => bands.some((band) => band.boost)))
  let summary = $derived(
    scenario === 'disputed' ? disputedTimer() : picks(scenario, strategy, shortlist),
  )
  function toggleStar(key: string) {
    if (shortlist && starred.includes(key)) filter?.focus()
    starred = starred.includes(key) ? starred.filter((k) => k !== key) : [...starred, key]
  }
  const headings = {
    solar: 'Adelaide example',
    winter: 'Winter plan comparison',
    disputed: 'Midday charging',
  }
  const hints = {
    balanced: 'Add an early top-up when it cuts your evening costs.',
    'set-and-forget': 'Use the midday timer only. Buy any extra power in the evening.',
    'maximise-earnings': 'Without solar to sell, this works like Balanced for this home.',
  }
  const solarHints = {
    balanced: 'Offer half your spare solar for evening sales.',
    'set-and-forget': 'Use midday top-ups and skip scheduled evening sales.',
    'maximise-earnings':
      'Offer all spare solar for sale when the evening price makes it worthwhile.',
  }
</script>

<div class="enket">
  <header>
    <div class="wrap">
      <strong>
        <svg viewBox="0 0 30 30" aria-hidden="true">
          <circle cx="15" cy="14" r="12" fill="var(--sun)" /><path
            d="M1 19h12l4-5h12M3 24h14l4-5h8"
            fill="none"
            stroke="var(--ink)"
            stroke-width="3"
          />
        </svg>enket
      </strong>
      <span>{disputed ? '3062 · AusNet' : '5000 · Adelaide'}</span>
      <span>Example home</span>
    </div>
  </header>
  <main class="wrap">
    <h1>{headings[scenario]}</h1>
    <p class="home">{solar ? '10 kW solar' : 'No solar'} · 32 kWh usable battery · Local time</p>
    {#if !disputed}
      <div class="routine">
        <RoutineChoice bind:value={strategy} />
        <p>{solar ? solarHints[strategy] : hints[strategy]}</p>
      </div>
    {/if}
    <RoutineSummary {...summary} />

    {#if editable}
      <div class={['current', { paired: !!savings }]}>
        <CurrentPlan
          versions={editable.versions}
          zone="Australia/Adelaide"
          {supply}
          {current}
          onchange={(choice) => (current = choice)}
        />
        {#if savings}<SavingsSummary summary={savings} />{/if}
      </div>
    {/if}
    <section aria-label="Plan comparison">
      <div class="tools">
        <h2>{disputed ? 'Listed window' : 'Plan rates'}</h2>
        {#if shown.length}
          <div class="key"><PriceLegend {schedules} /></div>
        {/if}
        <ShortlistFilter count={starred.length} bind:pressed={shortlist} bind:button={filter} />
      </div>
      <p class="caption">
        {#if disputed}
          The dashed window shows possible hours only. The listing gives no price unit.
        {:else if solar}
          {hasBoost ? '* ' : ''}Check permission to sell stored solar. Rates include GST. Negative
          totals are credits.
        {:else}
          Listed rates before GST. Totals include GST. Stripes mark hours outside the example.
        {/if}
      </p>
      {#if shown.length}
        <PlanTable
          rows={shown}
          {reference}
          {prices}
          period={disputed ? 'june' : 'winter'}
          {starred}
          {toggleStar}
          {description}
          {details}
        />
      {:else}
        <p class="empty">
          No plans starred. <button
            type="button"
            onclick={() => {
              shortlist = false
              filter?.focus()
            }}
          >
            Show all plans
          </button>
        </p>
      {/if}
    </section>
    <p class="footer">
      Synthetic examples only · Eligibility unconfirmed · Expand a plan for its hours and rates.
    </p>
  </main>
</div>

{#snippet description(row: Row)}
  {#if solar && row.summer}
    {#each prices(row).filter((b) => b.boost) as sale}
      {cents(sale.priceAUDPerKWh)} for the first {sale.tier?.firstKWh} kWh of stored solar at
      <span class="hours">{sale.from}–{sale.until}</span>, then {cents(
        sale.tier?.excessAUDPerKWh ?? null,
      )}.
      {#if !row.summer.effort.includes('stored-sale')}Evening sales are off.{/if}
    {:else}
      {#if row.facts.kind === 'recurring' && row.facts.schedule}
        Sell spare solar directly for {cents(row.facts.schedule.sell.default)}/kWh.
      {/if}
    {/each}
  {:else if row.winter}
    {#if row.winter.effort.includes('paid-refill')}
      Top up at {winterSteps(row).find((step) => step.action === 'paid-refill')?.from} instead of buying
      power at the evening rate.
    {:else}
      Charge at midday and buy {energy(row.winter.peakKWh)} in the evening.
    {/if}
  {:else}
    The retailer advertises free hours, but the listing shows a price.
  {/if}
{/snippet}

{#snippet details(row: Row)}
  <h3>How we worked this out</h3>
  {#if row.winter && row.facts.kind === 'recurring'}
    <p>
      Winter covers April to September. The house uses {energy(row.winter.freeHouseKWh)} of the shared
      24 kWh first. The price above that limit is unknown.
    </p>
    <ul>
      {#each prices(row) as band}
        <li>{band.track === 'buy' ? 'Buy' : 'Sell'} · {describePrice(band)}</li>
      {/each}
    </ul>
    {#if solar && row.summer}
      <p>
        In summer the home exports {energy(row.summer.directSolarKWh)} directly and {energy(
          row.summer.storedSolarKWh,
        )} from the battery per day. Check export rights and limits. In winter solar supplies {energy(
          row.winter.solarChargeKWh,
        )} to the battery before grid charging.
      </p>
    {/if}
    <p>
      Winter charging from the grid
      {#each winterSteps(row) as step}
        {step.action === 'paid-refill' ? 'Paid top-up' : 'Free refill'} · {energy(step.kWh)} at {step.from}–{step.until}.
      {/each}
    </p>
    <p>
      The battery delivers {energy(row.winter.deliveredKWh)} after 5% loss each way. We keep 3.2 kWh in
      reserve.
    </p>
    <p>
      Daily supply ${row.facts.supplyAUD}
      {row.facts.purchaseGST === 'included' ? 'including' : 'before'} GST. Purchases {amount(
        row.winter.purchasesAUD,
      )} including GST. Total {daily(row.winter)} per winter day.
    </p>
    <p>
      Year from {row.period?.from} to {row.period?.through}. Both plans assume no separate hot water
      circuit. No whole-home import limit is set.
    </p>
  {:else if row.facts.kind === 'dated'}
    <p>
      The listing says {row.facts.listedPrice} without a unit. We can’t verify a free allocation or estimate
      a cost.
    </p>
    <p>
      No whole-home import limit is set. The inverter and battery still limit charging. The retailer
      still needs to confirm access.
    </p>
  {/if}
  <p>
    Plan ID {row.facts.planId} · {row.facts.distributor} · Reviewed {row.facts.reviewedAt.slice(
      0,
      10,
    )}. Check your meter and network tariff.
  </p>
{/snippet}

<style>
  .hours {
    white-space: nowrap;
  }
  .enket {
    min-height: 100vh;
  }
  .wrap {
    max-width: 82rem;
    margin-inline: auto;
    padding-inline: var(--gutter);
  }
  header {
    background: var(--ink);
    color: var(--surface);
  }
  header .wrap,
  .routine,
  .tools {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.65rem 1rem;
  }
  header .wrap,
  .tools {
    justify-content: space-between;
  }
  header .wrap {
    min-height: 3.5rem;
    font-size: 0.875rem;
    font-weight: 600;
  }
  header strong {
    font-size: 1.6rem;
    font-weight: 900;
    letter-spacing: -0.055em;
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }
  header svg {
    width: 1.875rem;
  }
  main {
    padding-block: 1.5rem 3rem;
  }
  h1 {
    font-size: clamp(1.5rem, 3vw, 2.25rem);
    letter-spacing: -0.04em;
    line-height: 1.18;
    font-weight: 800;
  }
  .home,
  .routine p,
  .caption,
  .footer {
    color: var(--secondary);
    font-size: 0.9375rem;
  }
  .home {
    margin: 0.3rem 0 1.1rem;
  }
  .current {
    display: grid;
    gap: 1rem;
    margin-block: 1rem;
  }
  @container (min-width:59rem) {
    .paired {
      grid-template-columns: minmax(15rem, 1fr) 2.6fr;
      align-items: center;
    }
  }
  .routine {
    margin-bottom: 1rem;
  }
  section {
    margin-top: 1.25rem;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    background: var(--surface);
    overflow: clip;
  }
  .tools {
    padding: 0.9rem 1.25rem 0.25rem;
  }
  h2 {
    font-size: 1.25rem;
    letter-spacing: -0.025em;
  }
  h3 {
    font-size: 1rem;
  }
  @container (max-width:40rem) {
    .key {
      order: 1;
      width: 100%;
    }
  }
  .caption {
    padding: 0 1.25rem 0.85rem;
  }
  .empty button {
    font-weight: 700;
    font-size: 0.875rem;
    color: var(--green);
    padding: 0.45rem 0.85rem;
    border: 1px solid var(--green);
    border-radius: 2rem;
  }
  .empty button:hover {
    background: var(--green);
    color: var(--surface);
  }
  .empty {
    padding: 1rem;
  }
  .footer {
    margin-top: 1rem;
  }
  ul {
    padding-left: 1.25rem;
  }
  h3 + p,
  p + p {
    margin-top: 0.5rem;
  }
  @container (max-width: 35rem) {
    header .wrap {
      gap: 0.4rem;
      font-size: 0.75rem;
      min-height: 2.875rem;
    }
    header strong {
      font-size: 1.25rem;
    }
    header svg {
      width: 1.5rem;
    }
    main {
      padding-block: 1rem;
    }
    .home,
    .routine p,
    .caption,
    .footer {
      font-size: 0.85rem;
    }
    .home {
      margin-bottom: 0.6rem;
    }
    .routine {
      gap: 0.45rem;
      margin-bottom: 0.6rem;
    }
    .tools {
      padding: 0.65rem 0.75rem 0.25rem;
    }
    .caption {
      padding: 0 0.75rem 0.65rem;
    }
    section {
      margin-top: 0.75rem;
    }
    h2 {
      font-size: 1.0625rem;
    }
  }
</style>
