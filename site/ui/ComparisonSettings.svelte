<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Query } from '../../src/national/request.ts'
  import { defaultPayment, defaults, type Payment, type Preferences } from './preferences.ts'
  import { defaultUsage, type Usage, type SolarProfile } from './usage.ts'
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
    example = defaultUsage,
    usage = $bindable(example),
    system = $bindable(defaultSystem),
    payment = $bindable(defaultPayment),
    preferences = $bindable(defaults),
    rates = $bindable('any'),
    circuit = $bindable('unsure'),
    discounts,
    hint,
    important,
  }: {
    active?: Panel | null
    home: Snippet
    reference: Snippet
    solar?: SolarProfile | undefined
    battery: boolean
    usableKWh: number
    example?: Usage
    usage?: Usage
    system?: System
    payment?: Payment
    preferences?: Preferences
    rates?: Query['usage']
    circuit?: Query['circuit']
    discounts: boolean
    hint: string
    important: boolean
  } = $props()
  const labels = {
    household: 'Household settings',
    system: 'System settings',
    battery: 'Battery preferences',
  }
  type Panel = keyof typeof labels
  const panels = $derived<Panel[]>(
    battery ? ['household', 'system', 'battery'] : ['household', 'system'],
  )
  let invalid = $state<Partial<Record<Limit, boolean>>>({})
  let changed = $derived({
    household:
      rates !== 'any' ||
      circuit !== 'unsure' ||
      (discounts && (!payment.directDebit || !payment.payOnTime)) ||
      (Object.keys(example) as (keyof Usage)[]).some(
        (key) => (solar || !key.endsWith('SolarPercent')) && usage[key] !== example[key],
      ),
    system:
      (battery && system.minimumPercent !== defaultSystem.minimumPercent) ||
      (!!(solar || battery) && system.inverterKW !== undefined) ||
      system.importLimitKW !== undefined ||
      (!!solar && system.exportLimitKW !== undefined),
    battery: preferences.routine === 'custom',
  })
  function toggle(panel: Panel) {
    active = active === panel ? null : panel
  }
</script>

<div class="line">
  <div>{@render home()}</div>
  <div class={['settings', { pair: !battery }]} role="group" aria-label="Comparison settings">
    {#each panels as panel}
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
          </svg>{:else if panel === 'system'}<svg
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
          </svg>{:else}<svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="M3 7h3m5 0h10M3 17h10m5 0h5" /><circle cx="8.5" cy="7" r="2.5" /><circle
              cx="15.5"
              cy="17"
              r="2.5"
            />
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
  </div>
</div>
<HouseholdSettings
  panelId={id + 'household'}
  open={active === 'household'}
  {example}
  {solar}
  bind:value={usage}
  {discounts}
  bind:payment
  bind:rates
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
  panelId={id + 'battery'}
  bind:open={() => active === 'battery', (open) => (active = open ? 'battery' : null)}
  solar={!!solar}
  {battery}
  {hint}
  {important}
  bind:value={preferences}
  {reference}
/>
{#if !battery}{@render reference()}{/if}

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
    .settings.pair {
      grid-template-columns: 1fr 1fr;
    }
    .line {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      margin-bottom: 0.55rem;
      gap: 0.45rem;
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
      min-height: 2.875rem;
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
  @container (max-width:19rem) {
    .settings,
    .settings.pair {
      grid-template-columns: 1fr;
    }
  }
</style>
