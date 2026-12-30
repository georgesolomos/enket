<script lang="ts">
  import type { Query } from '../../src/national/request.ts'
  import { defaults, gridOptions, type Preferences } from './preferences.ts'
  import SegmentedSelector from './SegmentedSelector.svelte'

  const id = $props.id()
  let {
    solar,
    battery,
    strategy,
    open = $bindable(false),
    grid = $bindable(defaults.grid),
    sell = $bindable(defaults.sell),
    vpp = $bindable(defaults.vpp),
    retailerControl = $bindable(defaults.retailerControl),
  }: {
    solar: boolean
    battery: boolean
    strategy: Query['strategy']
    open?: boolean
  } & Partial<Preferences> = $props()

  let simple = $derived(strategy === 'set-and-forget')
  let changed = $derived(
    grid !== defaults.grid || (solar && !sell) || vpp !== 'ask' || retailerControl !== 'ask',
  )
  let hint = $derived.by(() => {
    if (grid === 'never')
      return solar
        ? 'Use solar to charge. Your home can still use free power.'
        : 'The battery stays idle. Your home can still use free power.'
    if (simple && grid === 'worthwhile') return 'Set and forget only uses free hours.'
    if (grid === 'free') return 'Skip paid top-ups, even at off-peak rates.'
    return 'Use free hours first. Pay only if it saves money.'
  })
  let participation = $derived.by(() => {
    if (vpp === 'decline' && retailerControl === 'decline')
      return 'We won’t recommend plans requiring either commitment.'
    if (vpp === 'decline') return 'We won’t recommend plans that require you to join a VPP.'
    if (retailerControl === 'decline')
      return 'We won’t recommend plans that require retailer control.'
    return 'Choosing “Willing” doesn’t sign you up or confirm eligibility.'
  })
  function reset() {
    grid = defaults.grid
    sell = defaults.sell
    vpp = defaults.vpp
    retailerControl = defaults.retailerControl
  }
</script>

{#snippet answers()}
  <option value="ask">Unsure</option>
  <option value="allow">Willing</option>
  <option value="decline">No</option>
{/snippet}

{#if battery}
  <div class="preferences">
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
            bind:value={grid}
            {hint}
            stacked
          />
          {#if solar}
            {#if simple}
              <p class="inactive">
                Set and forget skips battery sales. You can still export directly from your panels.
              </p>
            {:else}
              <label class="sale">
                Sell spare stored solar
                <input
                  type="checkbox"
                  role="switch"
                  aria-describedby={id + '-sales'}
                  bind:checked={sell}
                />
                <span aria-hidden="true">{sell ? 'On' : 'Off'}</span>
              </label>
              <p id={id + '-sales'}>
                {sell
                  ? 'Only after household needs and reserve are covered.'
                  : 'You can still export directly from your panels.'}
              </p>
            {/if}
          {/if}
        </div>
        <div class="requirements">
          <h3>Plan requirements</h3>
          <label class="entry-row">
            Join a virtual power plant (VPP)
            <select class="entry-input" bind:value={vpp}>{@render answers()}</select>
          </label>
          <label class="entry-row">
            Let the retailer control my battery
            <select class="entry-input" bind:value={retailerControl}>{@render answers()}</select>
          </label>
          <p role="status">{participation}</p>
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
  .entry-row {
    margin-bottom: 0.5rem;
    font-size: 0.9rem;
    grid-template-columns: minmax(0, 1fr) 7.5rem;
  }
  select {
    cursor: pointer;
  }
  p {
    font-size: 0.825rem;
    color: var(--secondary);
    text-wrap: pretty;
  }
  .sale {
    font-weight: 800;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.75rem;
    margin-top: 0.35rem;
  }
  .sale span {
    font-size: 0.85rem;
    min-width: 1.6rem;
  }
  .sale input {
    appearance: none;
    flex: none;
    cursor: pointer;
    margin: 0 0 0 auto;
    width: 2.75rem;
    height: 1.6rem;
    padding: 0.2rem;
    border-radius: 2rem;
    background: var(--secondary);
  }
  .sale input::before {
    content: '';
    display: block;
    width: 1.2rem;
    height: 1.2rem;
    border-radius: 50%;
    background: var(--surface);
  }
  .sale input:checked {
    background: var(--green);
  }
  .sale input:checked::before {
    margin-left: auto;
  }
  .inactive {
    margin-top: 0.75rem;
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
    .entry-row {
      grid-template-columns: 1fr;
      gap: 0.2rem;
    }
    .sale,
    .disclosure {
      flex-wrap: wrap;
    }
  }
  @media (forced-colors: active) {
    .sale input {
      appearance: auto;
    }
    .sale input::before {
      display: none;
    }
  }
</style>
