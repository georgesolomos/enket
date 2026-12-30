<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Model, Row, Season } from '../model.ts'
  import { amount, energy } from '../format.ts'
  import { winterCharging } from './charging.ts'
  import type { DetailHome } from './details.ts'
  import { versionDates } from './lookup.ts'
  import { cents, describePrice, type PriceBand } from './prices.ts'
  import { pairLabel, shortlistCost, type shortlistLeaders } from './shortlist.ts'

  type Selection = {
    rows: Row[]
    pair: Model['comparison']['selectedPair'] | undefined
    leaders: ReturnType<typeof shortlistLeaders> | undefined
  }
  let {
    selection,
    missing,
    home,
    controlled,
    canChange,
    onchangeplans,
    onreturn,
    description,
    prices,
  }: {
    selection: Selection | undefined
    missing: string[]
    home: DetailHome
    controlled: boolean
    canChange: boolean
    onchangeplans: (button: HTMLButtonElement) => void
    onreturn: (key?: string) => void
    description: Snippet<[Row]>
    prices: (row: Row) => PriceBand[]
  } = $props()
  const periods = ['annual', 'summer', 'winter'] as const
  let heading: HTMLHeadingElement
  let viewport = $state<HTMLDivElement>()
  let rows = $derived(selection?.rows ?? [])
  let dates = $derived(versionDates(rows, home.zone))
  let count = $derived(rows.length)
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

{#snippet sales(row: Row)}
  {let day = $derived(row.summer)}
  {let bands = $derived(prices(row).filter((b) => b.track === 'sell'))}
  {let direct = $derived(bands.find((b) => !b.stored))}
  {let stored = $derived(bands.find((b) => b.stored))}
  {#if home.exportLimitKW === 0}
    Grid export is zero. No solar sales.
  {:else if row.blocks.length || day?.netAUD.status !== 'indicative'}
    {#if direct?.priceAUDPerKWh != null}Direct solar · {cents(
        direct.priceAUDPerKWh,
      )}/kWh.{' '}{/if}Sales estimate unavailable.
  {:else}
    {#if day.effort.includes('stored-sale') && stored}
      Sell <b>{energy(day.storedSolarKWh)}</b> from the battery if eligible.
      {describePrice(stored)}.
    {:else if home.battery}
      No evening sale.
    {/if}
    {#if Number(day.directSolarKWh) > 0}
      Direct solar · <b>{energy(day.directSolarKWh)}</b>{#if direct?.priceAUDPerKWh != null}{' '}at {cents(
          direct.priceAUDPerKWh,
        )}/kWh{/if}.
    {:else}No direct exports.{/if}
  {/if}
{/snippet}

{#snippet winter(row: Row)}
  {let charging = $derived(winterCharging(row, home))}
  {#if row.blocks.length || row.winter?.netAUD.status !== 'indicative'}
    No confirmed charging instructions.
  {:else if charging}
    {#each charging.steps as step}
      <p>
        {step.action === 'paid-refill' ? 'Paid' : 'Free'} top-up · <b>{energy(step.kWh)}</b> at
        <b>{step.from}–{step.until}</b> if permitted.
      </p>
    {/each}
    {charging.allowance ?? ''}
    {charging.note}
  {:else}
    No grid top-up.
    {#if Number(row.winter.peakKWh) > 0}Buy {energy(row.winter.peakKWh)} in the evening.{/if}
  {/if}
{/snippet}

{#snippet usage(row: Row)}
  {let band = $derived(prices(row).find((b) => b.track === 'buy' && b.tier?.shared))}
  {#if band && row.summer?.freeHouseKWh != null && row.winter?.freeHouseKWh != null}
    {band.from}–{band.until} · {energy(row.summer.freeHouseKWh)} in summer and {energy(
      row.winter.freeHouseKWh,
    )} in winter.
  {:else}No confirmed household allowance.{/if}
{/snippet}

{#snippet conditions(row: Row)}
  {@render description(row)}
  {#if controlled || row.annualAUD.status !== 'indicative'}
    {#if row.annualAUD.status === 'held' && row.annualAUD.reasons.includes('monthly-allowance-and-retailer-control')}Ask
      what the monthly allowance covers and what you pay above it.{/if}
  {:else if row.facts.kind === 'recurring' && row.facts.reward}
    The estimate assumes {amount(row.facts.reward.noEveningImportsAUD)} on {home.rewardPercent[
      row.facts.key
    ] ?? row.facts.reward.examplePercent}% of qualifying days.
  {:else if row.facts.kind === 'recurring' && !row.facts.payment && row.facts.vpp === 'not-indicated'}
    {#if home.solar && home.exportLimitKW > 0}Confirm your solar credit.{:else}Check your meter and
      network tariff.{/if}
  {/if}
{/snippet}

{#snippet details(row: Row)}
  <button type="button" onclick={() => onreturn(row.facts.key)}>
    {row.label} details <span aria-hidden="true">→</span>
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
    {count === 2 ? 'Head to head' : 'Compare shortlisted plans'}
  </h2>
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
      <span class="visually-hidden">
        {#each rows as row}{row.label} · {label('annual', row.facts.key)}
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
              {row.label}
              {#if row.saved.pin}<small>Current plan</small>{/if}
              <small>{row.facts.planId} <span class="date">{dates.get(row.facts.key)}</span></small>
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each periods as period}
          <tr class={period}>
            <th scope="row">
              {#if period === 'annual'}Yearly estimate<small>One plan all year</small>
              {:else if period === 'summer'}Summer<small>October–March</small>
              {:else}Winter<small>April–September</small>{/if}
            </th>
            {#each rows as row (row.facts.key)}
              <td>{@render cost(row, period)}</td>
            {/each}
          </tr>
          {#if !controlled}
            {#if period === 'summer' && home.solar}{@render line(
                'Summer sales',
                sales,
                'Typical day',
              )}{/if}
            {#if period === 'winter' && home.battery}{@render line(
                'Winter charging',
                winter,
                'Typical day',
              )}{/if}
          {/if}
        {/each}
        {#if !controlled && !home.solar}{@render line(
            'Home in free hours',
            usage,
            'Typical day',
          )}{/if}
        {@render line('Check before switching', conditions)}
        {@render line('Hours and rates', details)}
      </tbody>
    </table>
  </div>
  <p class="note">
    Fictional plans · Local time · Eligibility unconfirmed. Compare estimates for the same home and
    routine.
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
  tr:last-child > * {
    border-bottom: 0;
    vertical-align: middle;
    padding-block: 0.2rem;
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
