<script lang="ts">
  import { tick, untrack } from 'svelte'
  import PeriodRows from './PeriodRows.svelte'
  import RatePreview from './RatePreview.svelte'
  import RateField from './RateField.svelte'
  import {
    sides,
    title,
    type Draft,
    type DraftPeriod,
    type HouseholdRates,
    type Supply,
  } from './household.ts'
  import { billInput, dayChoices, readBill } from './bill-input.ts'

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
  let input = $state(untrack(() => billInput(initial)))
  let active = $state<DraftPeriod>()
  let attempted = $state(false)
  let checked = $state(false)
  let bill = $derived(readBill(input, home, active))
  let form: HTMLFormElement

  function invalid(field: keyof Draft) {
    return (
      attempted &&
      !bill.result.success &&
      bill.result.error.issues.some((issue) => issue.path[0] === field)
    )
  }
  async function focusError(selector: string) {
    await tick()
    form.querySelector<HTMLInputElement>(selector)?.focus()
  }
  function change(row?: DraftPeriod) {
    if (bill.issue) {
      checked = true
      void focusError('.period [aria-invalid="true"]')
      return false
    }
    if (active) {
      for (const side of sides) input[side].rows.sort((a, b) => a.from.localeCompare(b.from))
    }
    active = row
    checked = false
    return true
  }
  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (bill.result.success) {
      onapply(bill.result.data)
      return
    }
    attempted = true
    checked = true
    void focusError('[aria-invalid="true"]')
  }
</script>

<form {id} bind:this={form} autocomplete="off" novalidate onsubmit={submit}>
  <div class="fields">
    <p>Include GST in supply and buy rates. Enter 30 for 30¢ per kWh.</p>
    <div class="basics">
      <div>
        <label for={id + '-name'}>Plan name</label>
        <input
          class="entry-input"
          id={id + '-name'}
          name="name"
          required
          maxlength="150"
          bind:value={input.name}
          aria-invalid={invalid('name')}
          aria-describedby={invalid('name') ? id + '-error' : undefined}
        />
        {#if invalid('name')}<p id={id + '-error'} class="entry-error" role="alert">
            Enter a name for this plan.
          </p>{/if}
      </div>
      <RateField name="supplyAUD" bind:value={input.supplyAUD} invalid={invalid('supplyAUD')} />
    </div>
    {#each sides as side}
      {#if side === 'buy' || home.solar}
        <section aria-labelledby={id + side}>
          <h3 id={id + side}>{title[side]} electricity</h3>
          <RateField
            name={side === 'buy' ? 'usageCentsPerKWh' : 'directCentsPerKWh'}
            exceptions={input[side].rows.length > 0}
            bind:value={input[side].base}
            invalid={invalid(side === 'buy' ? 'usageAUDPerKWh' : 'directAUDPerKWh')}
          />
          <PeriodRows
            {side}
            base={input[side].base}
            bind:rows={input[side].rows}
            {active}
            {change}
            issue={checked ? bill.issue : undefined}
          />
        </section>
      {/if}
    {/each}
    <p>
      Local time. No seasonal changes, controlled load, rewards, or extra fees.
      {#if home.solar}Sell covers direct solar only.{/if}
    </p>
  </div>
  <RatePreview
    bill={bill.preview}
    solar={home.solar}
    zone={zone ?? 'Australia/Brisbane'}
    choices={dayChoices(input, home.solar)}
    pending={!!bill.issue}
  />
</form>

<style>
  form {
    container-name: editor;
    container-type: inline-size;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 2rem;
    padding-top: 0.5rem;
  }
  .fields {
    container-type: inline-size;
    min-width: 0;
  }
  .basics {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    gap: 0.8rem;
    margin: 1rem 0;
  }
  label {
    display: block;
    font-size: 0.9rem;
    font-weight: 800;
    margin-bottom: 0.35rem;
  }
  h3 {
    font-size: 1.04rem;
    font-weight: 850;
    margin-bottom: 0.5rem;
  }
  section {
    border-top: 1px solid var(--rule);
    padding: 0.85rem 0 0.4rem;
  }
  .fields > p {
    font-size: 0.875rem;
    color: var(--secondary);
  }
  @container (width < 48rem) {
    form {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.75rem;
    }
  }
  @container (width < 20rem) {
    .basics {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
