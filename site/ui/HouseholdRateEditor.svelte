<script lang="ts">
  import { tick, untrack } from 'svelte'
  import PeriodRows from './PeriodRows.svelte'
  import Timeline from './Timeline.svelte'
  import TimeAxis from './TimeAxis.svelte'
  import { describePrice } from './prices.ts'
  import {
    preview,
    week,
    rowError,
    sides,
    householdRates,
    type Draft,
    type HouseholdRates,
    type Supply,
  } from './household.ts'
  import RateField from './RateField.svelte'

  let {
    id,
    initial,
    zone,
    supply,
    onapply,
  }: {
    id: string
    initial: Draft
    zone: string | null
    supply: Supply
    onapply: (rates: HouseholdRates) => void
  } = $props()

  // The draft belongs to the supply where it was opened, even during a refresh.
  const home = untrack(() => ({ ...supply }))
  let draft = $state(untrack(() => ({ ...initial })))
  let weekday = $state(2)
  let attempted = $state(false)
  let result = $derived(householdRates(draft, home))
  let bands = $derived(
    result.success ? preview(result.data, home.solar, weekday, zone ?? 'Australia/Brisbane') : [],
  )
  let form: HTMLFormElement

  function invalid(field: keyof Draft) {
    return (
      attempted && !result.success && result.error.issues.some((issue) => issue.path[0] === field)
    )
  }
  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (result.success) {
      onapply(result.data)
      return
    }
    attempted = true
    await tick()
    form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  }
</script>

<form {id} bind:this={form} autocomplete="off" novalidate onsubmit={submit}>
  <p>Enter dollars including GST. For example, enter <strong>0.30</strong> for 30¢ per kWh.</p>
  <div class="fields">
    <div class="title">
      <label for={id + '-name'}>Plan name</label>
      <input
        class="entry-input"
        id={id + '-name'}
        name="name"
        required
        maxlength="150"
        bind:value={draft.name}
        aria-invalid={invalid('name')}
        aria-describedby={invalid('name') ? id + '-error' : undefined}
      />
      {#if invalid('name')}
        <p id={id + '-error'} class="entry-error" role="alert">Enter a name for this plan.</p>
      {/if}
    </div>
    <RateField name="supplyAUD" bind:value={draft.supplyAUD} invalid={invalid('supplyAUD')} />
    <RateField
      name="usageAUDPerKWh"
      bind:value={draft.usageAUDPerKWh}
      invalid={invalid('usageAUDPerKWh')}
    />
    {#if home.solar}
      <RateField
        name="directAUDPerKWh"
        bind:value={draft.directAUDPerKWh}
        invalid={invalid('directAUDPerKWh')}
      />
    {/if}
  </div>
  <p>
    {home.solar
      ? 'Outside these periods, Buy uses the ordinary rate and Sell uses the feed-in rate.'
      : 'The ordinary rate applies outside Buy periods.'}
    For free hours, confirm the allowance. The house gets first use.
  </p>
  {#each sides as side}
    {#if side === 'buy' || home.solar}
      <PeriodRows
        {side}
        bind:rows={draft[side]}
        error={(i) => (attempted ? rowError(result, side, i) : '')}
      />
    {/if}
  {/each}
  {#if result.success}
    <label>
      Preview local day<select class="entry-input" bind:value={weekday}>
        {#each week as name, i}<option value={i}>{name}</option>{/each}
      </select>
    </label>
    <div class="clock"><TimeAxis /><Timeline {bands} /></div>
    {#if bands.some((x) => x.boost)}<p>* Higher credit for direct solar only.</p>{/if}
    <details>
      <summary>Exact hours and rates</summary>
      {#each bands as band}<p>
          {band.track === 'buy' ? 'Buy' : 'Sell'} · {describePrice(band)}
        </p>{/each}
    </details>
  {/if}
  <p>
    Local time. No seasonal changes, controlled load, rewards or extra fees. Sell covers direct
    solar only.
  </p>
</form>

<style>
  .clock {
    margin: 0.65rem 0;
  }
  summary {
    min-height: 2.75rem;
    font-weight: 700;
  }
  details p {
    font-size: 0.875rem;
  }
  .fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.8rem;
    margin: 1rem 0;
  }
  .title {
    grid-column: 1/-1;
  }
  label {
    display: block;
    font-size: 0.9rem;
    font-weight: 800;
    margin-bottom: 0.35rem;
  }
  form > p {
    font-size: 0.9rem;
    color: var(--secondary);
  }
  @container (width < 20rem) {
    .fields {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
