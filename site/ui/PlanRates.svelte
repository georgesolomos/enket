<script lang="ts">
  import type { Row } from '../model.ts'
  import { amount } from '../format.ts'
  import { supplyLabel } from './lookup.ts'
  import { priceTracks } from './clock.ts'
  import { cents, describePrice, priceStyle, type PriceBand } from './prices.ts'
  import type { DetailHome } from './details.ts'
  let { row, bands, home }: { row: Row; bands: PriceBand[]; home: DetailHome } = $props()
  let facts = $derived(row.facts)
  let example = $derived(
    row.timeline.find((t) => t.period === 'winter')?.date ?? row.timeline[0]?.date,
  )
  let varies = $derived(
    facts.kind === 'recurring' &&
      facts.schedule &&
      (facts.schedule.clock !== 'LOCAL' ||
        [facts.schedule.buy, facts.schedule.sell, facts.schedule.stored].some((track) =>
          track?.periods.some((p) => p.days !== 'daily' || p.season),
        )),
  )
  let tracks = $derived(priceTracks(bands))
  let buy = $derived(tracks.find((t) => t.label === 'Buy'))
  let sell = $derived(tracks.find((t) => t.label === 'Sell'))
  let stored = $derived(bands.filter((b) => b.stored))
</script>

{#snippet rate(band: PriceBand)}
  <li>
    <span class={['swatch', priceStyle(band)]} aria-hidden="true"></span>{describePrice(band)}
  </li>
{/snippet}

<div class="rates">
  <h4>Hours and rates <span>Local time</span></h4>
  {#if example && varies}
    <p>Example hours for {example}. Check other days before setting a timer.</p>
  {/if}
  {#if facts.kind === 'recurring'}
    {#if facts.automatic?.changes}
      {#each facts.automatic.changes as change (change.from)}
        <p>
          Supply {change.from} to {change.through} (month–day) · {amount(change.price)}/day before
          GST
        </p>
      {/each}
    {:else}
      <p>Supply <strong>{supplyLabel(facts)}</strong></p>
    {/if}
    {#if row.summer?.circuit}
      <p>
        Dedicated use · {cents(row.summer.circuit.unitPrice)}/kWh plus {amount(
          row.summer.circuit.supplyAUD,
        )}/day before GST
      </p>
    {/if}
    {#if facts.automatic?.peak}
      {let peak = $derived(facts.automatic.peak)}
      <p>
        Monthly peak · {amount(peak.price)}/kW per day before GST, {peak.from}–{peak.until}
        {facts.clock === 'AEST' ? 'AEST' : 'local time'}. Half-hour peaks can be higher than this
        hourly example.
      </p>
    {/if}
    {#if facts.schedule?.rebate}
      <p>
        General usage rebate · {cents(facts.schedule.rebate.price)}/kWh including GST from {facts
          .schedule.rebate.from} to {facts.schedule.rebate.until}
        {facts.clock === 'AEST' ? 'AEST' : 'local time'}.
      </p>
    {/if}
    {#if facts.automatic?.guaranteed}
      {let discount = $derived(facts.automatic.guaranteed)}
      <p>
        Guaranteed discount · {discount.bill || discount.usage || discount.supply}% off {discount.bill
          ? 'usage and supply'
          : discount.usage
            ? 'usage'
            : 'supply'}
      </p>
    {/if}
    {#if facts.automatic?.membership}<p>
        Membership · {amount(facts.automatic.membership)}/year including GST
      </p>{/if}
    {#if facts.automatic?.greenDaily}
      <p>GreenPower · {cents(facts.automatic.greenDaily)}/day including GST</p>
    {/if}
    {#if facts.automatic?.metering}<p>
        Meter · {amount(facts.automatic.metering)}/day before GST
      </p>{/if}
  {/if}
  {#if buy}
    <h5>
      {facts.kind === 'recurring' && facts.purchaseGST === 'add-10-percent'
        ? 'Buy · before GST'
        : 'Buy'}
    </h5>
    <ul>
      {#each buy.periods as band, i (i)}{@render rate(band)}{/each}
    </ul>
    {#if home.battery && buy.periods.some((b) => b.tier?.shared && b.tier.firstKWh !== null)}
      <p>The allowance covers your home first, then battery charging.</p>
    {/if}
    {#if buy.gaps.length}<p>No rate shown for {buy.gaps.join(', ')}.</p>{/if}
  {:else}
    <p>Purchase rates unavailable.</p>
  {/if}
  {#if facts.kind === 'recurring' && home.solar}
    <h5>Sell</h5>
    {#if facts.automatic?.averageMonths}
      <p>
        The daily allowance is averaged over each calendar {facts.automatic.averageMonths === 1
          ? 'month'
          : 'quarter'}. Your bill dates can change the credit.
      </p>
    {/if}
    {#if facts.schedule && !facts.schedule.sell.periods.length}
      <p>
        Direct solar · {facts.schedule.sell.default === null
          ? 'Credit unknown'
          : cents(facts.schedule.sell.default) + '/kWh all day'}
      </p>
    {:else if facts.schedule && sell}
      <p>Direct solar</p>
      <ul>
        {#each sell.periods.filter((b) => !b.stored) as band, i (i)}{@render rate(band)}{/each}
      </ul>
    {:else}
      <p>
        Direct solar · {facts.directAUDPerKWh === null
          ? 'Credit unknown'
          : cents(facts.directAUDPerKWh) + '/kWh'}{#if facts.directAUDPerKWh !== null}
          {facts.directAllDay ? ' all day' : ' from 08:00 to 16:00'}{/if}
      </p>
      {#if home.battery && facts.sale}
        <p>
          Stored solar · {facts.sale.from}–{facts.sale.until} · {cents(facts.sale.first)}/kWh for
          the first {facts.sale.firstKWh} kWh daily, then {cents(facts.sale.tail)}/kWh.
        </p>
      {/if}
    {/if}
    {#if facts.schedule && sell?.batteryHours}
      <p>
        {sell.batteryHours} · Same rate for eligible battery exports.
        {#if facts.schedule.sharedExportTier}
          {#if facts.automatic?.averageMonths}
            Direct solar and battery exports share the allowance over the billing period.
          {:else}
            Direct solar and battery exports share the daily limit.
          {/if}
        {/if}
      </p>
    {:else if facts.schedule && stored.length}
      <p>Stored solar only</p>
      <ul>
        {#each stored as band, i (i)}{@render rate(band)}{/each}
      </ul>
    {:else if home.battery && facts.schedule?.stored?.periods.length}
      <p>Stored solar rates vary. Check other dates.</p>
    {/if}
    {#if typeof facts.creditDates === 'object' && facts.creditDates}
      <p>Credit dates · {facts.creditDates.from} to {facts.creditDates.through}</p>
    {/if}
  {/if}
  {#if facts.kind === 'recurring' && facts.payment && (facts.payment.onTime || facts.payment.debit)}
    {let payment = $derived(facts.payment)}
    <h5>Payment discount</h5>
    <p>
      {#if payment.onTime && payment.debit}
        {payment.onTime}% off purchases and supply for paying on time, plus {payment.debit}% with
        direct debit when paid on time.
      {:else if payment.onTime}
        {payment.onTime}% off purchases and supply for paying on time.
      {:else}
        {payment.debit}% off purchases and supply with direct debit when paid on time.
      {/if}
    </p>
  {/if}
  {#if facts.kind === 'recurring' && facts.reward}
    <h5>Evening reward</h5>
    <p>
      {amount(facts.reward.noEveningImportsAUD)} per day without evening purchases. The estimate assumes
      you earn it on {home.rewardPercent[facts.key] ?? facts.reward.examplePercent}% of qualifying
      days.
    </p>
  {/if}
</div>

<style>
  h4,
  h5,
  p,
  ul {
    margin: 0;
  }
  h4 {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 0.65rem;
    font-size: 1rem;
    font-weight: 850;
  }
  h4 span {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--secondary);
  }
  h5 {
    font-size: 0.875rem;
    color: var(--green);
    margin-top: 0.7rem;
    font-weight: 800;
  }
  p {
    margin-top: 0.2rem;
  }
  ul {
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: baseline;
    gap: 0.45rem;
    margin-top: 0.15rem;
  }
  .swatch {
    width: 0.75rem;
    height: 0.75rem;
    flex: none;
    border-radius: 0.2rem;
    border: 1px solid color-mix(in srgb, var(--ink) 12%, transparent);
  }
  .swatch.missing {
    border: 1px dashed var(--check);
  }
  ul + p,
  p + p {
    font-size: 0.8125rem;
    color: var(--secondary);
  }
</style>
