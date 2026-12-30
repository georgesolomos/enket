<script lang="ts">
  import type { Snippet } from 'svelte'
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
    important = false,
    hint,
    reference,
    panelId,
    open = $bindable(false),
    value = $bindable(defaults),
  }: {
    solar: boolean
    battery: boolean
    important?: boolean
    hint?: string
    reference?: Snippet
    panelId?: string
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
    value = preset(routine)
  }
  function customise(actions: Partial<Actions>) {
    value = { ...value, ...actions, routine: 'custom' }
  }
  let { grid, share } = $derived(value)
  let changed = $derived(value.routine === 'custom')
  let gridHint = $derived.by(() => {
    if (grid === 'never')
      return solar
        ? 'Use solar to charge. Your home can still use free power.'
        : 'The battery stays idle. Your home can still use free power.'
    if (grid === 'free') return 'Skip paid top-ups, even at off-peak rates.'
    return 'Use free hours first. Pay only if it saves money.'
  })
  function reset() {
    saved = undefined
    value = defaults
  }
</script>

{#if battery}
  <div class={['preferences', { joined: !!panelId }]}>
    {#snippet routine()}
      <div class="routine">
        <div class="choices">
          <RoutineChoice bind:value={() => value.routine, choose} />
          {#if hint}<p class={{ important }}>{hint}</p>{/if}
        </div>
        {@render reference?.()}
      </div>
    {/snippet}
    {#if !panelId}{@render routine()}{/if}
    <div class="tools" hidden={!!panelId && !open}>
      {#if !panelId}<button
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
          Battery preferences
          {#if changed && !open}<span class="badge">Edited</span>{/if}
        </button>{:else if open}<strong>Battery preferences</strong>{/if}
      {#if open}
        <button type="button" class="reset" aria-label="Reset to defaults" onclick={reset}>
          Reset<span>{' '}to defaults</span>
        </button>
      {/if}
    </div>
    <div id={panelId ?? id} hidden={!open}>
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
      </div>
    </div>
    {#if panelId}{@render routine()}{/if}
  </div>
{/if}

<style>
  .joined .tools[hidden] {
    display: none;
  }
  .joined .tools,
  .joined .panel {
    max-width: none;
  }
  .joined .choices {
    flex: 1;
  }
  .joined .choices p {
    font-size: 0.875rem;
    color: var(--secondary);
  }
  @container (min-width: 53rem) {
    .joined .actions:has(.sale) {
      display: grid;
      grid-template-columns: 1fr 1fr;
      column-gap: 2rem;
    }
    .joined .actions .sale {
      grid-area: 1/2/3/3;
      margin: 0;
      align-self: start;
    }
    .joined .actions > p {
      grid-area: 2/2;
      align-self: end;
    }
  }
  @container (max-width: 56rem) {
    .joined .routine {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
    .joined .choices {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @container (max-width: 32rem) {
    .joined .choices p:not(.important) {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
  }

  .preferences {
    container-type: inline-size;
    font-size: 0.9rem;
  }
  .routine,
  .choices {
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
  .tools {
    max-width: 38rem;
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
    max-width: 38rem;
    padding: 0.95rem 1.25rem;
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    margin-bottom: 0.8rem;
  }
  .actions {
    container-type: inline-size;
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
      padding: 0.8rem 0.9rem;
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
