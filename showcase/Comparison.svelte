<script lang="ts">
  import { tick, type Snippet } from 'svelte'
  import ShortlistChoice from '../site/ui/ShortlistChoice.svelte'
  import ShortlistComparison from '../site/ui/ShortlistComparison.svelte'
  import { shortlistLeaders } from '../site/ui/shortlist.ts'
  import EnketHeader from '../site/ui/EnketHeader.svelte'
  import CurrentPlan from '../site/ui/CurrentPlan.svelte'
  import SavingsSummary from '../site/ui/SavingsSummary.svelte'
  import { savingsSummary } from '../site/ui/savings.ts'
  import type { Reference } from '../site/ui/household.ts'
  import { compare, type LocalEdition } from './savings.ts'
  import { examples } from './generated/cases.ts'
  import type { Query } from '../src/national/request.ts'
  import ComparisonSettings from '../site/ui/ComparisonSettings.svelte'
  import { defaultSystem } from '../site/ui/system.ts'
  import { defaultUsage } from '../site/ui/usage.ts'
  import PlanFilters from '../site/ui/PlanFilters.svelte'
  import {
    defaultPayment,
    clearFilters,
    defaults,
    preset,
    type Preferences,
  } from '../site/ui/preferences.ts'
  import { planPicks, planAdvice, otherRoutine, disputedTimer } from './routines.ts'
  import { solarRates, batteryRates, adelaideRates } from './rates.ts'
  import PlanDetails from '../site/ui/PlanDetails.svelte'
  import { guideFor, discountGuide } from './plan-guide.ts'
  import { cents } from '../site/ui/prices.ts'
  import type { EntryHome, Row, TableOrder } from '../site/model.ts'
  import { energy } from '../site/format.ts'
  import ShortlistFilter from '../site/ui/ShortlistFilter.svelte'
  import PriceLegend from '../site/ui/PriceLegend.svelte'
  import PlanTable from '../site/ui/PlanTable.svelte'
  import RoutineSummary from '../site/ui/RoutineSummary.svelte'
  import SeasonalCosts from '../site/ui/SeasonalCosts.svelte'

  let table = $state<PlanTable>()
  let order = $state<TableOrder>({ sort: 'annual', descending: false })
  let rates = $state<Query['usage']>('any')
  let circuit = $state<Query['circuit']>('unsure')
  let {
    scenario,
    initial = null,
    home: submitted,
    edition,
    catalogueNotice,
    onchangehome,
  }: {
    scenario: keyof typeof examples
    initial?: Reference
    home?: EntryHome
    edition?: LocalEdition
    catalogueNotice?: Snippet | undefined
    onchangehome?: () => void
  } = $props()
  let heading: HTMLHeadingElement
  export function focusHeading() {
    heading.focus({ preventScroll: true })
  }
  let current = $derived(initial)
  let disputed = $derived(scenario === 'disputed')
  let paymentExample = $derived(scenario === 'payment')
  let adelaide = $derived(paymentExample || scenario === 'filters')
  let home = $derived(
    submitted ?? {
      postcode: disputed ? '3062' : '5000',
      solar: scenario === 'solar' || adelaide,
      battery: true,
    },
  )
  let { solar, battery } = $derived(home)
  function prices(row: Row) {
    if (adelaide) return adelaideRates(row, home)
    return solar ? solarRates(row) : batteryRates(row)
  }
  let example = $derived(paymentExample ? { ...defaultUsage, overnightKWh: 9 } : defaultUsage)
  let usage = $derived(example)
  let payment = $state(defaultPayment)
  let filters = $state(clearFilters)
  let starred = $state<string[]>([])
  let expanded = $state<Record<string, boolean>>({})
  let shortlistButton = $state<HTMLButtonElement>()
  let controls = $state<PlanFilters>()
  // Hidden filters must never restrict a different equipment combination.
  let applicable = $derived({
    ...filters,
    noVppOnly: battery && filters.noVppOnly,
    eveningBoostOnly: solar && battery && filters.eveningBoostOnly,
  })
  let system = $state(defaultSystem)
  function estimate(choices: Preferences, starredKeys = starred, exportPair?: Query['exportPair']) {
    return scenario === 'disputed'
      ? null
      : compare(scenario, choices, current, {
          home,
          edition,
          rates,
          circuit,
          order,
          usage,
          system,
          payment,
          filters: applicable,
          starredKeys,
          exportPair,
        })
  }
  let preferences = $state<Preferences>(defaults)
  let editable = $derived(estimate(preferences))
  let alternative = $derived.by(() => {
    if (!battery || !editable) return undefined
    // In Custom isolate sales without quietly restoring a grid timer.
    if (preferences.routine === 'custom') {
      if (!solar || !preferences.share) return editable
      return estimate({ ...preferences, share: 0 })
    }
    return estimate(preset(otherRoutine(preferences.routine)))
  })
  let model = $derived(editable ?? examples.disputed)
  let profile = $derived.by(() => {
    if (!solar || !editable) return
    // The settings sliders need the unadjusted monthly yield.
    const source =
      scenario === 'filters' || scenario === 'payment'
        ? examples[scenario]
        : examples.solar.balanced
    return { ...source.profile, solarKW: editable.assumptions.solarKW }
  })
  let reference = $derived(editable?.reference ?? null)
  // Each synthetic comparison covers one network with at least one named offer.
  let supply = $derived({
    postcode: home.postcode,
    solar,
    distributor: Object.values(model.versions)[0]!.facts.distributor,
  })
  let shown = $derived(
    model.comparison.matchingKeys
      .filter((key) => !disputed || !filters.shortlistOnly || starred.includes(key))
      .map((key) => model.versions[key]!),
  )
  let chooser = $state<ShortlistChoice>()
  let launch = $state<HTMLButtonElement>()
  let sideBySide = $state<ShortlistComparison>()
  let selected = $state<string[]>([])
  let previousMatches = $state<string[]>([])
  let comparing = $state(false)
  let matches = $derived(shown.map((row) => row.facts.key))
  let outside = $derived(selected.filter((key) => !matches.includes(key)))
  // Only the side-by-side request narrows the stars. The underlying list,
  // exact reference, and open details keep their original scope.
  let selection = $derived.by(() => {
    if (!comparing || outside.length) return
    const [first, second] = selected
    if (!first || !second) return
    const pair: Query['exportPair'] = selected.length === 2 ? [first, second] : undefined
    const result = estimate(preferences, selected, pair)
    if (!result) return
    const leaders = pair
      ? undefined
      : shortlistLeaders(
          result.comparison,
          (keys) => estimate(preferences, selected, keys)!.comparison.selectedPair,
        )
    return {
      rows: selected.map((key) => result.versions[key]!),
      pair: pair ? result.comparison.selectedPair : undefined,
      leaders,
    }
  })
  function startComparison(button: HTMLButtonElement) {
    if (matches.length > 4) return chooser?.open(button, selected)
    const same =
      matches.length === previousMatches.length &&
      matches.every((key) => previousMatches.includes(key))
    void showSelection(same ? selected : matches)
  }
  async function showSelection(keys: string[]) {
    previousMatches = [...matches]
    selected = [...keys]
    comparing = true
    await tick()
    sideBySide?.focusHeading()
  }
  async function returnToList(key?: string) {
    comparing = false
    await tick()
    if (key) await table?.openPlan(key)
    else (launch ?? shortlistButton)?.focus()
  }
  let discounts = $derived(
    model.comparison.displayKeys.some((key) => {
      const facts = model.versions[key]?.facts
      return facts?.kind === 'recurring' && facts.payment
    }),
  )
  let activeFilters = $derived(Object.values(applicable).some(Boolean))
  let period = $derived.by<'winter' | 'controlled' | 'june'>(() => {
    if (disputed) return 'june'
    if (circuit === 'yes') return 'controlled'
    return 'winter'
  })
  let total = $derived(Object.keys(model.versions).length)
  let priced = $derived(editable?.comparison.comparableKeys.length)
  let summary = $derived.by(() => {
    if (!shown.length || circuit === 'yes') return null
    if (!editable) return disputedTimer()
    return planPicks(editable)
  })
  let comparison = $derived.by(() => {
    if (!editable || !reference) return null
    const key = editable.comparison.comparableKeys.find((key) => key !== reference.key)
    const other = key
      ? editable.versions[key]
      : shown.find((row) => row.facts.key !== reference.key)
    return other ? savingsSummary(editable, other) : null
  })
  let notice = $derived.by(() => {
    if (!comparison) return
    const { saving, source } = comparison
    if (saving.kind === 'held') return 'Yearly saving unavailable · ' + saving.text
    if (saving.kind === 'more')
      return 'Staying on ' + source + ' costs less than every priced alternative shown this year.'
    return undefined
  })
  let schedules = $derived(shown.map(prices))
  let hasBoost = $derived(schedules.some((bands) => bands.some((band) => band.boost)))
  function toggleStar(key: string) {
    if (filters.shortlistOnly && starred.includes(key)) shortlistButton?.focus()
    starred = starred.includes(key) ? starred.filter((k) => k !== key) : [...starred, key]
  }
  function showAll() {
    if (!activeFilters) rates = 'any'
    if (controls) controls.clear()
    else {
      filters.shortlistOnly = false
      shortlistButton?.focus()
    }
  }
  let important = $derived(
    !model.comparison.annualPick ||
      system.inverterKW === 0 ||
      system.minimumPercent === 100 ||
      system.exportLimitKW === 0 ||
      preferences.routine === 'custom' ||
      !solar,
  )
  let routineHint = $derived.by(() => {
    const { grid, share, routine } = preferences
    if (!battery || !editable || !shown.length || circuit === 'yes') return ''
    const { inverterKW, reserveKWh, usableKWh, exportLimitKW } = editable.assumptions
    if (!editable.comparison.annualPick && shown.some((row) => row.blocks.includes('import-limit')))
      return 'Check grid import in System settings and the amounts in Household settings.'
    if (!editable.comparison.annualPick)
      return 'Check the missing terms below before setting a timer.'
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
  <EnketHeader location={home.postcode + ' · ' + supply.distributor} {onchangehome} />
  <main class="wrap">
    {@render catalogueNotice?.()}
    {#snippet summaryHome()}
      <h1 tabindex="-1" bind:this={heading}>{disputed ? 'Midday charging' : 'Compare plans'}</h1>
      <p class="home">
        {profile ? profile.solarKW + ' kW solar' : 'No solar'} · {battery
          ? model.assumptions.usableKWh + ' kWh usable battery'
          : 'No battery'} · Local time
      </p>
    {/snippet}
    {#if editable}
      <ComparisonSettings
        home={summaryHome}
        {battery}
        usableKWh={editable.assumptions.usableKWh}
        {example}
        solar={profile}
        bind:usage
        {discounts}
        bind:payment
        bind:system
        bind:preferences
        bind:rates
        bind:circuit
        hint={routineHint}
        {important}
      >
        {#snippet reference()}
          <CurrentPlan
            compact
            versions={model.versions}
            zone="Australia/Adelaide"
            {supply}
            {current}
            onchange={(choice) => (current = choice)}
          />
        {/snippet}
      </ComparisonSettings>
    {:else}
      {@render summaryHome()}
    {/if}
    {#if editable && filters.shortlistOnly}
      <ShortlistChoice
        bind:this={chooser}
        rows={shown}
        zone={editable.assumptions.zone}
        onchoose={showSelection}
      />
      {#if comparing}
        <ShortlistComparison
          bind:this={sideBySide}
          {selection}
          home={editable.assumptions}
          controlled={circuit === 'yes'}
          missing={outside.map((key) => model.versions[key]?.label ?? 'Unavailable version')}
          canChange={shown.length >= 2 && (shown.length > 2 || outside.length > 0)}
          onchangeplans={(button) => chooser?.open(button, selected)}
          onreturn={returnToList}
          {description}
          {prices}
        />
      {/if}
    {/if}
    <div hidden={comparing}>
      <div class="summary">
        {#if summary}
          <RoutineSummary
            {...summary}
            {notice}
            source={comparison?.source}
            onopen={(key) => table?.openPlan(key)}
          />
        {:else if !shown.length}
          <p class="empty" role="status">
            {#if filters.shortlistOnly && !starred.length}No plans starred.
            {:else if filters.shortlistOnly}No starred plans match these filters.
            {:else if rates !== 'any' && !activeFilters}No plans match these usage rates.
            {:else}No plans match these filters.{/if}
            <button type="button" onclick={showAll}>
              {activeFilters && rates !== 'any' ? 'Clear quick filters' : 'Show all plans'}
            </button>
          </p>
        {:else}
          <p class="empty" role="status">
            We can’t compare whole-home costs with a controlled load. Check the separate circuit in
            Household settings.
          </p>
        {/if}
      </div>
      <section aria-label="Plan comparison">
        <div class="filters">
          <p
            class={['matches', { active: activeFilters || rates !== 'any' }]}
            aria-live="polite"
            aria-atomic="true"
          >
            <b>
              {shown.length} of {total} plans
            </b>{' '}{#if priced !== undefined && circuit !== 'yes'}
              <span>{priced} yearly {priced === 1 ? 'estimate' : 'estimates'}</span>{/if}
          </p>
          {#if shown.length}<div class="key"><PriceLegend {schedules} /></div>{/if}
          <div class="buttons">
            {#if disputed}
              <ShortlistFilter
                count={starred.length}
                bind:pressed={filters.shortlistOnly}
                bind:button={shortlistButton}
              />
            {:else}
              <PlanFilters
                inline
                bind:this={controls}
                {solar}
                {battery}
                count={starred.length}
                bind:shortlistButton
                bind:noVppOnly={filters.noVppOnly}
                bind:freeHoursOnly={filters.freeHoursOnly}
                bind:eveningBoostOnly={filters.eveningBoostOnly}
                bind:shortlistOnly={filters.shortlistOnly}
              />
            {/if}
            {#if editable && filters.shortlistOnly && shown.length >= 2}
              <button
                type="button"
                class="compare"
                bind:this={launch}
                onclick={(event) => startComparison(event.currentTarget)}
              >
                Compare shortlisted plans
                <span aria-hidden="true">→</span>
              </button>
            {/if}
          </div>
        </div>
        {#if shown.length}
          <PlanTable
            bind:this={table}
            bind:order
            bind:expanded
            rows={shown}
            {reference}
            {prices}
            {period}
            {starred}
            {toggleStar}
            {description}
            {details}
          />
        {/if}
        {#if shown.length}
          <p class="caption">
            {#if disputed}The dashed window shows possible hours only. The listing gives no price
              unit.
            {:else if adelaide}Buy rates before GST and payment discounts.{#if hasBoost}{' '}*Stored
                solar only, limits apply.{/if}
            {:else if solar}{hasBoost
                ? '* Higher rate for eligible stored solar only. '
                : ''}Negative totals are credits.
            {:else}Listed buy rates are before GST. Stripes mark hours outside the example.
            {/if}
          </p>
        {/if}
      </section>
      {#if editable && editable.comparison.comparableKeys.length >= 2}
        <SeasonalCosts
          model={editable}
          pairFor={(keys) => estimate(preferences, starred, keys)!.comparison.selectedPair}
        />
      {/if}
      <p class="footer">
        Synthetic examples only · Eligibility unconfirmed · Expand a plan for its hours and rates.
      </p>
    </div>
  </main>
</div>

{#snippet description(row: Row)}
  {#if row.exclusions.length}Requires {row.exclusions.includes('battery')
      ? 'a '
      : ''}{row.exclusions.join(' and ')}.
  {/if}
  {#if adelaide && row.facts.kind === 'recurring' && row.facts.payment}
    {#if payment.payOnTime && payment.directDebit}10% off if both discounts apply.{:else}{discountGuide(
        payment,
      ).condition}{/if}
  {/if}
  {#if row.blocks.includes('circuit-mismatch')}This plan does not match your controlled load
    setting.{/if}
  {#if row.blocks.includes('import-limit')}
    This routine needs more than the {system.importLimitKW} kW grid import limit.
  {:else if solar && system.exportLimitKW === 0}
    Grid export is zero. No solar sales in this comparison.
  {:else if solar && system.inverterKW === 0}
    The inverter is off. No solar generation{battery ? ' or battery use' : ''}.
  {/if}
  {#if adelaide && row.facts.kind === 'recurring'}
    {#if row.facts.enrolment === 'closed'}Closed to new customers.
    {:else if row.facts.enrolment === 'disputed'}Enrolment disputed. Check availability first.
    {:else if row.facts.controlledLoad}Separate circuit. Free allowance unknown.
    {:else if row.facts.vpp === 'required'}Requires a VPP and remote control. Monthly allowance
      unknown.
    {:else if row.facts.vpp === 'assumed-required'}Check whether VPP membership is required.
    {:else if row.facts.reward}Optional VPP. Avoid evening purchases for the reward.{#if battery && solar}{' '}Check
        eligibility for stored solar sales.{/if}
    {:else if row.facts.payment}
      {#if row.summer?.effort.includes('stored-sale') || row.winter?.effort.includes('stored-sale')}
        Stored solar must qualify.
      {/if}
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
    {#if row.winter.netAUD.status === 'held' && row.winter.netAUD.reasons.includes('unknown-excess')}
      The price above the shared allowance is unknown.
    {:else if circuit !== 'yes' && row.winter.netAUD.status === 'indicative' && row.winter.peakKWh !== '0'}Buy
      {energy(row.winter.peakKWh)} in the evening.
    {/if}
  {:else}
    The retailer advertises free hours, but the listing shows a price.
  {/if}
{/snippet}

{#snippet details(row: Row, onclose: () => void)}
  {let advice = $derived(
    !row.blocks.length && circuit !== 'yes'
      ? planAdvice(
          row,
          model.assumptions,
          model.comparison.winterPick === row.facts.key ? (alternative ?? undefined) : undefined,
        )
      : undefined,
  )}
  {let saving = $derived(
    editable && savingsSummary(editable, row, advice?.check ? row.facts.key : undefined),
  )}
  <PlanDetails
    {advice}
    controlled={circuit === 'yes'}
    {row}
    {onclose}
    home={model.assumptions}
    bands={prices(row)}
    guide={guideFor(
      row,
      model.assumptions,
      preferences.routine,
      alternative?.versions[row.facts.key],
      preferences.share === 0,
      payment,
    )}
  >
    {#snippet comparison()}
      {#if saving}<SavingsSummary summary={saving} />{/if}
    {/snippet}
  </PlanDetails>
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
  main {
    padding-block: 1.05rem 1.5rem;
  }
  h1 {
    font-size: 1.7rem;
    font-weight: 800;
    letter-spacing: -0.042em;
    line-height: 1.18;
  }
  .home,
  .caption,
  .footer {
    color: var(--secondary);
    font-size: 0.84rem;
  }
  .home {
    margin-top: 0.12rem;
    font-size: 0.91rem;
  }
  .footer {
    margin-top: 0.45rem;
  }
  .summary {
    margin-block: 0.85rem;
  }
  section {
    position: relative;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    background: var(--surface);
    overflow: clip;
  }
  .filters {
    position: relative;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 0.6rem 0.4rem;
    padding: 0.65rem 1.2rem 0.75rem;
  }
  .buttons {
    grid-column: 1;
  }
  .buttons:has(.compare) {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .filters:has(.compare) .buttons {
    grid-column: 1/-1;
  }
  section:has(.compare) .caption {
    position: static;
    padding: 0.5rem 1rem;
  }
  .compare {
    background: var(--green);
    color: var(--surface);
    font-weight: 800;
    font-size: 0.9rem;
    border-radius: var(--field-radius);
    min-height: 2.75rem;
    padding: 0.4rem 1rem;
    margin-left: auto;
  }
  .compare:hover {
    background: var(--ink);
  }
  @container (max-width:60rem) {
    .buttons:has(.compare) {
      display: grid;
    }
    .compare {
      margin: 0;
    }
  }
  .caption,
  .key {
    justify-self: end;
  }
  .caption {
    position: absolute;
    top: 3.45rem;
    right: 1.2rem;
    font-size: 0.8rem;
  }
  .matches {
    font-size: 0.9rem;
    display: flex;
    gap: 0.3rem 0.75rem;
    align-items: baseline;
    flex-wrap: wrap;
    color: var(--secondary);
    font-weight: 600;
  }
  .matches b {
    color: var(--ink);
    font-weight: 850;
    font-size: 1.05rem;
  }
  .active b {
    background: var(--annual);
    padding: 0 0.3rem;
    border-radius: 0.35rem;
  }
  @container (max-width:76rem) {
    .caption {
      position: static;
      padding: 0.5rem 0.6rem;
      justify-self: stretch;
    }
    .filters {
      grid-template-columns: 1fr;
    }
    .caption,
    .key {
      justify-self: start;
    }
    .buttons {
      grid-row: 3;
    }
  }
  @container (max-width:40rem) {
    .filters {
      padding: 0 0.6rem 0.55rem;
      gap: 0;
    }
    .matches {
      min-height: 2.75rem;
      align-items: center;
      font-size: 0.78rem;
      gap: 0.2rem 0.5rem;
      padding-right: 3.5rem;
    }
    .matches b {
      font-size: 0.9rem;
    }
    .caption {
      font-size: 0.75rem;
    }
    .key {
      justify-self: stretch;
    }
    .buttons {
      margin-top: 0.4rem;
    }
  }
  @container (max-width:35rem) {
    main {
      padding-top: 0.6rem;
    }
    h1 {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    .home {
      font-size: 0.84rem;
      margin: 0;
    }
    .summary {
      margin-block: 0.5rem;
    }
  }
  @container (max-width:17rem) {
    .matches {
      padding: 0;
    }
  }
  .empty button {
    min-height: 2.75rem;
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
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
    background: var(--tint);
    border-radius: var(--radius);
    padding: 1rem;
  }
</style>
