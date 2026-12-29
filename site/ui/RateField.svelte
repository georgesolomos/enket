<script lang="ts">
  import type { Draft } from './household.ts'
  const id = $props.id()
  let {
    name,
    value = $bindable(''),
    invalid = false,
  }: {
    name: Exclude<keyof Draft, 'name' | 'buy' | 'sell'>
    value?: string
    invalid?: boolean
  } = $props()

  const labels = {
    supplyAUD: 'Daily supply',
    usageAUDPerKWh: 'Ordinary rate',
    directAUDPerKWh: 'Solar feed-in',
  }
  let daily = $derived(name === 'supplyAUD')
  let required = $derived(daily || name === 'usageAUDPerKWh')
  let purchase = $derived(name === 'usageAUDPerKWh')
</script>

<div>
  <label for={id}>{labels[name]} <span>{daily ? '($/day)' : '($/kWh)'}</span></label>
  <input
    {id}
    {name}
    class="entry-input"
    inputmode="decimal"
    autocomplete="off"
    spellcheck="false"
    {required}
    bind:value
    aria-invalid={invalid}
    aria-describedby={id + '-hint'}
  />
  <div id={id + '-hint'}>
    {#if invalid}
      <p class="entry-error" role="alert">
        {#if !value.trim() && required}
          Enter the {daily ? 'daily supply charge' : 'ordinary rate'}.
        {:else}
          Enter {purchase ? 'a positive amount' : 'zero or more'} in dollars, with up to 4 digits before
          the decimal point and 8 after.
        {/if}
      </p>
    {:else if name === 'directAUDPerKWh'}
      <p>Leave blank if unknown. Enter 0 only for a confirmed zero credit.</p>
    {/if}
  </div>
</div>

<style>
  label {
    display: block;
    font-size: 0.9rem;
    font-weight: 800;
    margin-bottom: 0.35rem;
  }
  span {
    white-space: nowrap;
  }
  @container (20rem <= width < 26rem) {
    span {
      display: block;
    }
  }
  p {
    margin-top: 0.3rem;
    line-height: 1.4;
    font-size: 0.85rem;
  }
  p:not(.entry-error) {
    color: var(--secondary);
  }
</style>
