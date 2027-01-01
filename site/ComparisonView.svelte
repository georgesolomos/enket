<script lang="ts">
  import { availability, catalogueLabel } from './catalogue.js'
  import { tick, type Snippet } from 'svelte'
  import ShortlistChoice from './ui/ShortlistChoice.svelte'
  import ShortlistComparison from './ui/ShortlistComparison.svelte'
  import OtherTariffs from './ui/OtherTariffs.svelte'
  import EnketHeader from './ui/EnketHeader.svelte'
  import CurrentPlan from './ui/CurrentPlan.svelte'
  import { needsSuggestions, suggestions } from './ui/suggestions.ts'
  import { listingMatches } from './ui/lookup.ts'
  import { nameIndex, savingsSummary } from './ui/savings.ts'
  import ComparisonSettings from './ui/ComparisonSettings.svelte'
  import { defaultUsage } from './ui/usage.ts'
  import PlanFilters from './ui/PlanFilters.svelte'
  import RateFilter from './ui/RateFilter.svelte'
  import ShortlistFilter from './ui/ShortlistFilter.svelte'
  import PriceLegend from './ui/PriceLegend.svelte'
  import PlanTable from './ui/PlanTable.svelte'
  import RoutineSummary from './ui/RoutineSummary.svelte'
  import SeasonalCosts from './ui/SeasonalCosts.svelte'

  import type { ComponentProps } from 'svelte'
  import type { Settings, Results, Navigation } from './comparison.ts'
  import type { Model, Row, EntryHome } from './model.ts'
  import type { DetailHome } from './ui/details.ts'
  import type { PriceBand } from './ui/prices.ts'
  import type { SolarProfile } from './ui/usage.ts'
  let table = $state<PlanTable>()
  let {
    navigation = $bindable({ panel: null, expanded: {} }),
    updating = false,
    failure = false,
    home,
    distributor,
    editable,
    model,
    summary,
    example = defaultUsage,
    profile,
    selection,
    pairFor,
    prices,
    description,
    details,
    caption,
    catalogueNotice,
    onchangehome,
    order = $bindable(),
    rates = $bindable(),
    circuit = $bindable(),
    current = $bindable(),
    usage = $bindable(),
    payment = $bindable(),
    includeOffers = $bindable(),
    filters = $bindable(),
    starred = $bindable(),
    system = $bindable(),
    preferences = $bindable(),
    selected = $bindable(),
    comparing = $bindable(),
  }: Omit<Settings, 'solarKW'> & {
    navigation?: Navigation
    updating?: boolean
    failure?: boolean
    home: EntryHome
    distributor: string
    editable: Model | null
    model: Pick<Model, 'versions' | 'comparison' | 'listings' | 'gaps'> & {
      assumptions: DetailHome
    }
    summary: ComponentProps<typeof RoutineSummary> | null
    example?: typeof defaultUsage
    profile: SolarProfile | undefined
    selection: ComponentProps<typeof ShortlistComparison>['selection']
    pairFor: Results['pairFor']
    prices: (row: Row) => PriceBand[]
    description: Snippet<[Row]>
    details: Snippet<[Row, () => void]>
    caption: Snippet<[boolean]>
    catalogueNotice?: Snippet | undefined
    onchangehome?: (() => void) | undefined
  } = $props()
  let disputed = $derived(!editable)
  let { solar, battery } = $derived(home)
  let supply = $derived({ postcode: home.postcode, solar, distributor })
  let heading: HTMLHeadingElement
  export function focusHeading() {
    heading.focus({ preventScroll: true })
  }
  async function editCircuit(panelId: string) {
    navigation.panel = 'household'
    await tick()
    document
      .getElementById(panelId)
      ?.querySelector<HTMLInputElement>('input[name="circuit"]:checked')
      ?.focus()
  }
  let shortlistButton = $state<HTMLButtonElement>()
  let controls = $state<PlanFilters>()
  // Hidden filters must never restrict a different equipment combination.
  let applicable = $derived({
    ...filters,
    noVppOnly: battery && filters.noVppOnly,
    eveningBoostOnly: solar && battery && filters.eveningBoostOnly,
  })
  let reference = $derived(editable?.reference ?? null)
  let filtered = $derived(
    model.comparison.matchingKeys
      .filter((key) => !disputed || !filters.shortlistOnly || starred.includes(key))
      .map((key) => model.versions[key]!),
  )
  // A deliberate shortlist keeps stars inspectable when access changes.
  // Joining conditions never add an unchecked plan to All matches.
  let restricted = $derived(
    filters.shortlistOnly
      ? []
      : filtered.filter((row) => row.blocks.includes('restricted sign-up')),
  )
  let shown = $derived(
    restricted.length
      ? filtered.filter((row) => !row.blocks.includes('restricted sign-up'))
      : filtered,
  )
  let list = $state<'suggested' | 'matches' | 'restricted'>('suggested')
  let search = $state('')
  let browse = $derived(
    !!editable &&
      !filters.shortlistOnly &&
      (needsSuggestions(shown.length) || restricted.length > 0),
  )
  let suggested = $derived(
    browse && editable && needsSuggestions(shown.length)
      ? suggestions(editable.comparison, editable.versions)
      : null,
  )
  let curated = $derived(!!suggested?.size && list === 'suggested')
  let reviewing = $derived(restricted.length > 0 && list === 'restricted')
  let searching = $derived(browse && !curated && !!search.trim())
  let displayed = $derived.by(() => {
    if (curated) return shown.filter((row) => suggested?.has(row.facts.key))
    const rows = reviewing ? restricted : shown
    if (searching) return rows.filter((row) => listingMatches(row.facts, search))
    return rows
  })
  function showList(choice: typeof list) {
    list = choice
    search = ''
  }
  async function openPick(key: string) {
    if (!displayed.some((row) => row.facts.key === key)) {
      showList('matches')
      await tick()
    }
    await table?.openPlan(key)
  }
  let nameFor = $derived(nameIndex(model))
  let chooser = $state<ShortlistChoice>()
  let launch = $state<HTMLButtonElement>()
  let sideBySide = $state<ShortlistComparison>()
  let previousMatches = $state<string[]>([])
  let matches = $derived(shown.map((row) => row.facts.key))
  let outside = $derived(selected.filter((key) => !matches.includes(key)))
  function startComparison(button: HTMLButtonElement) {
    // Keep the return target focusable while the worker restores the full shortlist.
    if (updating || failure) return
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
  let offerOptions = $derived.by(() => {
    const terms = new Set(Object.values(model.versions).flatMap(({ facts }) => facts.signUp ?? []))
    return { seniors: terms.has('Seniors Card'), ev: terms.has('electric vehicle') }
  })
  let discounts = $derived(
    model.comparison.displayKeys.some((key) => {
      const facts = model.versions[key]?.facts
      return facts?.kind === 'recurring' && facts.payment
    }),
  )
  let usageFiltered = $derived(!disputed && rates !== 'any')
  let activeFilters = $derived(Object.values(applicable).some(Boolean))
  let separate = $derived(
    Object.values(model.versions).some(
      ({ facts }) => facts.kind === 'recurring' && facts.automatic && facts.controlledLoad,
    ),
  )
  let unsupportedCircuit = $derived(circuit === 'yes' && !separate)
  let period = $derived.by<'winter' | 'controlled' | 'june'>(() => {
    if (disputed) return 'june'
    if (unsupportedCircuit) return 'controlled'
    return 'winter'
  })
  let total = $derived(Object.keys(model.versions).length)
  let priced = $derived(editable?.comparison.comparableKeys.length)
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
  let schedules = $derived(displayed.map(prices))
  let hasBoost = $derived(schedules.some((bands) => bands.some((band) => band.boost)))
  function toggleStar(key: string) {
    if (filters.shortlistOnly && starred.includes(key)) shortlistButton?.focus()
    starred = starred.includes(key) ? starred.filter((k) => k !== key) : [...starred, key]
  }
  function showAll() {
    if (controls) controls.clear()
    else {
      filters.shortlistOnly = false
      shortlistButton?.focus()
    }
  }
  let routineHint = $derived.by(() => {
    const { grid, routine } = preferences
    if (!battery || !editable || !shown.length || unsupportedCircuit) return ''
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
    return ''
  })
</script>

<div class="enket">
  <EnketHeader location={home.postcode + ' · ' + supply.distributor} {onchangehome} />
  <main class="wrap">
    {@render catalogueNotice?.()}
    {#snippet summaryHome(panelId?: string)}
      <h1 tabindex="-1" bind:this={heading}>{disputed ? 'Midday charging' : 'Compare plans'}</h1>
      <p class="home">
        <span>
          {profile ? profile.solarKW + ' kW solar' : 'No solar'}{' '}<span class="separator">
            ·
          </span>
          <span class="storage">
            {battery ? model.assumptions.usableKWh + ' kWh usable battery' : 'No battery'}
          </span>
        </span>
        {#if panelId}
          <span class="separator"> · </span>
          <button
            type="button"
            aria-controls={panelId}
            aria-expanded={navigation.panel === 'household'}
            onclick={() => editCircuit(panelId)}
          >
            {circuit === 'yes' ? 'Controlled load' : 'No controlled load'}
          </button>
        {:else}
          · Local time
        {/if}
      </p>
    {/snippet}
    {#if editable}
      <ComparisonSettings
        bind:active={navigation.panel}
        home={summaryHome}
        {battery}
        usableKWh={editable.assumptions.usableKWh}
        {example}
        usageRegion={editable.assumptions.usageRegion}
        solar={profile}
        bind:usage
        {discounts}
        bind:payment
        {offerOptions}
        bind:includeOffers
        bind:system
        bind:preferences
        {separate}
        bind:circuit
        hint={routineHint}
      >
        {#snippet reference()}
          <CurrentPlan
            compact
            versions={model.versions}
            zone={model.assumptions.zone}
            {supply}
            {current}
            onchange={(choice) => (current = choice)}
          />
        {/snippet}
      </ComparisonSettings>
    {:else}
      {@render summaryHome()}
    {/if}
    {#if separate && circuit === 'yes'}
      <p class="circuit-note">
        On separate tariffs, half the same midnight–4 am use goes to a dedicated circuit. Your
        battery cannot use that rate. Confirm the circuit, hours, and charge.
      </p>
    {/if}
    {#if restricted.length}
      <p class="circuit-note">
        {#if !priced}No yearly switch qualifies here.{/if}
        Restricted plans are separate from your matches.
        {#if offerOptions.seniors || offerOptions.ev}
          Include offers that apply to you in Household settings.
        {/if}
      </p>
    {/if}
    {#if model.gaps}<OtherTariffs gaps={model.gaps} />{/if}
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
          bind:rates
          {selection}
          {nameFor}
          {selected}
          {failure}
          home={editable.assumptions}
          controlled={unsupportedCircuit}
          missing={outside.map((key) =>
            model.versions[key] ? nameFor(model.versions[key]) : 'Unavailable version',
          )}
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
          <RoutineSummary {...summary} {notice} source={comparison?.source} onopen={openPick} />
        {:else if !shown.length}
          <p class="empty" role="status">
            {#if filters.shortlistOnly && !starred.length}No plans starred.
            {:else if filters.shortlistOnly}No starred plans match these filters.
            {:else if usageFiltered && !activeFilters}No plans match these usage rates.
            {:else}No plans match these filters.{/if}
            <button type="button" onclick={showAll}> Show all plans </button>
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
          <div class={['match-row', { filtered: !disputed && (activeFilters || usageFiltered) }]}>
            <p
              class={['matches', { active: activeFilters || usageFiltered }]}
              aria-live="polite"
              aria-atomic="true"
            >
              <b>
                {#if browse && total === shown.length}
                  {total} matching plans
                {:else}
                  {shown.length} of {total}
                  {model.listings?.length ? 'reviewed plans' : 'plans'}
                {/if}
              </b>{' '}{#if priced !== undefined && !unsupportedCircuit}
                <span>{priced} yearly {priced === 1 ? 'estimate' : 'estimates'}</span>{/if}
            </p>
            {#if editable && !comparing}<RateFilter bind:rates />{/if}
          </div>
          {#if displayed.length}<div class="key"><PriceLegend {schedules} /></div>{/if}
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
                bind:rates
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
                aria-disabled={updating || failure}
                bind:this={launch}
                onclick={(event) => startComparison(event.currentTarget)}
              >
                Compare shortlisted plans
                <span aria-hidden="true">→</span>
              </button>
            {/if}
          </div>
        </div>
        {#if browse}
          <div class="suggestions">
            {#if suggested?.size || restricted.length}
              <div class="switch" role="group" aria-label="Plans to show">
                {#if suggested?.size}
                  <button
                    type="button"
                    aria-pressed={curated}
                    onclick={() => showList('suggested')}
                  >
                    Suggested · {suggested.size}
                  </button>
                {/if}
                <button
                  type="button"
                  aria-pressed={!curated && !reviewing}
                  onclick={() => showList('matches')}
                >
                  All matches · {shown.length}
                </button>
                {#if restricted.length}
                  <button
                    type="button"
                    aria-pressed={reviewing}
                    onclick={() => showList('restricted')}
                  >
                    Restricted · {restricted.length}
                  </button>
                {/if}
              </div>
            {/if}
            {#if curated}
              <p>
                Based on your yearly and seasonal costs and how you use energy. Up to two plans per
                retailer. See all matches for plans without a yearly estimate.
              </p>
            {:else}
              <input
                type="search"
                aria-label={reviewing ? 'Search restricted plans' : 'Search matching plans'}
                placeholder="Retailer, plan name, or ID"
                bind:value={search}
              />
              {#if searching}<span role="status">{displayed.length} found</span>{/if}
            {/if}
          </div>
        {/if}
        {#if displayed.length}
          <PlanTable
            bind:this={table}
            bind:order
            bind:expanded={navigation.expanded}
            rows={displayed.map((row) => ({ ...row, label: nameFor(row) }))}
            {reference}
            {prices}
            {period}
            {starred}
            {toggleStar}
            {description}
            {details}
          />
        {/if}
        {#if displayed.length}
          <p class="caption">
            {@render caption(hasBoost)}
          </p>
        {/if}
      </section>
      {#if !reviewing && editable && editable.comparison.comparableKeys.length >= 2}
        <SeasonalCosts model={editable} keys={displayed.map((row) => row.facts.key)} {pairFor} />
      {/if}
      <p class="footer">
        {catalogueLabel} · Yearly estimates use the listed rates for a full year. Actual prices can change.
      </p>
    </div>
    {#if !catalogueNotice}<p class="footer">{availability}</p>{/if}
  </main>
</div>

<style>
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
  .circuit-note {
    margin-block: 0.65rem;
  }
  .home,
  .circuit-note,
  .caption,
  .footer {
    color: var(--secondary);
    font-size: 0.84rem;
  }
  .home {
    margin-top: 0.12rem;
    font-size: 0.91rem;
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }
  .home button {
    color: var(--green);
    font-weight: 800;
    text-decoration: underline;
    text-underline-offset: 0.18em;
    min-height: 2.75rem;
    flex: none;
    max-width: 100%;
    text-align: left;
  }
  @container (width > 43rem) {
    .home button {
      margin-block: -0.375rem;
    }
  }
  @container (max-width: 23rem) {
    .home {
      justify-content: space-between;
    }
    .home button {
      max-width: 40%;
      text-align: right;
    }
    .storage {
      display: block;
    }
    .separator {
      display: none;
    }
  }
  @container (max-width: 17rem) {
    .home {
      display: grid;
    }
    .home button {
      max-width: 100%;
      text-align: left;
    }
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
  .suggestions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem 1rem;
    padding: 0.75rem clamp(0.6rem, 2vw, 1.2rem);
    border-top: 1px solid var(--rule);
    background: var(--tint);
    font-size: 0.875rem;
  }
  .suggestions p {
    flex: 1 1 24rem;
    color: var(--secondary);
    margin: 0;
  }
  .switch {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .switch button,
  .suggestions input {
    max-width: 100%;
    min-height: 2.75rem;
    padding: 0.5rem 0.75rem;
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: var(--field-radius);
    color: var(--green);
    font-weight: 800;
  }
  .switch button[aria-pressed='true'] {
    background: var(--green);
    color: var(--surface);
  }
  .suggestions input {
    flex: 1 1 17rem;
    min-width: 0;
    font-weight: 600;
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
  .compare[aria-disabled='true'] {
    background: var(--secondary);
    cursor: not-allowed;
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
    top: 4.6rem;
    right: 1.2rem;
    font-size: 0.8rem;
  }
  .match-row {
    display: flex;
    align-items: center;
    gap: 0.25rem 1rem;
    flex-wrap: wrap;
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
    .match-row {
      justify-content: space-between;
    }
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
      padding: 0 0.6rem 0.3rem;
      gap: 0;
    }
    .match-row {
      gap: 0.25rem;
      padding-block: 0.125rem;
    }
    .matches {
      min-height: 2.75rem;
      align-content: center;
      font-size: 0.78rem;
      gap: 0 0.5rem;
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
      margin-top: 0.3rem;
    }
  }
  @container (17rem <= width <= 40rem) {
    .match-row.filtered {
      padding-right: 3.5rem;
    }
  }
  @container (max-width: 27rem) {
    .matches {
      flex-direction: column;
      justify-content: center;
      line-height: 1.35;
    }
  }
  @container (max-width:35rem) {
    main {
      padding-top: 0;
    }
    h1 {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    .home {
      font-size: 0.8rem;
      margin: 0;
      line-height: 1.25;
    }
    .summary {
      margin-block: 0.25rem;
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
