<script lang="ts">
  import { tick, untrack } from 'svelte'
  import { householdRates, type Draft, type HouseholdRates, type Supply } from './household.ts'
  import RateField from './RateField.svelte'

  let {
    id,
    initial,
    supply,
    onapply,
  }: {
    id: string
    initial: Draft
    supply: Supply
    onapply: (rates: HouseholdRates) => void
  } = $props()

  // The draft belongs to the supply where it was opened, even during a refresh.
  const home = untrack(() => ({ ...supply }))
  let draft = $state(untrack(() => ({ ...initial })))
  let attempted = $state(false)
  let result = $derived(householdRates(draft, home))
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
    <RateField
      name="peakAUDPerKWh"
      bind:value={draft.peakAUDPerKWh}
      invalid={invalid('peakAUDPerKWh')}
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
    This estimate uses simple rates for this home. It leaves out free hours, tiers, controlled load,
    extra fees and rewards.
  </p>
</form>

<style>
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
