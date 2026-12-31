<script lang="ts">
  import { defaultTariff, type HouseholdTariff } from './usage.ts'

  let { rates = $bindable(defaultTariff.rates) }: { rates?: HouseholdTariff['rates'] } = $props()
</script>

<div class={{ filtered: rates !== 'any' }}>
  <select aria-label="Usage rates" name="usage" bind:value={rates}>
    <option value="any">All rates</option>
    <option value="timed">Time of use</option>
    <option value="single">Single rate</option>
  </select>
</div>

<style>
  div {
    position: relative;
    color: var(--green);
    width: max-content;
  }
  select {
    display: block;
    appearance: none;
    cursor: pointer;
    min-height: 2.75rem;
    border: 1px solid var(--field-border);
    border-radius: 2rem;
    background: var(--surface);
    color: inherit;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 800;
    text-align: center;
    padding: 0.3rem 2rem 0.3rem 0.875rem;
  }
  div::after {
    content: '';
    position: absolute;
    pointer-events: none;
    right: 0.9rem;
    top: calc(50% - 0.32rem);
    width: 0.48rem;
    height: 0.48rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  select:hover {
    border-color: var(--green);
  }
  .filtered {
    color: var(--surface);
  }
  .filtered select {
    background: var(--green);
    border-color: var(--green);
  }
  option {
    color: var(--ink);
    background: var(--surface);
  }
  @container (max-width: 27rem) {
    select {
      font-size: 0.8125rem;
      padding-inline: 0.625rem 1.625rem;
    }
    div::after {
      right: 0.7rem;
    }
  }
</style>
