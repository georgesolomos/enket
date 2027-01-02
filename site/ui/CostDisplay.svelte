<script lang="ts">
  import { describeCost, type Estimate } from './costs.ts'
  import type { Season } from '../model.ts'

  let {
    period,
    estimate,
    inTable = false,
    hideReasons = false,
  }: {
    period: Season | 'annual'
    estimate: Estimate
    inTable?: boolean
    hideReasons?: boolean
  } = $props()

  const labels = { summer: 'Summer/day', winter: 'Winter/day', annual: 'Per year' }
  let cost = $derived(describeCost(estimate))
</script>

<dl class={{ column: inTable }}>
  <dt>{labels[period]}</dt>
  <dd class={cost.kind}>
    {#if cost.kind === 'missing'}
      <strong>Unavailable</strong>
      {#if !hideReasons && cost.reason}<small>{cost.reason}</small>{/if}
    {:else}
      <strong>{cost.text}</strong>
      {#if cost.kind === 'credit'}
        <small class={{ subcent: cost.subCent }}>{inTable ? 'Credit' : 'Estimated credit'}</small>
      {:else if !inTable}
        <small>Estimated cost</small>
      {:else if cost.subCent}
        <small>Cost</small>
      {/if}
    {/if}
  </dd>
</dl>

<style>
  dl {
    text-align: right;
    min-width: 0;
    max-width: 100%;
  }
  dt,
  small {
    display: block;
    color: var(--secondary);
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.3;
  }
  strong {
    font-weight: 800;
    font-size: 1.25rem;
    font-variant-numeric: tabular-nums;
  }
  .credit,
  .credit small {
    color: var(--sell);
  }
  .missing,
  .missing small {
    color: var(--check);
  }
  .missing strong {
    font-size: 1rem;
  }
  .column strong {
    font-size: 1.0625rem;
    font-weight: 700;
  }
  .column dt,
  .column small {
    font-size: 0.75rem;
  }
  .column .missing strong {
    font-size: 0.875rem;
  }
  @container (min-width:55.001rem) {
    .column dt {
      position: absolute;
      clip-path: inset(50%);
      height: 1px;
      width: 1px;
      overflow: hidden;
    }
  }
  @container (max-width:55rem) {
    .column strong {
      font-size: 0.9375rem;
    }
  }
  @container (max-width:25rem) {
    .column .missing strong {
      font-size: 0.78rem;
    }
    .column dt,
    .column small {
      font-size: 0.7rem;
    }
  }
</style>
