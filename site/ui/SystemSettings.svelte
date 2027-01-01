<script lang="ts">
  import { energy } from '../format.ts'
  import { exampleSizes } from '../model.ts'
  import { defaultSystem, minimumCharge, type Limit, type SystemSettings } from './system.ts'

  let {
    solar,
    battery,
    usableKWh = exampleSizes.battery,
    invalid = $bindable({}),
    panelId,
    open = $bindable(false),
    value = $bindable(defaultSystem),
  }: {
    solar: boolean
    battery: boolean
    usableKWh?: number
    invalid?: Partial<Record<Limit, boolean>>
    panelId?: string
    open?: boolean
    value?: SystemSettings
  } = $props()

  const id = $props.id()
  const fields = {
    inverterKW: 'Inverter',
    importLimitKW: 'Grid import',
    exportLimitKW: 'Grid export',
  }
  let percent = $derived(value.minimumPercent)
  let reserve = $derived(minimumCharge(usableKWh, percent))
  let reserveLabel = $derived(energy(reserve))
  let limits = $derived.by(() => {
    const keys: Limit[] = []
    if (battery || solar) keys.push('inverterKW')
    keys.push('importLimitKW')
    if (solar) keys.push('exportLimitKW')
    return keys
  })

  let resetCount = $state(0)
  // Removing equipment also removes its unfinished input. The last valid
  // limit stays in the settings and can be restored with the equipment.
  function clearErrorOnRemoval(key: Limit) {
    return () => () => {
      delete invalid[key]
    }
  }
  function reset() {
    value = defaultSystem
    invalid = {}
    // Clear unfinished number inputs even when the applied value was already blank.
    resetCount++
  }
  function change(key: Limit, input: HTMLInputElement) {
    // Browsers tolerate tiny step mismatches that the worker rejects.
    const kw = input.valueAsNumber
    invalid[key] =
      !input.validity.valid || (input.value !== '' && Math.round(kw * 100) / 100 !== kw)
    if (invalid[key]) return
    value = { ...value, [key]: input.value === '' ? undefined : kw }
  }
  function applied(key: Limit) {
    if (key === 'importLimitKW' && value[key] === undefined) return 'no import limit'
    return (value[key] ?? 10) + ' kW'
  }
  function hint(key: Limit) {
    if (key === 'importLimitKW') {
      if (value[key] === 0) return 'No grid imports'
      return battery ? 'Whole home, including charging' : 'Whole home'
    }
    if (key === 'exportLimitKW')
      return value[key] === 0 ? 'No grid exports' : 'Power sent to the grid'
    if (value[key] === 0) return 'Inverter off'
    if (solar && battery) return 'Shared by solar and battery'
    return solar ? 'Solar output' : 'Charging and discharging'
  }
</script>

<div class="system" hidden={!!panelId && !open}>
  <div class="header">
    {#if !panelId}<button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onclick={() => (open = !open)}
      >
        <svg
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
        </svg>
        System settings
      </button>{:else if open}<strong>System settings</strong>{/if}
    {#if open}
      <button class="reset" type="button" onclick={reset}>Reset settings</button>
    {:else}
      <div class="summary">
        {#if battery}<span><b>{percent}%</b> minimum ({reserveLabel})</span>{/if}
        {#each limits as key}
          {#if invalid[key]}<span class="entry-error">Check {fields[key].toLowerCase()}</span>
          {:else if value[key] !== undefined}<span>{fields[key]} <b>{value[key]} kW</b></span>{/if}
        {/each}
      </div>
    {/if}
  </div>
  <div id={panelId ?? id} hidden={!open}>
    <div class={['panel', { battery }]}>
      {#if battery}
        <div class="minimum">
          <label for={id + 'min'}>Minimum battery charge</label>
          <div class="readout">
            <strong>{percent}%</strong> <span>{reserveLabel} of {usableKWh} kWh</span>
          </div>
          <input
            type="range"
            id={id + 'min'}
            min="0"
            max="100"
            step="1"
            value={percent}
            aria-valuetext={percent + '%, ' + reserveLabel + ' of ' + usableKWh + ' kWh'}
            aria-describedby={id + 'floor'}
            oninput={(event) =>
              (value = { ...value, minimumPercent: event.currentTarget.valueAsNumber })}
          />
          <p id={id + 'floor'}>
            {#if percent === 0}The whole battery is available.
            {:else if reserve === usableKWh}All charge is protected. The battery stays idle.
            {:else}We keep this charge untouched, even overnight.{/if}
          </p>
        </div>
      {/if}
      <div class="power">
        <h3>Power limits</h3>
        <div class={['limits', { multiple: limits.length > 1 }]}>
          {#key resetCount}
            {#each limits as key (key)}
              <div class="field">
                <div>
                  <label for={id + key}>
                    {fields[key]}<span class="visually-hidden"> in kW</span>
                  </label>
                  <small id={id + key + 'hint'}>{hint(key)}</small>
                </div>
                <div class="quantity">
                  <input
                    {@attach clearErrorOnRemoval(key)}
                    id={id + key}
                    type="number"
                    class="entry-input"
                    min="0"
                    max="100"
                    step="0.01"
                    inputmode="decimal"
                    autocomplete="off"
                    value={value[key]}
                    placeholder={key === 'importLimitKW' ? 'If known' : '10'}
                    aria-invalid={!!invalid[key]}
                    aria-describedby={id +
                      key +
                      'hint' +
                      (invalid[key] ? ' ' + id + key + 'error' : '')}
                    oninput={(event) => change(key, event.currentTarget)}
                  />
                  <span aria-hidden="true">kW</span>
                </div>
                {#if invalid[key]}
                  <p class="entry-error" role="alert" id={id + key + 'error'}>
                    Enter 0 to 100 kW with up to two decimals, or leave blank. Still using {applied(
                      key,
                    )}.
                  </p>
                {/if}
              </div>
            {/each}
          {/key}
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .system {
    container-type: inline-size;
    font-size: 0.9rem;
    margin-bottom: 0.65rem;
  }
  .header,
  button,
  .summary,
  .readout {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }
  .header {
    gap: 0 1.25rem;
  }
  button {
    min-height: 2.75rem;
    text-align: left;
    font-weight: 800;
    color: var(--green);
    gap: 0.45rem;
    border-radius: 0.25rem;
  }
  button:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  button[aria-expanded]::after {
    content: '';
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
  .reset {
    margin-left: auto;
    font-size: 0.85rem;
  }
  .summary {
    color: var(--secondary);
    gap: 0.2rem 1rem;
    font-size: 0.875rem;
  }
  b {
    font-weight: 800;
    color: var(--ink);
  }
  .panel {
    padding: 1rem 1.25rem;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .battery {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: 1.25rem;
  }
  .minimum {
    padding-right: 1.25rem;
    border-right: 1px solid var(--rule);
  }
  .minimum label,
  h3 {
    font-size: 1rem;
    font-weight: 850;
    color: var(--green);
  }
  .readout {
    align-items: baseline;
    gap: 0 0.6rem;
    margin-top: 0.55rem;
    font-weight: 700;
  }
  strong {
    color: var(--green);
    font-size: 1.5rem;
    line-height: 1.25;
    font-weight: 850;
  }
  input[type='range'] {
    margin: 0;
    width: 100%;
    height: 2.75rem;
    display: block;
    accent-color: var(--green);
    cursor: pointer;
  }
  .minimum p {
    text-wrap: pretty;
  }
  .limits {
    display: grid;
    gap: 0.65rem 1.25rem;
    margin-top: 0.6rem;
  }
  .panel:not(.battery) .multiple {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .field {
    display: grid;
    align-items: center;
    grid-template-columns: minmax(0, 1fr) 7.75rem;
    gap: 0.25rem 0.6rem;
    font-weight: 750;
  }
  small {
    display: block;
    color: var(--secondary);
    font-size: 0.8125rem;
    line-height: 1.35;
    font-weight: 500;
  }
  .quantity {
    position: relative;
  }
  .quantity span {
    position: absolute;
    right: 0.65rem;
    top: 50%;
    transform: translateY(-50%);
    font-size: 0.875rem;
    color: var(--secondary);
    pointer-events: none;
    font-weight: 600;
  }
  .quantity input {
    padding-right: 2.45rem;
    appearance: textfield;
  }
  input::-webkit-inner-spin-button {
    appearance: none;
  }
  .entry-error {
    font-weight: 600;
  }
  @container (max-width:64rem) {
    .panel:not(.battery) .multiple .field {
      grid-template-columns: 1fr;
      align-content: space-between;
    }
  }
  @container (max-width:42rem) {
    .header {
      gap: 0 0.4rem;
    }
    .summary:not(:empty) {
      flex-basis: 100%;
      margin-bottom: 0.55rem;
      font-size: 0.8125rem;
    }
    .panel {
      padding: 0.8rem 0.9rem;
    }
    .battery,
    .panel:not(.battery) .multiple {
      grid-template-columns: 1fr;
      gap: 0.75rem;
    }
    .minimum {
      padding: 0 0 0.75rem;
      border: 0;
      border-bottom: 1px solid var(--rule);
    }
    .field,
    .panel:not(.battery) .multiple .field {
      grid-template-columns: minmax(0, 1fr) 7.75rem;
    }
  }
  @container (max-width:18rem) {
    .field,
    .panel:not(.battery) .multiple .field {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
