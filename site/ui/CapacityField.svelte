<script lang="ts">
  import { onMount } from 'svelte'
  const id = $props.id()
  let input: HTMLInputElement
  let {
    equipment,
    value = $bindable(),
  }: { equipment: 'solar' | 'battery'; value?: number | undefined } = $props()
  const fields = {
    solar: { label: 'Solar capacity', name: 'solarKW', example: 10, unit: 'kW' },
    battery: { label: 'Usable battery capacity', name: 'usableKWh', example: 32, unit: 'kWh' },
  }
  let field = $derived(fields[equipment])
  let invalid = $state(false)
  // A previously edited draft can return when ownership changes back to Yes.
  onMount(validate)
  // A browser can accept tiny step mismatches that the worker rejects.
  function checkPrecision() {
    const size = input.valueAsNumber
    const precise = Number.isNaN(size) || Number(size.toFixed(2)) === size
    input.setCustomValidity(precise ? '' : 'Use up to two decimal places.')
  }
  function validate() {
    checkPrecision()
    invalid = !input.validity.valid
  }
</script>

<div class="entry-row">
  <div>
    <label for={id}>{field.label}<span class="visually-hidden"> in {field.unit}</span></label>
    <small id={id + '-hint'}>Leave blank for a {field.example} {field.unit} example.</small>
  </div>
  <div class="quantity">
    <input
      class="entry-input"
      {id}
      name={field.name}
      type="number"
      inputmode="decimal"
      autocomplete="off"
      min="0.01"
      max="100"
      step="0.01"
      placeholder={String(field.example)}
      bind:this={input}
      bind:value
      aria-invalid={invalid}
      aria-describedby={id + '-hint' + (invalid ? ' ' + id + '-error' : '')}
      onblur={validate}
      oninvalid={validate}
      oninput={() => {
        checkPrecision()
        if (invalid) invalid = !input.validity.valid
      }}
    />
    <span aria-hidden="true">{field.unit}</span>
  </div>
  {#if invalid}
    <p class="entry-error" id={id + '-error'} role="alert">
      Enter 0.01 to 100 {field.unit} with up to two decimal places, or leave this blank.
    </p>
  {/if}
</div>

<style>
  label {
    color: var(--green);
  }
  small {
    display: block;
    color: var(--secondary);
    font-size: 0.85rem;
    font-weight: 400;
  }
  .quantity {
    position: relative;
  }
  .quantity span {
    position: absolute;
    right: 0.65rem;
    top: 50%;
    transform: translateY(-50%);
    font-size: 0.875rem;
    color: var(--secondary);
    pointer-events: none;
  }
  .quantity input {
    padding-right: 3rem;
    appearance: textfield;
  }
  input::-webkit-inner-spin-button,
  input::-webkit-outer-spin-button {
    appearance: none;
    margin: 0;
  }
</style>
