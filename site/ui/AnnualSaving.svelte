<script lang="ts">
  import type { Saving } from './savings.ts'
  let { saving, inTable = false }: { saving: Saving; inTable?: boolean } = $props()
</script>

<dl class={{ column: inTable }}>
  <dt>Per year vs current</dt>
  <dd class={saving.kind}>
    {#if saving.kind === 'held'}
      <strong>Unavailable</strong>
      <small>{saving.text}</small>
    {:else}
      <strong>{saving.text}</strong>
      {#if saving.kind !== 'current' && saving.close}<small>Close estimate</small>{/if}
    {/if}
  </dd>
</dl>

<style>
  dl {
    min-width: 0;
    max-width: 100%;
    text-align: right;
    line-height: 1.35;
  }
  dt,
  small {
    display: block;
    color: var(--secondary);
    font-size: 0.8125rem;
    font-weight: 600;
  }
  strong {
    font-size: 1.25rem;
    font-weight: 800;
  }
  .less {
    color: var(--sell);
  }
  .more,
  .held,
  .held small {
    color: var(--check);
  }
  .column strong {
    font-size: 1rem;
  }
  .column dt,
  .column small {
    font-size: 0.75rem;
  }
  .held strong {
    font-size: 0.875rem;
  }
  @container (min-width:55.001rem) {
    .column dt {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
  }
  @container (max-width:55rem) {
    .column strong {
      font-size: 0.9375rem;
    }
    .column {
      max-width: min(100%, 9rem);
    }
  }
  @container (max-width:25rem) {
    .column dt,
    .column small {
      font-size: 0.7rem;
    }
  }
</style>
