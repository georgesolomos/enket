<script lang="ts">
  import type { Row, Model } from './model.ts'
  import { amount, words, conditions, energy, routinePrice, shiftDirection } from './format.ts'
  import { planDate } from './ui/details.ts'
  let { row, home, onclose }: { row: Row; home: Model['assumptions']; onclose?: () => void } =
    $props()
  let checks = $derived(
    row.checks.filter(
      (check) =>
        (home.battery || check !== 'battery-access') &&
        (home.solar || check !== 'export-agreement'),
    ),
  )
  let timers = $derived.by(() => {
    if (!row.datedExamples) return []
    const { january, june } = row.datedExamples
    const days = [january, june]
    const current = row.currentTimer
    if (current && !days.some((day) => day.date === current.date)) days.unshift(current)
    return days
  })
</script>

<div class={{ expanded: !!onclose }}>
  {#if row.datedExamples}
    <p>Local hours for this offer</p>
    <dl>
      {#each timers as day}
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
    {#if timers.some((day) => day.status === 'physical-only')}
      <p>
        Price disputed. The listing conflicts with the free claim and lacks a price unit. Wait
        before setting a timer. Ask the retailer for the price per kWh and the shared daily limit.
      </p>
    {:else if timers.some((day) => day.status === 'indicative' && day.charging.conditional)}
      <p>
        Check eligibility and the daily limit for each date. Listed hours can shift with daylight
        saving.
      </p>
    {/if}
  {:else if row.day && row.blocks.some((block) => block !== 'example-only')}
    <p>
      Daily comparison unavailable.
      {#if row.exclusions.length}Requires {conditions(row.exclusions)}.{/if}
      {#if row.ownerConflicts.length}You declined {conditions(row.ownerConflicts)}.{/if}
      {#if row.blocks.includes('circuit-mismatch')}Check the circuit on your bill.{/if}
    </p>
  {:else if row.day}
    {let day = $derived(row.day)}
    {let move = $derived(day.moveAppliances)}
    {let grid = $derived(day.gridRefill)}
    {let solar = $derived(day.spareSolar)}
    {let refill = $derived(grid ?? solar)}
    <p>
      Example day · {day.generalUseKWh.midday} kWh at midday, {day.generalUseKWh.evening} kWh in the evening,
      and {day.generalUseKWh.night} kWh overnight. Compare one routine at a time. Midday runs {day.localHours.midday.join(
        '–',
      )} local time.
    </p>
    <dl>
      <dt>Usual routine</dt>
      <dd>{routinePrice(day.unchangedPriceBasis, day.unchangedAUD, home.importLimitKW)}</dd>
      <dt>
        {Number(move.kWh)
          ? 'Move ' + energy(move.kWh) + ' to midday'
          : 'No room to move appliances'}
      </dt>
      <dd>{routinePrice(move.priceBasis, move.purchasesAUD, home.importLimitKW)}</dd>
      {#if grid}
        <dt>Charge {grid.inputKWh} kWh from the grid</dt>
        <dd>{routinePrice(grid.priceBasis, grid.purchasesAUD, home.importLimitKW)}</dd>
      {/if}
      {#if solar}
        <dt>Charge {solar.inputKWh} kWh from spare solar</dt>
        <dd>{routinePrice(solar.priceBasis, solar.purchasesAUD, home.importLimitKW)}</dd>
      {/if}
    </dl>
    {#if day.unchangedPriceBasis === 'held-missing-unit'}
      <p>The listing is missing a price unit. Check the rate before comparing costs.</p>
    {:else if [day.unchangedAUD, move.purchasesAUD, grid?.purchasesAUD, solar?.purchasesAUD].some((price) => price != null)}
      <p>Daily estimates include supply and GST.</p>
    {/if}
    {#if refill}
      <p>
        Check battery access first. After losses, a {refill.inputKWh} kWh midday refill delivers
        {energy(refill.deliveredKWh)} in the evening.
      </p>
    {/if}
    {#if solar}
      <p>
        The solar example assumes the spare power would otherwise go unused. A lost export credit
        would reduce the benefit.
      </p>
    {/if}
  {/if}
  {#if row.shift?.comparison}
    {let shift = $derived(row.shift.comparison)}
    <p>Moving {energy(shift.kWh)} · Energy component only</p>
    {#if shift.noonAUD === null || shift.eveningAUD === null}
      <p>
        {shift.noon.from}–{shift.noon.until} compared with {shift.evening.from}–{shift.evening
          .until}. {shiftDirection(shift.signal)} Confirm the units before comparing costs.
      </p>
    {:else}
      <dl>
        <dt>{shift.noon.from}–{shift.noon.until}</dt>
        <dd>{amount(shift.noonAUD)}</dd>
        <dt>{shift.evening.from}–{shift.evening.until}</dt>
        <dd>{amount(shift.eveningAUD)}</dd>
      </dl>
    {/if}
  {/if}

  {#if checks.length}<p>Check before choosing · {words(checks)}</p>{/if}
  {#if row.annualAUD.status === 'held'}
    <p class="held">Yearly estimate unavailable · {words(row.annualAUD.reasons)}</p>
  {/if}

  {#if onclose}
    <button type="button" aria-label={'Close details for ' + row.label} onclick={onclose}>
      Close <span aria-hidden="true">↑</span>
    </button>
  {/if}
</div>

<style>
  .expanded {
    padding: 1rem var(--gutter);
  }
  button {
    display: block;
    margin-left: auto;
    min-height: 2.75rem;
    font-weight: 800;
    color: var(--green);
  }
  button:hover {
    text-decoration: underline;
  }
  p {
    color: var(--secondary);
  }
  dl {
    margin-block: 0.85rem;
    padding-block: 0.85rem;
    border-block: 1px solid var(--rule);
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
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
