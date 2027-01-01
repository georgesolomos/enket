<script lang="ts">
  let {
    season,
    kind,
    amount,
    maximum,
    onchange,
  }: {
    season: 'Summer' | 'Winter'
    kind: 'consumption' | 'solar'
    amount: number
    maximum: number
    onchange: (value: number) => void
  } = $props()
  const id = $props.id()
  let name = $derived(season + ' ' + kind)
  // Keep fine control around typical daily demand. Larger typed amounts
  // extend the slider to the full household input limit.
  let sliderMax = $derived(kind === 'consumption' && amount <= 60 ? 60 : maximum)
  let draft = $state<string>()
  let invalid = $derived(
    draft !== undefined && (!/^\d+(\.\d?)?$/.test(draft) || Number(draft) > maximum),
  )

  function finish() {
    if (draft !== undefined && !invalid) onchange(Number(draft))
    draft = undefined
  }
</script>

<div class="measure">
  <label for={id}>
    {season}<span class="visually-hidden"> {kind}</span>
    <span aria-hidden="true">{season === 'Summer' ? 'Oct–Mar' : 'Apr–Sep'}</span>
  </label>
  <div class="quantity">
    <input
      type="text"
      inputmode="decimal"
      autocomplete="off"
      aria-label={name + ' in kWh per day'}
      aria-invalid={invalid}
      aria-describedby={invalid ? id + 'error' : undefined}
      value={draft ?? String(amount)}
      oninput={(event) => {
        draft = event.currentTarget.value.trim()
      }}
      onblur={finish}
      onkeydown={(event) => {
        if (event.key === 'Enter' && !invalid) event.currentTarget.blur()
        if (event.key === 'Escape') {
          draft = undefined
          event.currentTarget.blur()
        }
      }}
    />
    <span>kWh/day</span>
  </div>
  <input
    type="range"
    {id}
    min="0"
    max={sliderMax}
    step="0.1"
    value={amount}
    aria-valuetext={amount + ' kWh per day'}
    oninput={(event) => onchange(event.currentTarget.valueAsNumber)}
  />
  {#if invalid}
    <p id={id + 'error'} role="alert">
      Enter 0 to {maximum} with up to one decimal place. Still using {amount} kWh/day.
    </p>
  {/if}
</div>

<style>
  .measure,
  .quantity {
    display: flex;
    align-items: center;
  }
  .measure {
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.2rem 0.5rem;
  }
  label {
    font-weight: 750;
  }
  span:not(.visually-hidden) {
    color: var(--secondary);
    font-size: 0.8125rem;
    font-weight: 600;
  }
  label span:not(.visually-hidden) {
    margin-left: 0.35rem;
    display: inline-block;
  }
  .quantity {
    gap: 0.45rem;
    flex-wrap: wrap;
  }
  input[type='text'] {
    width: 5.2rem;
    max-width: 100%;
    height: 2.75rem;
    border: 1px solid var(--rule);
    border-radius: 0.5rem;
    background: var(--surface);
    color: var(--green);
    text-align: right;
    padding: 0.4rem 0.6rem;
    font-size: 1rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  input[type='range'] {
    display: block;
    flex: 0 0 100%;
    width: 100%;
    min-width: 0;
    accent-color: var(--green);
    margin: 0;
    height: 2.75rem;
    cursor: pointer;
  }
  p {
    color: var(--ink);
    font-size: 0.875rem;
    font-weight: 700;
  }
  input[aria-invalid='true'] {
    border-color: currentColor;
  }
</style>
