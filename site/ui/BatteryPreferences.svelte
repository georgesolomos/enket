<script lang="ts">
  import {
    defaults,
    gridOptions,
    preset,
    type Actions,
    type Preferences,
    type Routine,
  } from './preferences.ts'
  import SegmentedSelector from './SegmentedSelector.svelte'
  import RoutineChoice from './RoutineChoice.svelte'

  const id = $props.id()
  let {
    solar,
    battery,
    hint,
    open = $bindable(false),
    value = $bindable(defaults),
  }: {
    solar: boolean
    battery: boolean
    hint?: string
    open?: boolean
    value?: Preferences
  } = $props()

  function choose(routine: Routine) {
    const { grid, share, custom } = value
    if (routine === 'custom') {
      value = { ...(custom ?? { grid, share }), routine }
      open = true
      return
    }
    value = {
      ...preset(routine),
      custom: value.routine === 'custom' ? { grid, share } : custom,
    }
  }
  function customise(actions: Partial<Actions>) {
    value = { grid: value.grid, share: value.share, ...actions, routine: 'custom' }
  }
  let { grid, share } = $derived(value)
  let gridLabel = $derived(gridOptions.find(([key]) => key === grid)?.[1])
  let gridHint = $derived.by(() => {
    if (grid === 'never')
      return solar
        ? 'Use solar to charge. Your home can still use free power.'
        : 'The battery stays idle. Your home can still use free power.'
    if (grid === 'free') return 'Skip paid top-ups, even at off-peak rates.'
    return 'Use free hours first. Pay only if it saves money.'
  })
  function reset() {
    value = defaults
  }
</script>

{#if battery}
  <div class="preferences">
    <h2>How do you want to use your battery?</h2>
    <RoutineChoice bind:value={() => value.routine, choose} onedit={() => (open = true)} />
    <div class="tools">
      <div
        class="settings-summary"
        role="group"
        aria-label="Battery preferences"
        aria-live="polite"
        aria-atomic="true"
      >
        <div>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 2 4 14h7l-1 8 10-12h-7z" /></svg>
          <span>Grid charging <strong>{gridLabel}</strong></span>
        </div>
        {#if solar}
          <div>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <rect x="2" y="6" width="17" height="12" rx="2" /><path
                d="M22 10v4M7 12h7m-3-3 3 3-3 3"
              />
            </svg>
            <span>
              Sell spare stored solar <strong>{share ? 'Up to ' + share + '%' : 'Off'}</strong>
            </span>
          </div>
        {/if}
      </div>
      <button
        type="button"
        class="disclosure"
        aria-expanded={open}
        aria-controls={id}
        onclick={() => (open = !open)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M3 7h3m5 0h10M3 17h10m5 0h5" />
          <circle cx="8.5" cy="7" r="2.5" /><circle cx="15.5" cy="17" r="2.5" />
        </svg>
        <span>{open ? 'Close' : 'Adjust'}<span class="suffix">{' '}preferences</span></span>
      </button>
    </div>
    {#if hint}<p class="hint">{hint}</p>{/if}
    <div {id} hidden={!open}>
      <div class="panel">
        <SegmentedSelector
          name={id + '-grid'}
          label="Grid charging"
          options={gridOptions}
          bind:value={() => grid, (grid) => customise({ grid })}
          hint={gridHint}
          stacked
        />
        {#if solar}
          <div class="sale">
            <label for={id + '-share'}>Spare stored solar to sell</label>
            <strong>{share === 0 ? 'Off · 0%' : share + '%'}</strong>
            <input
              id={id + '-share'}
              type="range"
              min="0"
              max="100"
              step="1"
              value={share}
              aria-valuetext={share === 0 ? 'Off, 0%' : share + '%'}
              aria-describedby={id + '-sales'}
              oninput={(event) => customise({ share: event.currentTarget.valueAsNumber })}
            />
            <p id={id + '-sales'}>
              {share
                ? 'Only after household needs and reserve are covered.'
                : 'You can still export directly from your panels.'}
            </p>
          </div>
        {/if}
      </div>
      <button type="button" class="reset" onclick={reset}>Reset to defaults</button>
    </div>
  </div>
{/if}

<style>
  .preferences {
    container-type: inline-size;
    font-size: 0.9rem;
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    padding: 0.85rem 1.2rem 0.3rem;
  }
  h2 {
    font-weight: 820;
    font-size: 1.125rem;
    line-height: 1.25;
    letter-spacing: -0.025em;
    margin-bottom: 0.65rem;
  }
  .tools,
  .settings-summary,
  .settings-summary > div,
  button {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .tools {
    margin-top: 0.25rem;
    justify-content: space-between;
    flex-wrap: wrap;
  }
  .settings-summary {
    font-size: 0.875rem;
    color: var(--secondary);
    gap: 0.25rem 1.6rem;
    flex-wrap: wrap;
  }
  .settings-summary strong {
    margin-left: 0.25rem;
    font-weight: 820;
    color: var(--ink);
  }
  svg {
    flex: none;
    width: 1.125rem;
    fill: none;
    stroke: var(--green);
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  button {
    color: var(--green);
    font-size: 0.875rem;
    font-weight: 800;
    min-height: 2.75rem;
    border-radius: 0.25rem;
    max-width: 100%;
    line-height: 1.25;
  }
  button:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  .disclosure::after {
    content: '';
    flex: none;
    width: 0.4rem;
    height: 0.4rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
    margin: -0.2rem 0.25rem 0 0.15rem;
  }
  .disclosure[aria-expanded='true']::after {
    transform: rotate(225deg);
    margin-top: 0.25rem;
  }
  .panel {
    container-type: inline-size;
    border-top: 1px solid var(--rule);
    padding-top: 0.8rem;
    display: grid;
    gap: 0.75rem 2rem;
  }
  @container (min-width: 53rem) {
    .panel:has(.sale) {
      grid-template-columns: 1fr 1fr;
    }
  }
  p {
    font-size: 0.8125rem;
    color: var(--secondary);
    text-wrap: pretty;
  }
  .hint {
    padding-bottom: 0.5rem;
    font-size: 0.875rem;
  }
  .sale {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 0 0.65rem;
  }
  .sale label,
  .sale strong {
    font-weight: 800;
  }
  .sale strong {
    color: var(--green);
  }
  .sale input,
  .sale p {
    grid-column: 1/-1;
  }
  .sale input {
    margin: 0;
    min-width: 0;
    width: 100%;
    height: 2.75rem;
    accent-color: var(--green);
    cursor: pointer;
  }
  .reset {
    margin-left: auto;
  }
  @container (max-width: 52rem) {
    .settings-summary strong {
      display: block;
      margin: 0;
    }
    .tools {
      margin-block: 0.45rem 0.15rem;
    }
  }
  @container (max-width: 43rem) {
    .preferences {
      padding: 0.45rem 0.6rem 0.125rem;
    }
    h2 {
      font-size: 1rem;
      margin-bottom: 0.4rem;
    }
    .settings-summary {
      gap: 0.15rem;
      flex-direction: column;
      align-items: start;
      font-size: 0.8125rem;
    }
    .settings-summary strong {
      display: inline;
    }
    .settings-summary svg {
      width: 0.95rem;
    }
    .tools {
      margin-block: 0.125rem 0;
    }
    .disclosure {
      font-size: 0.8125rem;
    }
  }
  @container (max-width: 29rem) {
    .disclosure {
      width: min-content;
      overflow-wrap: normal;
      gap: 0.15rem;
    }
    .disclosure svg {
      display: none;
    }
  }
  @container (max-width: 21rem) {
    .settings-summary svg {
      display: none;
    }
    .settings-summary {
      font-size: 0.75rem;
    }
    .suffix {
      position: absolute;
      width: 1px;
      height: 1px;
      clip-path: inset(50%);
      overflow: hidden;
    }
  }
  @container (max-width: 17rem) {
    .disclosure {
      width: 100%;
      justify-content: center;
    }
    .sale {
      grid-template-columns: 1fr;
    }
  }
</style>
