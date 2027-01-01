<script lang="ts">
  import type { Query } from '../../src/national/request.ts'
  import DailyEnergy from './DailyEnergy.svelte'
  import { solarRange, type UsageRegion } from '../../src/national/usage.ts'
  import ControlledLoad from './ControlledLoad.svelte'
  import {
    usageChanged,
    defaultUsage,
    defaultTariff,
    type HouseholdTariff,
    type SolarProfile,
    type Usage,
  } from './usage.ts'
  import { defaultPayment, type Payment } from './preferences.ts'

  let {
    payment = $bindable(defaultPayment),
    offerOptions,
    includeOffers = $bindable({ seniors: false, ev: false }),
    discounts = false,
    usageRegion,
    example = defaultUsage,
    value = $bindable(example),
    solar,
    separate = false,
    circuit = $bindable(defaultTariff.circuit),
    panelId,
    open = $bindable(false),
  }: {
    discounts?: boolean
    payment?: Payment
    offerOptions?: Query['includeOffers'] | undefined
    includeOffers?: Query['includeOffers']
    usageRegion?: UsageRegion | undefined
    example?: Usage
    value?: Usage
    solar?: SolarProfile | undefined
    separate?: boolean
    circuit?: HouseholdTariff['circuit']
    panelId?: string
    open?: boolean
  } = $props()
  const id = $props.id()
  let summer = $derived(solar && solarRange(solar.monthly, solar.solarKW, false))
  let winter = $derived(solar && solarRange(solar.monthly, solar.solarKW, true))
  let paymentChanged = $derived(discounts && (!payment.payOnTime || !payment.directDebit))
  function changePayment(choice: Partial<Payment>) {
    payment = { ...payment, ...choice }
  }
  let changed = $derived(usageChanged(value, example, !!solar))
</script>

<div class="usage" hidden={!!panelId && !open}>
  <div class="header">
    {#if !panelId}<button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onclick={() => (open = !open)}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3 20h18M5 16v-5m7 5V4m7 12V8" />
        </svg>
        Household settings
      </button>{/if}
    {#if !open}
      <div class="totals">
        <span>Summer <b>{value.summerDailyKWh} kWh/day</b></span>
        <span>Winter <b>{value.winterDailyKWh} kWh/day</b></span>
        {#if discounts}
          {#if !payment.payOnTime}<span>No payment discount</span>
          {:else}<span>{payment.directDebit ? 'On time + direct debit' : 'On time only'}</span>{/if}
        {/if}
      </div>
    {:else}
      <span class="hint">
        Use daily averages from your energy app or keep {usageRegion
          ? 'the ' + usageRegion + ' estimates'
          : 'the example values'}.
      </span>
    {/if}
    {#if open}
      <button class="reset" type="button" onclick={() => (value = example)}> Reset usage </button>
    {:else if changed || paymentChanged || includeOffers.ev || includeOffers.seniors || circuit !== defaultTariff.circuit}
      <span class="badge">Edited</span>
    {/if}
  </div>
  <div id={panelId ?? id} hidden={!open}>
    <div class="panel">
      <div class={['fields', { panels: !!solar }]}>
        <div class="group">
          <h3>Household consumption</h3>
          <DailyEnergy
            season="Summer"
            kind="consumption"
            amount={value.summerDailyKWh}
            maximum={100}
            onchange={(summerDailyKWh) => (value = { ...value, summerDailyKWh })}
          />
          <DailyEnergy
            season="Winter"
            kind="consumption"
            amount={value.winterDailyKWh}
            maximum={100}
            onchange={(winterDailyKWh) => (value = { ...value, winterDailyKWh })}
          />
          <p>
            Use total home consumption, including electricity supplied by solar or a battery. Grid
            purchases alone can be lower.
          </p>
        </div>
        {#if solar}
          <div class="group">
            <h3>Solar generation <span>{solar.solarKW} kW system</span></h3>
            {#if summer && winter}
              <DailyEnergy
                season="Summer"
                kind="solar"
                amount={value.summerSolarKWh ?? summer.start}
                maximum={summer.max}
                onchange={(n) =>
                  (value = { ...value, summerSolarKWh: n === summer?.start ? undefined : n })}
              />
              <DailyEnergy
                season="Winter"
                kind="solar"
                amount={value.winterSolarKWh ?? winter.start}
                maximum={winter.max}
                onchange={(n) =>
                  (value = { ...value, winterSolarKWh: n === winter?.start ? undefined : n })}
              />
              <p>
                Use all the electricity your panels generate, including what you use at home. Enket
                applies inverter limits separately.
              </p>
            {:else}
              <p>No solar estimate is available for this location.</p>
            {/if}
          </div>
        {/if}
      </div>
      <div class="tariff-options"><ControlledLoad {separate} bind:circuit /></div>
      {#if offerOptions?.seniors || offerOptions?.ev}
        <fieldset aria-describedby={id + '-offers'}>
          <legend>Include restricted offers</legend>
          {#if offerOptions.seniors}
            <label>
              <input type="checkbox" bind:checked={includeOffers.seniors} />I hold a current Seniors
              Card for my state
            </label>
          {/if}
          {#if offerOptions.ev}
            <label>
              <input type="checkbox" bind:checked={includeOffers.ev} />I own an electric vehicle and
              charge it at home
            </label>
          {/if}
          <p id={id + '-offers'}>
            Check the exact card, vehicle, and plan terms with the retailer. These choices only
            change the comparison.
          </p>
        </fieldset>
      {/if}
      {#if discounts}
        <fieldset aria-describedby={id + '-discounts'}>
          <legend>Payment discounts</legend>
          <label>
            <input
              type="checkbox"
              bind:checked={() => payment.payOnTime, (payOnTime) => changePayment({ payOnTime })}
            />Pay on time
          </label>
          <label>
            <input
              type="checkbox"
              bind:checked={
                () => payment.directDebit, (directDebit) => changePayment({ directDebit })
              }
            />Use direct debit
          </label>
          <p id={id + '-discounts'}>
            Estimates only. These choices don’t authorise payments or confirm eligibility.
          </p>
          {#if !payment.payOnTime && payment.directDebit}
            <p class="condition" role="status">
              Direct debit also requires on-time payment for these discounts.
            </p>
          {/if}
        </fieldset>
      {/if}
    </div>
  </div>
</div>

<style>
  .tariff-options {
    container-type: inline-size;
    border-top: 1px solid var(--rule);
    margin-top: 0.65rem;
    padding-top: 0.75rem;
  }
  @container (22rem <= width <= 42rem) {
    .header .totals {
      order: 0;
      flex-basis: auto;
      gap: 0.45rem;
      font-size: 0.77rem;
      margin-bottom: 0;
    }
  }
  .usage {
    container-type: inline-size;
    font-size: 0.9rem;
    margin-bottom: 0.65rem;
  }
  .header,
  button,
  .totals {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
  }
  .header {
    gap: 0 1.25rem;
  }
  button {
    gap: 0.45rem;
    font-weight: 800;
    min-height: 2.75rem;
    color: var(--green);
    text-align: left;
    border-radius: 0.25rem;
  }
  button:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  button[aria-expanded]::after {
    content: '';
    flex: none;
    width: 0.4rem;
    height: 0.4rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
    margin: -0.2rem 0.25rem 0 0.15rem;
  }
  button[aria-expanded='true']::after {
    transform: rotate(225deg);
    margin-top: 0.25rem;
  }
  .totals {
    color: var(--secondary);
    gap: 0.2rem 1rem;
    font-size: 0.875rem;
  }
  b {
    color: var(--ink);
    margin-left: 0.15rem;
    font-weight: 800;
  }
  .reset {
    margin-left: auto;
    font-size: 0.85rem;
  }
  .badge {
    font-size: 0.8rem;
    font-weight: 800;
    border-radius: 1rem;
    padding: 0.1rem 0.5rem;
    background: var(--tint);
  }
  .panel {
    border: 1px solid var(--rule);
    background: var(--surface);
    border-radius: var(--radius);
    padding: 1rem 1.25rem 0.8rem;
  }
  .hint {
    color: var(--secondary);
    font-size: 0.875rem;
  }
  .fields:not(.panels) {
    max-width: 38rem;
  }
  .panels {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .group {
    min-width: 0;
  }
  .group:not(:last-child) {
    padding-right: 1.25rem;
  }
  .group + .group {
    padding-left: 1.25rem;
    border-left: 1px solid var(--rule);
  }
  h3 {
    font-size: 1rem;
    font-weight: 850;
    color: var(--green);
    margin-bottom: 0.65rem;
  }
  h3 span {
    font-size: 0.8125rem;
    font-weight: 600;
    display: inline-block;
    color: var(--secondary);
    margin-left: 0.25rem;
  }
  p {
    color: var(--secondary);
    font-size: 0.825rem;
  }
  fieldset {
    border: 0;
    border-top: 1px solid var(--rule);
    margin-top: 0.65rem;
    padding: 0.35rem 0 0;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 1.25rem;
    min-width: 0;
  }
  legend {
    float: left;
    font-size: 1rem;
    font-weight: 850;
    color: var(--green);
    padding: 0;
  }
  fieldset label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
  }
  input[type='checkbox'] {
    width: 1.15rem;
    height: 1.15rem;
    flex: none;
    accent-color: var(--green);
    margin: 0;
    cursor: pointer;
  }
  .condition {
    font-weight: 800;
  }
  @container (max-width:42rem) {
    legend {
      width: 100%;
      padding-top: 0.4rem;
    }
    fieldset {
      column-gap: 0.85rem;
    }
  }
  @container (max-width:42rem) {
    .header {
      gap: 0 0.6rem;
    }
    .totals {
      order: 2;
      flex-basis: 100%;
      font-size: 0.8125rem;
      gap: 0.2rem 0.8rem;
      margin-bottom: 0.55rem;
    }
    .fields {
      display: block;
    }
    .panel {
      padding: 0.8rem 0.9rem;
    }
    .group:not(:last-child) {
      padding-right: 0;
    }
    .group + .group {
      display: block;
      border: 0;
      border-top: 1px solid var(--rule);
      padding: 0.55rem 0 0;
    }
    h3 {
      margin-bottom: 0.4rem;
    }
  }
</style>
