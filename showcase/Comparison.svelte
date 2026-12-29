<script lang="ts">
  import { examples } from './generated/cases.ts'
  import { solarRates, batteryRates } from './rates.ts'
  import { cents, describePrice } from '../site/ui/prices.ts'
  import { amount, energy, type Row } from '../site/html.ts'
  import { daily } from '../site/words.ts'
  import type { Query } from '../src/national/request.ts'
  import PlanTable from '../site/ui/PlanTable.svelte'
  import RoutineChoice from '../site/ui/RoutineChoice.svelte'
  import RoutineSummary from '../site/ui/RoutineSummary.svelte'

  let { scenario }: { scenario: keyof typeof examples } = $props()
  let disputed = $derived(scenario === 'disputed')
  let solar = $derived(scenario === 'solar')
  let prices = $derived(solar ? solarRates : batteryRates)
  let strategy = $state<Query['strategy']>('balanced')
  let model = $derived(scenario === 'disputed' ? examples.disputed : examples[scenario][strategy])
  let rows = $derived(model.comparison.displayKeys.map((key) => model.versions[key]!))
  let pair = $derived(model.comparison.leadingPair)
  let winter = $derived(plan(model.comparison.winterPick))
  let summer = $derived(plan(model.comparison.summerPick))
  let annual = $derived(plan(model.comparison.annualPick))
  let day = $derived(winter?.winter)
  let paid = $derived(day?.effort.includes('paid-refill'))
  let timer = $derived(rows[0]?.datedExamples?.june)
  let charge = $derived(timer?.status === 'physical-only' ? timer.charging : null)
  let starred = $state<string[]>([])
  let filter: HTMLButtonElement
  let shortlist = $state(false)
  let shown = $derived(shortlist ? rows.filter((r) => starred.includes(r.facts.key)) : rows)
  function plan(key: string | null) {
    return key ? model.versions[key] : undefined
  }
  function toggleStar(key: string) {
    if (shortlist && starred.includes(key)) filter.focus()
    starred = starred.includes(key) ? starred.filter((k) => k !== key) : [...starred, key]
  }
  function winterNote() {
    if (solar) return 'Use solar first, then top up.'
    const alternative = examples.winter[paid ? 'set-and-forget' : 'balanced'].comparison.winterPick
    const other = plan(alternative)
    if (!other || other === winter) return 'Compare both winter days below.'
    return paid
      ? 'Midday only? ' + other.label + ' costs less.'
      : 'A second timer puts ' + other.label + ' ahead.'
  }
  function summerNote() {
    if (!solar) return 'Both plans cost the same.'
    if (summer?.summer?.effort.includes('stored-sale'))
      return 'Sell ' + energy(summer.summer.storedSolarKWh) + ' at 18:00⁠–⁠21:00 if eligible.'
    return 'Sell spare solar as you generate it.'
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
    {#if annual?.annualAUD.status === 'indicative' && summer?.summer && winter && day && pair.status === 'indicative'}
      <RoutineSummary
        title="Plan picks and charging"
        facts={[
          {
            label: shortlist ? 'Annual pick · All plans' : 'Annual pick',
            value: pair.tie ? 'Tie' : annual.label,
            note: amount(annual.annualAUD.value) + ' per year',
          },
          {
            label: 'Summer pick',
            value: pair.summer.tie ? 'Tie' : summer.label,
            cost: daily(summer.summer) + '/day',
            note: summerNote(),
          },
          {
            label: 'Winter pick',
            value: pair.winter.tie ? 'Tie' : winter.label,
            cost: daily(day) + '/day',
            note: winterNote(),
          },
        ]}
        check={'Ask your retailer if the free hours cover battery charging. Your home uses ' +
          energy(day.freeHouseKWh).replace(' ', ' ') +
          ' of the shared 24 kWh.'}
      >
        <strong>Winter charging</strong> · Charge {energy(day.freeChargeKWh)} at <b>11:00–15:00</b>.
        {#if paid}
          Top up another {energy(day.paidChargeKWh)} at <b>04:00–06:00</b> at the overnight rate.
        {:else if !solar}
          Buy the remaining {energy(day.peakKWh)} at 16:00–20:00.
        {:else}
          Keep it for tonight.
        {/if}
      </RoutineSummary>
    {:else if charge}
      <RoutineSummary
        title="Winter routine"
        facts={[
          { label: '12 June 2027', value: 'Price disputed', note: 'Wait before setting a timer.' },
          {
            label: 'Listed hours',
            value: charge.from + '–' + charge.until,
            note: energy(charge.houseKWh) + ' for your home.',
          },
          {
            label: 'Room to charge',
            value: energy(charge.usefulInputKWh),
            note: 'No confirmed free allowance.',
          },
        ]}
        check="Ask the retailer for the price per kWh, the daily limit and whether you can charge your battery."
      />
    {/if}

    <section aria-label="Plan comparison">
      <div class="tools">
        <h2>{disputed ? 'Listed window' : 'Plan rates'}</h2>
        {#if !disputed}
          <div class="legend">
            <b>¢/kWh</b>
            <span><i class="free"></i>Free</span>
            <span><i class="low"></i>Low</span>
            <span><i class="peak"></i>Peak</span>
            {#if solar}<span><i class="boost"></i>Export boost*</span>{/if}
          </div>
        {/if}
        <button
          bind:this={filter}
          type="button"
          aria-pressed={shortlist}
          onclick={() => (shortlist = !shortlist)}
        >
          {shortlist ? '✓ ' : ''}Shortlist · {starred.length}
        </button>
      </div>
      <p class="caption">
        {#if disputed}
          The dashed window shows possible hours only. The listing gives no price unit.
        {:else if solar}
          * Check permission to sell stored solar. Rates include GST. Negative totals are credits.
        {:else}
          Listed rates before GST. Totals include GST. Stripes mark hours outside the example.
        {/if}
      </p>
      {#if shown.length}
        <PlanTable
          rows={shown}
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
              filter.focus()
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
    {#if row.facts.kind === 'recurring' && row.facts.sale}
      {cents(row.facts.sale.first)} for the first {row.facts.sale.firstKWh} kWh of stored solar at
      <span class="hours">{row.facts.sale.from}–{row.facts.sale.until}</span>, then {cents(
        row.facts.sale.tail,
      )}.
      {#if !row.summer.effort.includes('stored-sale')}Evening sales are off.{/if}
    {:else if row.facts.kind === 'recurring' && row.facts.directAUDPerKWh !== null}
      Sell spare solar directly for {cents(row.facts.directAUDPerKWh)}/kWh.
    {/if}
  {:else if row.winter}
    {#if row.winter.effort.includes('paid-refill')}
      Top up at 04:00 instead of buying power at the evening rate.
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
      Winter charging from the grid · {energy(row.winter.freeChargeKWh)} at 11:00–15:00.
      {#if row.winter.effort.includes('paid-refill')}Paid top-up · 04:00–06:00 at the overnight rate
        for {energy(row.winter.paidChargeKWh)}.{/if}
    </p>
    <p>
      The battery delivers {energy(row.winter.deliveredKWh)} after 5% loss each way. We keep 2 kWh in
      reserve.
    </p>
    <p>
      Daily supply ${row.facts.supplyAUD}
      {row.facts.purchaseGST === 'included' ? 'including' : 'before'} GST. Purchases {amount(
        row.winter.purchasesAUD,
      )} including GST. Total {daily(row.winter)} per winter day.
    </p>
    <p>
      Year from {row.period?.from} to {row.period?.through}. Both plans assume a 6 kW import limit
      and no separate hot water circuit.
    </p>
  {:else if row.facts.kind === 'dated'}
    <p>
      The listing says {row.facts.listedPrice} without a unit. We can’t verify a free allocation or estimate
      a cost.
    </p>
    <p>
      At a 6 kW import limit, three hours allow 18 kWh. Household use leaves room for the battery.
      The retailer still needs to confirm access.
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
  .hours,
  b {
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
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 1rem;
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--secondary);
    align-items: center;
  }
  .legend span {
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }
  i {
    display: inline-block;
    width: 0.9rem;
    height: 0.75rem;
    border-radius: 0.2rem;
  }
  @container (max-width:40rem) {
    .legend {
      order: 1;
      width: 100%;
      gap: 0.3rem 0.7rem;
      font-size: 0.8rem;
    }
  }
  .caption {
    padding: 0 1.25rem 0.85rem;
  }
  .tools button,
  .empty button {
    font-weight: 700;
    font-size: 0.875rem;
    color: var(--green);
    padding: 0.45rem 0.85rem;
    border: 1px solid var(--green);
    border-radius: 2rem;
  }
  .tools button[aria-pressed='true'],
  button:hover {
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
