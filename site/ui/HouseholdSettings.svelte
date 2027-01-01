<script lang="ts">
  import type { UsageRegion } from '../../src/national/usage.ts'
  import ControlledLoad from './ControlledLoad.svelte'
  import {
    dailySolar,
    dailyUse,
    defaultUsage,
    defaultTariff,
    type HouseholdTariff,
    type SolarProfile,
    type Usage,
  } from './usage.ts'
  import { defaultPayment, type Payment } from './preferences.ts'

  let {
    payment = $bindable(defaultPayment),
    discounts = false,
    usageRegion,
    example = defaultUsage,
    value = $bindable(example),
    solar,
    circuit = $bindable(defaultTariff.circuit),
    panelId,
    open = $bindable(false),
  }: {
    discounts?: boolean
    payment?: Payment
    usageRegion?: UsageRegion | undefined
    example?: Usage
    value?: Usage
    solar?: SolarProfile | undefined
    circuit?: HouseholdTariff['circuit']
    panelId?: string
    open?: boolean
  } = $props()
  const id = $props.id()
  let totals = $derived(dailyUse(value, usageRegion))
  let generation = $derived(solar && dailySolar(solar, value))
  let paymentChanged = $derived(discounts && (!payment.payOnTime || !payment.directDebit))
  function changePayment(choice: Partial<Payment>) {
    payment = { ...payment, ...choice }
  }
  let changed = $derived(
    (Object.keys(example) as (keyof Usage)[]).some((key) => value[key] !== example[key]),
  )
</script>

{#snippet slider(key: keyof Usage, label: string, period: string, production?: number)}
  <div class="measure">
    <label for={id + key}>
      {label}{#if key.endsWith('MiddayKWh')}<span class="visually-hidden">
          midday use, 11 am to 3 pm
        </span>{/if}
      <span aria-hidden={production !== undefined}>{period}</span>
    </label>
    <strong>{value[key]}{production === undefined ? ' kWh' : '%'}</strong>
    <input
      type="range"
      id={id + key}
      min="0"
      max={production === undefined ? 32 : 150}
      step={production === undefined ? 0.2 : 5}
      aria-valuetext={production === undefined
        ? value[key] + ' kWh'
        : value[key] + '%, about ' + production + ' kWh per day'}
      value={value[key]}
      oninput={(event) => (value = { ...value, [key]: event.currentTarget.valueAsNumber })}
    />
  </div>
{/snippet}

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
    <div class="totals" aria-live="polite" aria-atomic="true">
      <span>Summer <b>{totals.summer} kWh/day</b></span>
      <span>Winter <b>{totals.winter} kWh/day</b></span>
      {#if discounts && !open}
        {#if !payment.payOnTime}<span>No payment discount</span>
        {:else}<span>{payment.directDebit ? 'On time + direct debit' : 'On time only'}</span>{/if}
      {/if}
    </div>
    {#if open}
      <button class="reset" type="button" onclick={() => (value = example)}> Reset usage </button>
    {:else if changed || paymentChanged || circuit !== defaultTariff.circuit}
      <span class="badge">Edited</span>
    {/if}
  </div>
  <div id={panelId ?? id} hidden={!open}>
    <div class="panel">
      <div class={['fields', { panels: !!solar }]}>
        <div class="group">
          <h3>Midday use <span>11 am–3 pm</span></h3>
          {@render slider('summerMiddayKWh', 'Summer', 'Oct–Mar')}
          {@render slider('winterMiddayKWh', 'Winter', 'Apr–Sep')}
        </div>
        <div class="group">
          <h3>Evening & overnight <span>All year</span></h3>
          {@render slider('eveningKWh', 'Evening', '4–8 pm')}
          {@render slider('overnightKWh', 'Overnight', 'Midnight–4 am')}
        </div>
        {#if solar}
          <div class="group">
            <h3>Solar generation <span>{solar.solarKW} kW system</span></h3>
            {#if generation}
              {@render slider(
                'summerSolarPercent',
                'Summer solar',
                generation.summer + ' kWh/day',
                generation.summer,
              )}
              {@render slider(
                'winterSolarPercent',
                'Winter solar',
                generation.winter + ' kWh/day',
                generation.winter,
              )}
            {:else}
              <p>No solar estimate is available for this location.</p>
            {/if}
          </div>
        {/if}
      </div>
      <p class="basis">
        {#if usageRegion}
          Daily use includes all 24 hours, using seasonal estimates for {usageRegion}. The sliders
          adjust average use in the hours shown. Other hours keep the regional estimates.
        {:else}
          Daily use counts the three periods shown.
        {/if}
        Totals are before solar and battery use.
        {#if generation}Solar shows estimated generation before inverter limits.{/if}
      </p>
      <div class="tariff-options"><ControlledLoad bind:circuit /></div>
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
  .totals,
  .measure {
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
  .fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .panels {
    grid-template-columns: repeat(3, minmax(0, 1fr));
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
  h3 span,
  label span:not(.visually-hidden) {
    color: var(--secondary);
    font-size: 0.8125rem;
    font-weight: 600;
    display: inline-block;
    margin-left: 0.2rem;
  }
  label {
    font-weight: 700;
  }
  .measure {
    justify-content: space-between;
    gap: 0 0.4rem;
  }
  .measure + .measure {
    margin-top: 0.25rem;
  }
  strong {
    font-size: 1rem;
    color: var(--green);
    font-weight: 850;
  }
  .measure input {
    display: block;
    flex: 0 0 100%;
    accent-color: var(--green);
    margin: 0;
    width: 100%;
    min-width: 0;
    height: 2.75rem;
    cursor: pointer;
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
  .basis {
    border-top: 1px solid var(--rule);
    padding-top: 0.6rem;
    margin-top: 0.2rem;
  }
  @container (max-width: 63rem) {
    .panels {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .panels .group:nth-child(2) {
      padding-right: 0;
    }
    .panels .group:nth-child(3) {
      grid-column: 1/-1;
      padding: 0.75rem 0 0;
      border-left: 0;
      border-top: 1px solid var(--rule);
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0 2.5rem;
    }
    .panels .group:nth-child(3) h3 {
      grid-column: 1/-1;
    }
    .panels .group:nth-child(3) .measure {
      margin-top: 0;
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
    .group + .group,
    .panels .group:nth-child(3) {
      display: block;
      border: 0;
      border-top: 1px solid var(--rule);
      padding: 0.55rem 0 0;
    }
    h3 {
      margin-bottom: 0.4rem;
    }
    .measure + .measure {
      margin: 0;
    }
  }
</style>
