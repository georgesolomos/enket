<script lang="ts">
  import { energy } from '../format.ts'
  import type { ChargingStep } from './charging.ts'

  let {
    title,
    steps,
    note,
    allowance,
  }: {
    title: string
    steps: ChargingStep[]
    note?: string
    allowance?: string | undefined
  } = $props()
</script>

{#if steps.length}
  <aside aria-label="Charging instructions">
    <strong>{title}</strong> ·
    {#each steps as step}
      {step.action === 'paid-refill' ? 'Paid top-up' : 'Charge'}
      <span>{energy(step.kWh)}</span> at <b>{step.from}–{step.until}</b>.{' '}
    {/each}
    {note ?? ''}
    {#if allowance}<small>{allowance}</small>{/if}
  </aside>
{/if}

<style>
  aside {
    background: var(--green);
    color: var(--surface);
    padding: 0.7rem 1.5rem;
    border-radius: var(--routine-radius, var(--radius));
    border-top: 1px solid color-mix(in srgb, var(--surface) 30%, transparent);
  }
  strong {
    color: var(--sun);
  }
  small {
    display: block;
    margin-top: 0.2rem;
    color: var(--tint);
    font-size: 0.9em;
  }
  span,
  b {
    display: inline-block;
    max-width: 100%;
  }
  @container (max-width:55rem) {
    aside {
      padding: 0.65rem 0.85rem;
      font-size: 0.875rem;
    }
  }
  @container (max-width:35rem) {
    aside {
      font-size: 0.825rem;
      line-height: 1.35;
      padding: 0.55rem 0.85rem;
    }
  }
</style>
