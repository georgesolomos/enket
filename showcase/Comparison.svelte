<script lang="ts">
  import CurrentPlan from '../site/ui/CurrentPlan.svelte'
  import SavingsSummary from '../site/ui/SavingsSummary.svelte'
  import { savingsSummary } from '../site/ui/savings.ts'
  import type { Reference } from '../site/ui/household.ts'
  import { compare } from './savings.ts'
  import { examples } from './generated/cases.ts'
  import { chargingSteps } from '../site/ui/charging.ts'
  import SystemSettings from '../site/ui/SystemSettings.svelte'
  import { defaultSystem } from '../site/ui/system.ts'
  import HouseholdUsage from '../site/ui/HouseholdUsage.svelte'
  import { defaultUsage } from '../site/ui/usage.ts'
  import BatteryPreferences from '../site/ui/BatteryPreferences.svelte'
  import PlanPreferences from '../site/ui/PlanPreferences.svelte'
  import { defaultPlan, defaults, preset, type Preferences } from '../site/ui/preferences.ts'
  import { planPicks, otherRoutine, disputedTimer } from './routines.ts'
  import { solarRates, batteryRates } from './rates.ts'
  import PlanDetails from '../site/ui/PlanDetails.svelte'
  import { guideFor, discountGuide } from './plan-guide.ts'
  import { cents } from '../site/ui/prices.ts'
  import { energy, type Row } from '../site/html.ts'
  import ShortlistFilter from '../site/ui/ShortlistFilter.svelte'
  import PriceLegend from '../site/ui/PriceLegend.svelte'
  import PlanTable from '../site/ui/PlanTable.svelte'
  import RoutineSummary from '../site/ui/RoutineSummary.svelte'

  function winterSteps(row: Row) {
    return chargingSteps(row.timeline.find((t) => t.period === 'winter')?.bands ?? [])
  }
  let { scenario, initial = null }: { scenario: keyof typeof examples; initial?: Reference } =
    $props()
  let current = $derived(initial)
  let disputed = $derived(scenario === 'disputed')
  let paymentExample = $derived(scenario === 'payment')
  let solar = $derived(scenario === 'solar' || paymentExample)
  let prices = $derived(scenario === 'solar' ? solarRates : batteryRates)
  let example = $derived(paymentExample ? { ...defaultUsage, overnightKWh: 9 } : defaultUsage)
  let usage = $derived(example)
  let plan = $state(defaultPlan)
  let profile = $derived.by(() => {
    if (paymentExample) return examples.payment.profile
    return solar ? examples.solar.balanced.profile : undefined
  })
  let system = $state(defaultSystem)
  function estimate(choices: Preferences) {
    return scenario === 'disputed' ? null : compare(scenario, choices, current, usage, system, plan)
  }
  let preferences = $state<Preferences>(defaults)
  let editable = $derived(estimate(preferences))
  let alternative = $derived.by(() => {
    // In Custom isolate sales without quietly restoring a grid timer.
    if (preferences.routine === 'custom') {
      if (!solar || !preferences.share) return editable
      return estimate({ ...preferences, share: 0 })
    }
    return estimate(preset(otherRoutine(preferences.routine)))
  })
  let model = $derived(editable ?? examples.disputed)
  let reference = $derived(editable?.reference ?? null)
  // Each synthetic comparison covers one network with at least one named offer.
  let supply = $derived({
    postcode: '5000',
    solar,
    distributor: Object.values(model.versions)[0]!.facts.distributor,
  })
  let rows = $derived(model.comparison.displayKeys.map((key) => model.versions[key]!))
  // Shortlisting never changes which preferences apply to the full comparison.
  let discounts = $derived(rows.some((r) => r.facts.kind === 'recurring' && r.facts.payment))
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
    // Each example has at most one stored-sale offer. Avoid asking twice
    // when the routine already flags its rate.
    if (result && summary.check && editable.comparison.leadingPair.status === 'indicative')
      return { ...result, saleCheck: '' }
    return result
  })
  let schedules = $derived(shown.map(prices))
  let hasBoost = $derived(schedules.some((bands) => bands.some((band) => band.boost)))
  let summary = $derived(
    editable && alternative ? planPicks(editable, alternative, shortlist) : disputedTimer(),
  )
  function toggleStar(key: string) {
    if (shortlist && starred.includes(key)) filter?.focus()
    starred = starred.includes(key) ? starred.filter((k) => k !== key) : [...starred, key]
  }
  const headings = {
    solar: 'Adelaide example',
    payment: 'Adelaide payment example',
    winter: 'Winter plan comparison',
    disputed: 'Midday charging',
  }
  let routineHint = $derived.by(() => {
    const { grid, share, routine } = preferences
    if (!editable) return ''
    const { inverterKW, reserveKWh, usableKWh, exportLimitKW } = editable.assumptions
    if (rows.some((row) => row.blocks.includes('import-limit')))
      return 'Check grid import in System settings and the amounts in Household usage.'
    if (!editable.comparison.annualPick) return 'Check the shared allowance before setting a timer.'
    if (inverterKW === 0) return 'The inverter is off. The battery stays idle.'
    if (reserveKWh === usableKWh) return 'The minimum protects all charge. The battery stays idle.'
    if (solar && exportLimitKW === 0) return 'Grid export is zero. Keep solar for home use.'
    if (!solar) {
      if (grid === 'never') return 'With no solar or grid top-ups, the battery stays idle.'
      if (grid === 'free') return 'Use free hours only. Buy any extra power in the evening.'
      if (routine === 'maximise-earnings')
        return 'Without solar to sell, this works like Balanced for this home.'
      return 'Add an early top-up when it cuts your evening costs.'
    }
    if (routine === 'custom') {
      const charging = {
        never: 'Solar charging only',
        free: 'Free grid top-ups only',
        worthwhile: 'Top up when worthwhile',
      }
      const sale = share
        ? 'Offer ' + share + '% of spare solar for sale.'
        : 'Keep stored energy for home use.'
      return charging[grid] + ' · ' + sale
    }
    if (routine === 'set-and-forget')
      return 'Use solar and free hours when available. Skip scheduled sales.'
    if (routine === 'balanced') return 'Offer half your spare solar for evening sales.'
    return 'Offer all spare solar for sale when the evening price makes it worthwhile.'
  })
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
      <HouseholdUsage {example} solar={profile} bind:value={usage} />
      <SystemSettings {solar} battery bind:value={system} />
      <BatteryPreferences {solar} battery hint={routineHint} bind:value={preferences} />
      <PlanPreferences battery {discounts} bind:value={plan} />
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
        {:else if paymentExample}
          Listed buy rates are before GST and payment discounts. Negative totals are credits.
        {:else if solar}
          {hasBoost ? '* Higher rate for eligible stored solar only. ' : ''}Negative totals are
          credits.
        {:else}
          Listed buy rates are before GST. Stripes mark hours outside the example.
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
  {#if paymentExample && row.facts.kind === 'recurring' && row.facts.payment}
    {discountGuide(plan.payment).condition}
  {/if}
  {#if row.blocks.includes('import-limit')}
    This routine needs more than the {system.importLimitKW} kW grid import limit.
  {:else if solar && system.exportLimitKW === 0}
    Grid export is zero. No solar sales in this comparison.
  {:else if solar && system.inverterKW === 0}
    The inverter is off. No solar generation or battery use.
  {:else if paymentExample && row.facts.kind === 'recurring'}
    {#if row.facts.payment}
      {#if row.summer?.effort.includes('stored-sale') || row.winter?.effort.includes('stored-sale')}
        Evening sales require eligible stored solar.
      {/if}
    {:else}
      Sell spare solar directly for {cents(row.facts.directAUDPerKWh)}/kWh.
    {/if}
  {:else if solar && row.summer}
    {#each prices(row).filter((b) => b.boost) as sale}
      {cents(sale.priceAUDPerKWh)} for the first {sale.tier?.firstKWh} kWh of stored solar at
      <span class="hours">{sale.from}–{sale.until}</span>, then {cents(
        sale.tier?.excessAUDPerKWh ?? null,
      )}.
      {#if !preferences.share}Evening sales are off.
      {:else if !row.summer.effort.includes('stored-sale') && !row.winter?.effort.includes('stored-sale')}No
        stored solar sold for this home.{/if}
    {:else}
      {#if row.facts.kind === 'recurring' && row.facts.schedule}
        Sell spare solar directly for {cents(row.facts.schedule.sell.default)}/kWh.
      {/if}
    {/each}
  {:else if row.winter}
    {#if row.winter.netAUD.status === 'held'}
      The price above the shared allowance is unknown.
    {:else if row.winter.effort.includes('paid-refill')}
      Top up at {winterSteps(row).find((step) => step.action === 'paid-refill')?.from} instead of buying
      power at the evening rate.
    {:else if row.winter.effort.includes('free-refill')}
      Charge at midday. {#if row.winter.peakKWh !== '0'}Buy {energy(row.winter.peakKWh)} in the evening.{/if}
    {:else}
      No winter grid top-ups. {#if row.winter.peakKWh !== '0'}Buy {energy(row.winter.peakKWh)} in the
        evening.{/if}
    {/if}
  {:else}
    The retailer advertises free hours, but the listing shows a price.
  {/if}
{/snippet}

{#snippet details(row: Row, onclose: () => void)}
  <PlanDetails
    {row}
    {onclose}
    home={model.assumptions}
    bands={prices(row)}
    guide={guideFor(
      row,
      preferences.routine,
      alternative?.versions[row.facts.key],
      preferences.share === 0,
      plan.payment,
    )}
  />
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
  .caption,
  .footer {
    color: var(--secondary);
    font-size: 0.9375rem;
  }
  .home {
    margin: 0.3rem 0 0.25rem;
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
    .caption,
    .footer {
      font-size: 0.85rem;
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
