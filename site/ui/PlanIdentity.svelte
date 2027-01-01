<script lang="ts">
  import { planIdLabel } from './plan-link.ts'
  import { friendlyName, retailerName } from './names.ts'
  import type { Row } from '../model.ts'
  import { supplyLabel } from './lookup.ts'

  let { row, date, choose = false }: { row: Row; date: string; choose?: boolean } = $props()
  let facts = $derived(row.facts)
</script>

<span class="identity">
  <strong>
    {#if choose}Use {friendlyName(facts)} <span aria-hidden="true">→</span>
    {:else}{retailerName(facts.endpoint)} · {friendlyName(facts)}{/if}
  </strong>
  <span>{planIdLabel(facts.planId)} · From {date}</span>
  <span>{facts.distributor} · {facts.controlledLoad ? 'Controlled load' : 'General supply'}</span>
  <span>{supplyLabel(facts)}</span>
  {#if facts.enrolment === 'closed'}
    <span class="notice">Closed to new customers</span>
  {:else if facts.enrolment === 'disputed'}
    <span class="notice">Enrolment disputed</span>
  {/if}
  {#if choose && row.status === 'review-inactive'}
    <span class="notice">Review newer than comparison</span>
  {/if}
  {#if choose && !row.visible}
    <span class="notice">Outside filters</span>
  {/if}
</span>

<style>
  .identity {
    display: grid;
    gap: 0.1rem;
    color: var(--secondary);
    font-size: 0.875rem;
    line-height: 1.35;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  strong {
    color: var(--green);
    font-size: 1rem;
    font-weight: 800;
  }
  .notice {
    color: var(--check);
    font-weight: 700;
  }
</style>
