<script lang="ts">
  const id = $props.id()
  let {
    name,
    value = $bindable(''),
    invalid = false,
    exceptions = false,
  }: {
    name: 'supplyAUD' | 'usageCentsPerKWh' | 'directCentsPerKWh'
    value?: string
    invalid?: boolean
    exceptions?: boolean
  } = $props()

  const labels = {
    supplyAUD: 'Daily supply',
    usageCentsPerKWh: 'Ordinary rate',
    directCentsPerKWh: 'Solar feed-in',
  }
  let daily = $derived(name === 'supplyAUD')
  let required = $derived(daily || name === 'usageCentsPerKWh')
  let purchase = $derived(name === 'usageCentsPerKWh')
</script>

<div class={{ rate: !daily }}>
  <label for={id}>
    {exceptions ? 'All other times' : labels[name]} <span>{daily ? '($/day)' : '(¢/kWh)'}</span>
  </label>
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
          Enter {purchase ? 'a positive amount' : 'zero or more'} in {daily ? 'dollars' : 'cents'},
          with up to {daily ? 4 : 6} digits before the decimal point and {daily ? 8 : 6} after.
        {/if}
      </p>
    {:else if name === 'directCentsPerKWh'}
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

  p {
    margin-top: 0.3rem;
    line-height: 1.4;
    font-size: 0.85rem;
  }
  p:not(.entry-error) {
    color: var(--secondary);
  }
  @container (width >= 19rem) {
    .rate {
      display: grid;
      grid-template-columns: 1fr minmax(7rem, 36%);
      align-items: center;
      column-gap: 0.5rem;
    }
    .rate label {
      margin-bottom: 0;
    }
    .rate div {
      grid-column: 1/-1;
    }
  }
</style>
