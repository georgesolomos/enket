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

  let saved = $state<Actions>()
  function choose(routine: Routine) {
    if (routine === 'custom') {
      value = { ...value, ...saved, routine }
      open = true
      return
    }
    if (value.routine === 'custom') saved = { grid: value.grid, share: value.share }
    value = preset(routine, value.control)
  }
  function customise(actions: Partial<Actions>) {
    value = { ...value, ...actions, routine: 'custom' }
  }
  let { grid, share, control } = $derived(value)
  let changed = $derived(value.routine === 'custom' || control !== 'ask')
  let gridHint = $derived.by(() => {
    if (grid === 'never')
      return solar
        ? 'Use solar to charge. Your home can still use free power.'
        : 'The battery stays idle. Your home can still use free power.'
    if (grid === 'free') return 'Skip paid top-ups, even at off-peak rates.'
    return 'Use free hours first. Pay only if it saves money.'
  })
  const participation = {
    ask: 'Compare all plans and decide later.',
    decline:
      'We won’t recommend plans requiring control or VPP membership. Optional VPPs can still appear.',
    allow: 'We’ll compare plans with and without remote control. This doesn’t sign you up.',
  }
  function reset() {
    saved = undefined
    value = defaults
  }
</script>

{#if battery}
  <div class="preferences">
    <div class="routine">
      <RoutineChoice bind:value={() => value.routine, choose} />
      {#if hint}<p>{hint}</p>{/if}
    </div>
    <div class="tools">
      <button
        type="button"
        class="disclosure"
        aria-expanded={open}
        aria-controls={id}
        onclick={() => (open = !open)}
      >
        <svg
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
        </svg>
        Customise preferences
        {#if changed && !open}<span class="badge">Edited</span>{/if}
      </button>
      {#if open}
        <button type="button" class="reset" aria-label="Reset to defaults" onclick={reset}>
          Reset<span>{' '}to defaults</span>
        </button>
      {/if}
    </div>
    <div {id} hidden={!open}>
      <div class="panel">
        <div class="actions">
          <h3>{solar ? 'Charging and selling' : 'Battery charging'}</h3>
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
            </div>
            <p id={id + '-sales'}>
              {share
                ? 'Only after household needs and reserve are covered.'
                : 'You can still export directly from your panels.'}
            </p>
          {/if}
        </div>
        <div class="requirements">
          <h3>Plan requirements</h3>
          <SegmentedSelector
            name={id + '-control'}
            label="Let a provider control my battery"
            options={[
              ['ask', 'Unsure'],
              ['allow', 'Willing'],
              ['decline', 'No'],
            ]}
            bind:value={() => control, (control) => (value = { ...value, control })}
            hint="A provider could charge or discharge your battery remotely, including as part of a virtual power plant (VPP)."
            stacked
          />
          <p role="status">{participation[control]}</p>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .preferences {
    container-type: inline-size;
    font-size: 0.9rem;
  }
  .routine {
    display: flex;
    align-items: center;
    gap: 0.5rem 1rem;
    flex-wrap: wrap;
  }
  .routine p {
    font-size: 0.9375rem;
  }
  @container (max-width:35rem) {
    .routine p {
      font-size: 0.85rem;
    }
  }
  [role='status'] {
    margin-top: 0.5rem;
    font-weight: 700;
  }
  .tools {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
  }
  button {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    color: var(--green);
    font-weight: 800;
    min-height: 2.75rem;
    border-radius: 0.25rem;
    text-align: left;
    max-width: 100%;
  }
  button:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  svg {
    flex: none;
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
  .badge {
    border-radius: 1rem;
    padding: 0.1rem 0.5rem;
    background: var(--tint);
    font-size: 0.8rem;
  }
  .panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    padding: 0.95rem 1.25rem;
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    gap: 0.7rem 1.5rem;
    margin-bottom: 0.8rem;
  }
  .actions,
  .requirements {
    container-type: inline-size;
  }
  .requirements {
    border-left: 1px solid var(--rule);
    padding-left: 1.5rem;
  }
  h3 {
    font-size: 1.025rem;
    color: var(--green);
    font-weight: 850;
    margin-bottom: 0.55rem;
  }
  p {
    font-size: 0.825rem;
    color: var(--secondary);
    text-wrap: pretty;
  }
  .sale {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 0 0.65rem;
    margin-top: 0.7rem;
    font-weight: 800;
  }
  .sale strong {
    color: var(--green);
    font-weight: 850;
  }
  .sale input {
    grid-column: 1/-1;
    margin: 0;
    min-width: 0;
    width: 100%;
    height: 2.75rem;
    accent-color: var(--green);
    cursor: pointer;
  }
  .reset {
    display: block;
    font-size: 0.85rem;
    min-width: 2.75rem;
    text-align: right;
  }
  @container (max-width: 54rem) {
    .panel {
      grid-template-columns: minmax(0, 1fr);
      padding: 0.8rem 0.9rem;
    }
    .requirements {
      border: 0;
      border-top: 1px solid var(--rule);
      padding: 0.75rem 0 0;
    }
  }
  @container (max-width:22rem) {
    .reset span {
      display: none;
    }
  }
  @container (max-width: 17rem) {
    .disclosure {
      flex-wrap: wrap;
    }
  }
</style>
