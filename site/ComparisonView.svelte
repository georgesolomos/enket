<script lang="ts">
  import { retailBrand } from '../src/national/terms.ts'
  import { retailerName } from './ui/names.ts'
  import { availability, catalogueLabel } from './catalogue.ts'
  import { tick, type Snippet } from 'svelte'
  import ShortlistChoice from './ui/ShortlistChoice.svelte'
  import ShortlistComparison from './ui/ShortlistComparison.svelte'
  import OtherTariffs from './ui/OtherTariffs.svelte'
  import EnketHeader from './ui/EnketHeader.svelte'
  import CurrentPlan from './ui/CurrentPlan.svelte'
  import { offerTab, tabs, type Tab } from './ui/offer-tabs.ts'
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
    details: planDetails,
    caption,
    catalogueNotice,
    onchangehome,
    onforget,
    order = $bindable(),
    rates = $bindable(),
    appliedRates,
    circuit = $bindable(),
    current = $bindable(),
    usage = $bindable(),
    payment = $bindable(),
    includeOffers = $bindable(),
    filters = $bindable(),
    hiddenRetailers = $bindable(),
    starred = $bindable(),
    system = $bindable(),
    preferences = $bindable(),
    selected = $bindable(),
    comparing = $bindable(),
  }: Omit<Settings, 'solarKW'> & {
    navigation?: Navigation
    // The site keeps the last completed rows while the worker recalculates.
    appliedRates?: Settings['rates']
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
    onforget?: (() => void) | undefined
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
  let brands = $derived.by(() => {
    const counts = new Map<string, number>()
    for (const row of Object.values(model.versions)) {
      if (row.blocks.includes('circuit-mismatch')) continue
      const id = retailBrand(row.facts)
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
    return counts
  })
  let lastHidden = $state<string>()
  let undo = $state<HTMLButtonElement>()
  async function hideBrand(brand: string) {
    hiddenRetailers = [...hiddenRetailers, brand]
    lastHidden = brand
    await tick()
    undo?.focus()
  }
  let visibleStars = $derived(
    starred.filter((key) => {
      const row = model.versions[key]
      return !row || !hiddenRetailers.includes(retailBrand(row.facts))
    }),
  )
  let filtered = $derived(
    model.comparison.matchingKeys
      .filter((key) => !disputed || !filters.shortlistOnly || starred.includes(key))
      .map((key) => model.versions[key]!)
      .filter((row) => !row.blocks.includes('circuit-mismatch')),
  )
  // Search and tab navigation never change the worker's picks or reference.
  const id = $props.id()
  let search = $state('')
  let inspecting = $state<Tab>()
  let initialTab = $derived<Tab>(
    filtered.length && filtered.every((row) => offerTab(row) === 'Unpriced')
      ? 'Unpriced'
      : 'Matches',
  )
  let active = $derived<Tab>(filters.shortlistOnly ? 'Matches' : (inspecting ?? initialTab))
  let reviewing = $derived(active !== 'Matches')
  let shown = $derived(
    filters.shortlistOnly ? filtered : filtered.filter((row) => offerTab(row) === 'Matches'),
  )
  let groups = $derived(Object.groupBy(searchRows(filtered, search), offerTab))
  let displayed = $derived(
    filters.shortlistOnly ? searchRows(filtered, search) : (groups[active] ?? []),
  )
  let alternatives = $derived(tabs.filter((tab) => tab !== active && groups[tab]?.length))
  let comparable = $derived(new Set(model.comparison.comparableKeys))
  let priced = $derived(displayed.filter((row) => comparable.has(row.facts.key)))
  let group = $derived(JSON.stringify([active, search, applicable, rates, circuit, includeOffers]))
  function searchRows(rows: Row[], query: string) {
    const text = query.trim().toLowerCase()
    return text
      ? rows.filter(
          (row) => listingMatches(row.facts, text) || nameFor(row).toLowerCase().includes(text),
        )
      : rows
  }
  function focusTab(tab: Tab) {
    inspecting = tab
    document.getElementById(id + '-' + tab)?.focus()
  }
  function switchTab(event: KeyboardEvent, tab: Tab) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    if (event.key === 'Home') return focusTab('Matches')
    if (event.key === 'End') return focusTab('Unpriced')
    const step = event.key === 'ArrowLeft' ? -1 : 1
    focusTab(tabs.at((tabs.indexOf(tab) + step) % tabs.length)!)
  }
  async function openPick(key: string) {
    inspecting = offerTab(model.versions[key]!)
    if (!displayed.some((row) => row.facts.key === key)) search = ''
    await tick()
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
  async function returnToList() {
    comparing = false
    await tick()
    ;(launch ?? shortlistButton)?.focus()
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

  let comparison = $derived.by(() => {
    if (!editable || !reference) return null
    const key = editable.comparison.comparableKeys.find((key) => key !== reference.key)
    const other = key
      ? editable.versions[key]
      : filtered.find((row) => row.facts.key !== reference.key)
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
    hiddenRetailers = []
    inspecting = undefined
    search = ''
    if (controls) controls.clear()
    else {
      filters.shortlistOnly = false
      shortlistButton?.focus()
    }
  }
  let routineHint = $derived.by(() => {
    const { grid, routine } = preferences
    if (!battery || !editable || !filtered.length || unsupportedCircuit) return ''
    const { inverterKW, reserveKWh, usableKWh, exportLimitKW } = editable.assumptions
    if (
      !editable.comparison.annualPick &&
      filtered.some((row) => row.blocks.includes('import-limit'))
    )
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
  <EnketHeader location={home.postcode + ' · ' + supply.distributor} {onchangehome} {onforget} />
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
          postcode={home.postcode}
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
        {#if summary && filtered.length}
          <RoutineSummary {...summary} {notice} source={comparison?.source} onopen={openPick} />
        {:else if !filtered.length}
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
      {#if lastHidden && hiddenRetailers.includes(lastHidden)}
        <p class="empty" role="status">
          {retailerName(lastHidden)} plans hidden.
          <button
            type="button"
            bind:this={undo}
            onclick={() => {
              hiddenRetailers = hiddenRetailers.filter((id) => id !== lastHidden)
              lastHidden = undefined
              shortlistButton?.focus()
            }}
          >
            Undo
          </button>
        </p>
      {/if}
      <section aria-label="Plan comparison">
        <div class="filters">
          <div class="match-row">
            <div
              class={['matches', { active: activeFilters || usageFiltered }]}
              aria-live="polite"
              aria-atomic="true"
            >
              {#if filters.shortlistOnly}
                <b>Shortlist · {displayed.length}</b>
              {:else}
                <div class="tabs" role="tablist" aria-label="Plans to show">
                  {#each tabs as tab (tab)}
                    <button
                      type="button"
                      role="tab"
                      id={id + '-' + tab}
                      aria-selected={active === tab}
                      aria-controls={id + '-plans'}
                      tabindex={active === tab ? 0 : -1}
                      onkeydown={(event) => switchTab(event, tab)}
                      onclick={() => (inspecting = tab)}
                    >
                      {tab}
                      <span>{groups[tab]?.length ?? 0}</span>
                    </button>
                  {/each}
                </div>
              {/if}
              {#if !reviewing && !unsupportedCircuit && editable}
                <span class="visually-hidden">
                  {priced.length} yearly {priced.length === 1 ? 'estimate' : 'estimates'}
                </span>
              {/if}
            </div>
            {#if editable && !comparing}<RateFilter bind:rates />{/if}
          </div>
          <div class="key"><PriceLegend {schedules} /></div>
          <div class="tools">
            <div class="buttons">
              {#if disputed}
                <ShortlistFilter
                  count={starred.length}
                  bind:pressed={filters.shortlistOnly}
                  bind:button={shortlistButton}
                />
              {:else}
                <PlanFilters
                  bind:rates
                  {brands}
                  bind:hiddenRetailers
                  bind:this={controls}
                  {solar}
                  {battery}
                  count={visibleStars.length}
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
            <label class="finder">
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                stroke="currentColor"
                fill="none"
                stroke-width="2"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
              </svg>
              <input
                type="search"
                aria-label={filters.shortlistOnly ? 'Search shortlist' : 'Search all plans'}
                placeholder="Search plans"
                bind:value={search}
              />
            </label>
          </div>
        </div>
        <div
          role={filters.shortlistOnly ? undefined : 'tabpanel'}
          id={id + '-plans'}
          aria-labelledby={filters.shortlistOnly ? undefined : id + '-' + active}
        >
          {#if !displayed.length}
            <p class="nothing">
              {#if !filters.shortlistOnly && alternatives.length}
                {#each alternatives as tab (tab)}
                  <button type="button" onclick={() => focusTab(tab)}>
                    View {groups[tab]!.length}
                    {tab.toLowerCase()} →
                  </button>
                {/each}
              {:else if search.trim()}No results. Try another search or change a filter.{/if}
            </p>
          {:else}
            <PlanTable
              {group}
              usageFiltered={!disputed && (appliedRates ?? rates) !== 'any'}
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
            >
              {#snippet details(row: Row, close: () => void)}
                {@render planDetails(row, close)}
                {#if editable}
                  {let brand = $derived(retailBrand(row.facts))}
                  <button type="button" class="hide" onclick={() => hideBrand(brand)}>
                    Hide all {retailerName(brand)} plans
                  </button>
                {/if}
              {/snippet}
            </PlanTable>
          {/if}
        </div>
        {#if displayed.length}
          <p class="caption">
            {@render caption(hasBoost)}
          </p>
        {/if}
      </section>
      {#if editable && !reviewing && priced.length >= 2}
        <SeasonalCosts
          {group}
          model={editable}
          keys={priced.map((row) => row.facts.key)}
          {pairFor}
        />
      {/if}
      <p class="footer">
        {catalogueLabel} · Yearly estimates use the listed rates for a full year. Actual prices can change.
      </p>
    </div>
    {#if !catalogueNotice}<p class="footer">{availability}</p>{/if}
  </main>
</div>

<style>
  .hide {
    min-height: 44px;
    color: var(--green);
    font-weight: 750;
    margin: 0 1rem 0.5rem;
    text-decoration: underline;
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
  .tabs {
    display: flex;
    gap: 1.3rem;
    flex-wrap: wrap;
  }
  .matches {
    min-width: 0;
  }
  .active .tabs button[aria-selected='true'] span {
    background: var(--annual);
    color: var(--ink);
  }
  .tabs button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-height: 44px;
    color: var(--secondary);
    font-size: 1rem;
    font-weight: 750;
    border-bottom: 3px solid transparent;
  }
  .tabs button[aria-selected='true'] {
    border-color: var(--green);
    color: var(--green);
    font-weight: 900;
  }
  .tabs span {
    background: var(--tint);
    padding: 0.05rem 0.5rem;
    font-size: 0.85rem;
    border-radius: 1rem;
  }
  .tabs [aria-selected='true'] span {
    background: var(--green);
    color: var(--surface);
  }
  .tabs button:hover {
    color: var(--green);
    border-color: var(--green);
  }
  .nothing {
    padding: 0.6rem 1.2rem;
    color: var(--secondary);
    font-size: 0.9rem;
  }
  .nothing button {
    min-height: 44px;
    color: var(--green);
    font-weight: 800;
  }
  .finder {
    position: relative;
    display: flex;
    align-items: center;
    justify-self: end;
    width: min(100%, 18rem);
  }
  .finder svg {
    position: absolute;
    left: 0.8rem;
    pointer-events: none;
    color: var(--secondary);
  }
  .finder input {
    appearance: none;
    border: 1px solid var(--field-border);
    background: var(--surface);
    min-width: 0;
    width: 100%;
    padding-left: 2.45rem;
    border-radius: 2rem;
    font-size: 0.9rem;
    min-height: 44px;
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
  .tools {
    display: contents;
    grid-column: 1/-1;
    grid-template-columns: auto minmax(12rem, 1fr);
    align-items: center;
    gap: 0.5rem;
  }
  .buttons:has(.compare) {
    display: grid;
    gap: 0.5rem;
  }
  @container (width > 65rem) {
    .tools {
      display: grid;
    }
  }
  @container (width > 32rem) {
    .tools:has(.compare) {
      display: grid;
    }
  }
  @container (32rem < width <= 70rem) {
    .buttons:has(.compare) {
      display: contents;
    }
    .buttons:has(.compare) > :global(:first-child) {
      grid-column: 1/-1;
    }
  }
  @container (width > 70rem) {
    .buttons:has(.compare) {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: center;
    }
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
  }
  .compare[aria-disabled='true'] {
    background: var(--secondary);
    cursor: not-allowed;
  }
  .compare:hover {
    background: var(--ink);
  }
  .caption,
  .key {
    justify-self: end;
  }
  .caption {
    padding: 0.5rem 1.2rem;
    font-size: 0.8rem;
    color: var(--secondary);
  }

  .match-row {
    display: flex;
    align-items: center;
    gap: 0.25rem 1rem;
    flex-wrap: wrap;
  }
  @container (max-width:65rem) {
    .finder {
      width: 100%;
      margin-block: 0.35rem;
    }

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
  @container (max-width:32rem) {
    .filters {
      grid-template-columns: auto minmax(0, 1fr);
      column-gap: 0.4rem;
    }
    .filters .match-row {
      display: contents;
    }
    .tabs {
      width: 100%;
      gap: 0.3rem;
    }
    .tabs button {
      flex: 1;
      font-size: 0.9rem;
    }
    .matches,
    .filters .buttons,
    .filters .key {
      grid-column: 1/-1;
    }
    .matches {
      grid-row: 1;
    }
    .filters .finder {
      grid-area: 2/2;
    }
    .filters .key {
      grid-row: 3;
    }
    .filters .buttons {
      grid-row: 4;
    }
    .match-row :global(select) {
      font-size: 0.84rem;
      padding-inline: 0.75rem 1.8rem;
    }
  }
  @container (max-width:18rem) {
    .filters {
      grid-template-columns: minmax(0, 1fr);
    }
    .filters .finder {
      grid-area: 3/1;
    }
    .filters .key {
      grid-row: 4;
    }
    .filters .buttons {
      grid-row: 5;
    }
    .tabs button {
      flex: 1 1 100%;
      flex-wrap: wrap;
    }
    .match-row :global(div:has(> select)) {
      max-width: 100%;
    }
    .match-row :global(select) {
      max-width: 100%;
    }
  }
</style>
