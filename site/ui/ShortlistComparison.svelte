<script lang="ts">
  import { friendlyName } from './names.ts'
  import { catalogueLabel } from '../catalogue.js'
  import type { Snippet } from 'svelte'
  import RateFilter from './RateFilter.svelte'
  import type { HouseholdTariff } from './usage.ts'
  import type { Model, Row, Season } from '../model.ts'
  import { amount } from '../format.ts'
  import {
    featureLines,
    routineLines,
    seasonalLines,
    yearlyLines,
    type Line,
  } from './shortlist-lines.ts'
  import { rateAssumption, planConditions, type DetailHome } from './details.ts'
  import { versionDates } from './lookup.ts'
  import type { PriceBand } from './prices.ts'
  import { pairLabel, shortlistCost, type shortlistLeaders } from './shortlist.ts'

  type Selection = {
    rows: Row[]
    pair: Model['comparison']['selectedPair'] | undefined
    leaders: ReturnType<typeof shortlistLeaders> | undefined
  }
  let {
    selection,
    selected,
    failure,
    rates = $bindable(),
    missing,
    home,
    controlled,
    canChange,
    onchangeplans,
    onreturn,
    description,
    nameFor,
    prices,
  }: {
    selection: Selection | undefined
    selected: string[]
    failure: boolean
    rates: HouseholdTariff['rates']
    missing: string[]
    home: DetailHome
    controlled: boolean
    canChange: boolean
    onchangeplans: (button: HTMLButtonElement) => void
    onreturn: (key?: string) => void
    description: Snippet<[Row]>
    nameFor: (row: Row) => string
    prices: (row: Row) => PriceBand[]
  } = $props()
  const periods = ['annual', 'summer', 'winter'] as const
  let heading: HTMLHeadingElement
  let viewport = $state<HTMLDivElement>()
  // Never show prices for a previous selection under the new heading.
  let ready = $derived(
    selection?.rows.length === selected.length &&
      selected.every((key, index) => selection?.rows[index]?.facts.key === key),
  )
  let rows = $derived(ready && selection ? selection.rows : [])
  let dates = $derived(versionDates(rows, home.zone))
  let count = $derived(rows.length)
  let expanded = $state({ summer: false, winter: false })
  let charges = $derived(yearlyLines(rows, home.solar))
  let features = $derived(featureLines(rows, home, prices))
  let routine = $derived(routineLines(rows, home))
  let width = $state(0)
  let height = $state(0)
  let tableHeight = $state(0)
  let left = $state(0)
  let columnWidth = $state(0)
  let visible = $derived(columnWidth ? Math.round(width / columnWidth) : 1)
  let start = $derived(columnWidth ? Math.round(left / columnWidth) : 0)
  function move(direction: number) {
    viewport?.scrollBy({ left: columnWidth * direction })
  }
  export function focusHeading() {
    viewport?.scrollTo(0, 0)
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ block: 'nearest' })
  }
  function label(period: 'annual' | Season, key: string) {
    if (selection?.pair) return pairLabel(selection.pair, period, key)
    const leaders = selection?.leaders?.[period]
    if (!leaders?.includes(key)) return ''
    return leaders.length > 1 ? 'Equal lowest estimate' : 'Lowest estimate'
  }
</script>

{#snippet cost(row: Row, period: 'annual' | Season)}
  {let estimate = $derived(
    shortlistCost(period === 'annual' ? row.annualAUD : (row[period]?.netAUD ?? null), period),
  )}
  {let difference = $derived(label(period, row.facts.key))}
  {#if controlled}
    Unavailable
  {:else}
    <strong>{estimate.text}</strong>
    {#if estimate.reason && period === 'annual'}<small>{estimate.reason}</small>{/if}
    {#if difference}<small class="lead">{difference}</small>{/if}
  {/if}
{/snippet}

{#snippet metrics(lines: Line[])}
  {#each lines as line (line.label)}
    <tr class={['metric', { subtotal: line.subtotal }]}>
      <th scope="row">{line.label}</th>
      {#each line.values as value, i (rows[i]!.facts.key)}
        <td
          class={{
            deduction: value.startsWith('−'),
            unknown: value === 'Unavailable' || value === 'Unknown',
          }}
        >
          {value}
        </td>
      {/each}
    </tr>
  {/each}
{/snippet}

{#snippet group(title: string, note: string)}
  <tr class="group"><th colspan={count + 1} scope="rowgroup">{title}<small>{note}</small></th></tr>
{/snippet}

{#snippet seasonLabel(season: Season)}
  {let name = $derived(season === 'summer' ? 'Summer' : 'Winter')}
  {#if controlled}
    {name}
  {:else}
    <button
      type="button"
      class="season"
      aria-expanded={expanded[season]}
      onclick={() => (expanded[season] = !expanded[season])}
    >
      {name}<span aria-hidden="true"></span>
    </button>
  {/if}
  <small>
    {season === 'summer'
      ? 'October–March'
      : 'April–September'}{#if !controlled && expanded[season]}{' · Typical day'}{/if}
  </small>
{/snippet}

{#snippet conditions(row: Row)}
  {const terms = $derived(planConditions(row.checks))}
  {@render description(row)}
  {#if rateAssumption(row, home)}<p>{rateAssumption(row, home)}</p>{/if}
  {#if controlled || row.annualAUD.status !== 'indicative'}
    {#if row.annualAUD.status === 'held' && row.annualAUD.reasons.includes('monthly-allowance-and-retailer-control')}Ask
      what the monthly allowance covers and what you pay above it.{/if}
  {:else if row.facts.kind === 'recurring' && row.facts.reward}
    The estimate assumes {amount(row.facts.reward.noEveningImportsAUD)} on {home.rewardPercent[
      row.facts.key
    ] ?? row.facts.reward.examplePercent}% of qualifying days.
  {/if}
  {#if terms}<p>{terms}</p>{/if}
{/snippet}

{#snippet details(row: Row)}
  <button type="button" onclick={() => onreturn(row.facts.key)}>
    {nameFor(row)} details <span aria-hidden="true">→</span>
  </button>
{/snippet}

{#snippet line(title: string, cell: Snippet<[Row]>, note = '')}
  <tr>
    <th scope="row">
      {title}{#if note}<small>{note}</small>{/if}
    </th>
    {#each rows as row (row.facts.key)}
      <td>{@render cell(row)}</td>
    {/each}
  </tr>
{/snippet}

<div class="bar">
  <h2 tabindex="-1" bind:this={heading}>
    {selected.length === 2 ? 'Head to head' : 'Compare shortlisted plans'}
  </h2>
  <RateFilter bind:rates />
  <div class="actions">
    <button type="button" onclick={() => onreturn()}>
      <span aria-hidden="true">←</span> Back to shortlist
    </button>
    {#if canChange}
      <button type="button" onclick={(event) => onchangeplans(event.currentTarget)}>
        Choose plans
      </button>
    {/if}
  </div>
</div>
{#if missing.length}
  <p class="notice" role="status">
    Outside filters · {missing.join(', ')}. Change the selection or return to the shortlist to
    adjust your filters.
  </p>
{:else if !ready}
  {#if !failure}<p class="notice" role="status">Comparing selected plans…</p>{/if}
{:else if selection}
  <div role="status" aria-atomic="true">
    {#if controlled}
      <p class="notice">
        Whole-home costs are unavailable with a controlled load. Check Household settings.
      </p>
    {:else if selection.pair?.status === 'held' || selection.leaders?.annual.length === 0}
      <p class="notice">
        Yearly comparison unavailable. Check the missing terms and restrictions below.
      </p>
    {:else}
      {#if selection.pair?.status === 'indicative' && selection.pair.close && !selection.pair.tie}
        <p class="notice">
          Close yearly estimates.
          {#if selection.pair.seasonalTradeOff}The cheaper plan changes with the season.{/if}
          Try changing winter consumption in Household settings. Each yearly estimate assumes one plan
          all year.
        </p>
      {/if}
      <span class="visually-hidden">
        {#each rows as row (row.facts.key)}{nameFor(row)} · {label('annual', row.facts.key)}
          {label('summer', row.facts.key)}
          {label('winter', row.facts.key)}.
        {/each}
      </span>
    {/if}
  </div>
  {#if columnWidth && visible < count}
    <div class="nav">
      <button
        type="button"
        aria-label="Previous plan"
        disabled={start === 0}
        onclick={() => move(-1)}
      >
        ←
      </button>
      <span aria-live="polite">Plans {start + 1}–{start + visible} of {count}</span>
      <button
        type="button"
        aria-label="Next plan"
        disabled={start + visible >= count}
        onclick={() => move(1)}
      >
        →
      </button>
    </div>
  {/if}
  <!-- A scrollable region needs a keyboard stop before the links in its last row. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    class="scroll"
    role="region"
    aria-label="Comparison by plan"
    tabindex={tableHeight > height || visible < count ? 0 : undefined}
    bind:this={viewport}
    {@attach (node) => {
      left = node.scrollLeft
    }}
    bind:clientWidth={width}
    bind:clientHeight={height}
    onscroll={() => (left = viewport?.scrollLeft ?? 0)}
  >
    <table bind:offsetHeight={tableHeight} aria-label="Shortlisted plans" style:--count={count}>
      <thead>
        <tr>
          <th scope="col">Plan <small>Local time</small></th>
          {#each rows as row (row.facts.key)}
            <th scope="col" bind:offsetWidth={columnWidth}>
              {friendlyName(row.facts)}
              {#if row.saved.pin}<small>Current plan</small>{/if}
              <small>{row.facts.planId} <span class="date">{dates.get(row.facts.key)}</span></small>
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each periods as period (period)}
          <tr class={period}>
            <th scope="row">
              {#if period === 'annual'}Yearly estimate<small>One year at listed rates</small>
              {:else}{@render seasonLabel(period)}{/if}
            </th>
            {#each rows as row (row.facts.key)}
              <td>{@render cost(row, period)}</td>
            {/each}
          </tr>
          {#if !controlled && period !== 'annual' && expanded[period]}
            {@render metrics(seasonalLines(rows, home, period))}
          {/if}
        {/each}
      </tbody>
      {#if !controlled}
        <tbody class="bill">
          {@render group('Yearly breakdown', 'Includes GST')}
          {@render metrics(charges)}
        </tbody>
      {/if}
      <tbody>
        {@render group('Plan features', 'Local time')}
        {@render metrics(features)}
      </tbody>
      {#if !controlled && routine.length}
        <tbody>
          {@render group('What you’d do', 'Based on your settings')}
          {@render metrics(routine)}
        </tbody>
      {/if}
      <tbody class="more">
        {@render line('Plan conditions', conditions)}
        {@render line('Hours and rates', details)}
      </tbody>
    </table>
  </div>
  <p class="note">
    {catalogueLabel} · Rates can change. Amounts are rounded separately. A dash means the plan has no
    listed benefit.
  </p>
{/if}

<style>
  .bar,
  .actions,
  .nav {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 1rem;
  }
  .bar {
    margin: 0.65rem 0;
  }
  h2 {
    font-size: 1.3rem;
    font-weight: 850;
    letter-spacing: -0.03em;
  }
  button {
    min-height: 2.75rem;
    font-size: 0.9rem;
    font-weight: 800;
    color: var(--green);
    text-decoration: underline;
    text-underline-offset: 0.2rem;
  }
  button:hover {
    color: var(--ink);
  }
  .actions button:last-child:not(:only-child) {
    border: 1px solid var(--green);
    padding-inline: 0.75rem;
    border-radius: var(--field-radius);
    text-decoration: none;
  }
  .nav {
    justify-content: center;
    font-weight: 700;
    font-size: 0.875rem;
    margin-bottom: 0.4rem;
  }
  .nav button {
    width: 2.75rem;
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: 50%;
    font-size: 1.35rem;
    text-decoration: none;
  }
  button:disabled {
    opacity: 0.42;
    cursor: default;
  }
  .notice {
    background: var(--check-bg);
    color: var(--check);
    padding: 0.7rem 1rem;
    border-radius: var(--field-radius);
    margin-bottom: 0.65rem;
    font-weight: 700;
  }
  .note {
    font-size: 0.85rem;
    color: var(--secondary);
    margin-top: 0.5rem;
  }
  .scroll {
    overflow: clip;
    border-radius: var(--radius);
    border: 1px solid var(--rule);
    background: var(--surface);
    scroll-padding-block-start: 6rem;
  }
  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
    text-align: left;
    font-size: 0.95rem;
    line-height: 1.4;
  }
  th,
  td {
    padding: 0.8rem 1.15rem;
    vertical-align: top;
    border-bottom: 1px solid var(--rule);
  }
  th {
    font-weight: 850;
  }
  td + td,
  th + th {
    border-left: 1px solid var(--rule);
  }
  thead {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--surface);
    font-size: 1.2rem;
  }
  tr > :first-child {
    width: 18%;
  }
  thead th:first-child {
    border-right: 0;
  }
  small {
    display: block;
    margin-top: 0.18rem;
    color: var(--secondary);
    font-size: 0.85rem;
    font-weight: 550;
  }
  .date::before {
    content: '· ';
  }
  .annual {
    color: var(--surface);
    background: var(--green);
  }
  .annual td + td {
    border-color: #50867d;
  }
  .annual small {
    color: var(--surface);
  }
  .annual .lead {
    color: var(--annual);
  }
  strong {
    font-size: 1.05rem;
    font-weight: 850;
  }
  .annual strong {
    font-size: 1.25rem;
  }
  .lead {
    font-weight: 850;
    color: var(--green);
  }
  .summer th,
  .winter th {
    background: var(--tint);
  }
  .more tr:last-child > * {
    border-bottom: 0;
    vertical-align: middle;
    padding-block: 0.2rem;
  }
  .group th {
    padding-block: 0.55rem;
    background: #deeee5;
    color: var(--green);
    font-size: 1rem;
  }
  .group small {
    display: inline-block;
    margin: 0 0 0 0.8rem;
  }
  .metric > * {
    padding-block: 0.47rem;
    font-weight: 650;
  }
  .metric th {
    color: var(--secondary);
    font-weight: 700;
  }
  .bill td {
    font-size: 1rem;
    font-weight: 750;
  }
  .bill .deduction {
    color: var(--sell);
  }
  .metric .unknown {
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--check);
  }
  .subtotal {
    background: var(--page);
  }
  .bill tr:last-child {
    background: var(--tint);
  }
  .subtotal th,
  .subtotal td {
    font-weight: 850;
    color: var(--ink);
  }
  .season {
    display: inline-flex;
    padding-right: 0.4rem;
    gap: 0.65rem;
    align-items: center;
    font: inherit;
    text-decoration: none;
  }
  .season:hover {
    text-decoration: underline;
  }
  .season span {
    width: 0.45rem;
    height: 0.45rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: translateY(-2px) rotate(45deg);
  }
  .season[aria-expanded='true'] span {
    transform: translateY(2px) rotate(225deg);
  }
  .summer th,
  .winter th {
    padding-block: 0 0.48rem;
  }
  .summer small,
  .winter small {
    margin: 0;
  }
  .summer td,
  .winter td {
    vertical-align: middle;
  }
  .season + small {
    margin-top: -0.28rem;
  }
  .more tr:first-child > * {
    border-top: 1px solid var(--rule);
  }
  @container (max-width:60rem) {
    .scroll {
      container-type: inline-size;
      overflow: auto;
      max-height: 80dvh;
      scroll-snap-type: x mandatory;
    }
    table,
    thead,
    tbody {
      display: block;
    }
    table {
      width: max(100%, calc(var(--count) * 50cqi));
      font-size: 0.875rem;
    }
    tr {
      display: grid;
      grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    }
    tr > :first-child {
      grid-column: 1/-1;
      width: 100cqi;
      position: sticky;
      left: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0 0.5rem;
      padding-block: 0.45rem;
    }
    thead tr > :first-child {
      position: absolute;
      clip-path: inset(50%);
      width: 0;
      height: 0;
      padding: 0;
      overflow: hidden;
    }
    thead th:nth-child(2) {
      border-left: 0;
    }
    th,
    td {
      padding: 0.6rem 0.68rem;
    }
    thead th {
      font-size: 1rem;
      scroll-snap-align: none start;
    }
    small {
      font-size: 0.8rem;
    }
    .date {
      display: block;
    }
    .date::before {
      content: none;
    }
    th small {
      margin: 0;
    }
    strong {
      font-size: 0.95rem;
    }
    .annual strong {
      font-size: 1.08rem;
    }
    .summer th:first-child,
    .winter th:first-child {
      padding-block: 0;
    }
    .season + small {
      margin: 0;
    }
    .group th:first-child {
      padding-block: 0.52rem;
      font-size: 0.94rem;
    }
    .group small {
      margin: 0;
    }
    .metric th:first-child {
      padding-block: 0.42rem 0.1rem;
      font-size: 0.8rem;
      border-bottom: 0;
    }
    .metric td {
      padding-block: 0.1rem 0.42rem;
    }
    .bill td {
      font-size: 0.92rem;
    }
    .annual td {
      padding-top: 0;
    }
    .annual th {
      border: 0;
    }
    .bar {
      margin-bottom: 0.35rem;
    }
    .actions:not(:has(button:only-child)) {
      width: 100%;
      gap: 0 0.5rem;
    }
  }
  @container (max-width:19rem) {
    table {
      width: calc(var(--count) * 100cqi);
    }
    thead th small {
      font-size: 0.72rem;
    }
  }
</style>
