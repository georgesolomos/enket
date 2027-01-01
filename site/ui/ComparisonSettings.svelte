<script lang="ts">
  import type { Query } from '../../src/national/request.ts'
  import type { UsageRegion } from '../../src/national/usage.ts'
  import type { Snippet } from 'svelte'
  import { defaultPayment, defaults, type Payment, type Preferences } from './preferences.ts'
  import {
    usageChanged,
    defaultUsage,
    defaultTariff,
    type HouseholdTariff,
    type Usage,
    type SolarProfile,
  } from './usage.ts'
  import { defaultSystem, type Limit, type SystemSettings as System } from './system.ts'
  import HouseholdSettings from './HouseholdSettings.svelte'
  import SystemSettings from './SystemSettings.svelte'
  import BatteryPreferences from './BatteryPreferences.svelte'

  const id = $props.id()
  let {
    active = $bindable(null),
    home,
    reference,
    solar,
    battery,
    usableKWh,
    usageRegion,
    example = defaultUsage,
    usage = $bindable(example),
    system = $bindable(defaultSystem),
    payment = $bindable(defaultPayment),
    offerOptions,
    includeOffers = $bindable({ seniors: false, ev: false }),
    preferences = $bindable(defaults),
    separate = false,
    circuit = $bindable(defaultTariff.circuit),
    discounts,
    hint,
  }: {
    active?: Panel | null
    home: Snippet<[string]>
    reference: Snippet
    solar?: SolarProfile | undefined
    battery: boolean
    usableKWh: number
    usageRegion?: UsageRegion | undefined
    example?: Usage
    usage?: Usage
    system?: System
    payment?: Payment
    offerOptions?: Query['includeOffers'] | undefined
    includeOffers?: Query['includeOffers']
    preferences?: Preferences
    separate?: boolean
    circuit?: HouseholdTariff['circuit']
    discounts: boolean
    hint: string
  } = $props()
  const labels = {
    household: 'Household settings',
    system: 'System settings',
  }
  type Panel = keyof typeof labels | 'battery'
  const panels = ['household', 'system'] as const
  let invalid = $state<Partial<Record<Limit, boolean>>>({})
  let changed = $derived({
    household:
      includeOffers.ev ||
      includeOffers.seniors ||
      circuit !== defaultTariff.circuit ||
      (discounts && (!payment.directDebit || !payment.payOnTime)) ||
      usageChanged(usage, example, !!solar),
    system:
      (battery && system.minimumPercent !== defaultSystem.minimumPercent) ||
      (!!(solar || battery) && system.inverterKW !== undefined) ||
      system.importLimitKW !== undefined ||
      (!!solar && system.exportLimitKW !== undefined),
  })
  function toggle(panel: Panel) {
    active = active === panel ? null : panel
  }
</script>

<div class="line">
  <div>{@render home(id + 'household')}</div>
  <div class="settings" role="group" aria-label="Comparison settings">
    {#each panels as panel (panel)}
      <button
        type="button"
        aria-expanded={active === panel}
        aria-controls={id + panel}
        onclick={() => toggle(panel)}
      >
        {#if panel === 'household'}<svg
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
          </svg>{:else}<svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linejoin="round"
            stroke-linecap="round"
          >
            <path d="M3 10 12 3l9 7v11H3Z" /><path d="m13 9-4 5h5l-3 4" />
          </svg>{/if}
        <span>
          {labels[panel]}
          {#if panel === 'system' && Object.values(invalid).some(Boolean)}<small class="error">
              Check limits
            </small>
          {:else if changed[panel] && active !== panel}<small>Edited</small>{/if}
        </span>
      </button>
    {/each}
    {@render reference()}
  </div>
</div>
<HouseholdSettings
  panelId={id + 'household'}
  open={active === 'household'}
  {example}
  {usageRegion}
  {solar}
  bind:value={usage}
  {discounts}
  bind:payment
  {offerOptions}
  bind:includeOffers
  {separate}
  bind:circuit
/>
<SystemSettings
  panelId={id + 'system'}
  open={active === 'system'}
  solar={!!solar}
  {battery}
  {usableKWh}
  bind:value={system}
  bind:invalid
/>
<BatteryPreferences
  bind:open={() => active === 'battery', (open) => (active = open ? 'battery' : null)}
  solar={!!solar}
  {battery}
  {hint}
  bind:value={preferences}
/>

<style>
  .line,
  .settings,
  button {
    display: flex;
    align-items: center;
  }
  .line {
    justify-content: space-between;
    gap: 0.6rem 1rem;
    margin-bottom: 0.75rem;
    flex-wrap: wrap;
  }
  .settings {
    gap: 0.55rem;
    flex-wrap: wrap;
  }
  button {
    min-height: 2.8rem;
    gap: 0.45rem;
    font-weight: 800;
    font-size: 0.9rem;
    color: var(--green);
    border: 1px solid var(--rule);
    background: var(--surface);
    padding: 0.3rem 0.8rem;
    border-radius: 0.6rem;
    line-height: 1.2;
    justify-content: center;
  }
  button::after {
    content: '';
    flex: none;
    width: 0.42rem;
    height: 0.42rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
    margin: -0.2rem 0.15rem 0 0;
  }
  button[aria-expanded='true'],
  button:hover {
    border-color: var(--green);
    background: var(--tint);
  }
  button[aria-expanded='true']::after {
    transform: rotate(225deg);
    margin-top: 0.18rem;
  }
  small {
    display: block;
    font-size: 0.75rem;
  }
  .error {
    color: var(--error);
  }
  @container (max-width:43rem) {
    .line {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      margin-bottom: 0.375rem;
      gap: 0.25rem;
    }
    .settings {
      display: grid;
      grid-template-columns: 1.13fr 0.92fr 1.15fr;
      gap: 0.3rem;
      align-items: stretch;
    }
    svg {
      display: none;
    }
    button {
      font-size: 0.8125rem;
      min-height: 2.75rem;
      padding: 0.28rem 0.33rem;
      gap: 0.15rem;
      justify-content: space-evenly;
    }
  }
  @container (max-width:22rem) {
    button {
      font-size: 0.75rem;
      padding-inline: 0.1rem;
    }
  }
  @container (max-width:35rem) {
    .line {
      row-gap: 0;
    }
  }
  @container (max-width:17rem) {
    .settings {
      grid-template-columns: 1fr;
    }
  }
</style>
