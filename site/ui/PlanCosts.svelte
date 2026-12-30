<script lang="ts">
  import AnnualSaving from './AnnualSaving.svelte'
  import type { Saving } from './savings.ts'
  import CostDisplay from './CostDisplay.svelte'
  import type { Estimate } from './costs.ts'

  let {
    summer,
    winter,
    annual,
    saving,
    inTable = false,
  }: {
    summer: Estimate
    winter: Estimate
    annual: Estimate
    saving?: Saving | undefined
    inTable?: boolean
  } = $props()
</script>

<div
  class={{ columns: inTable, comparing: !!saving }}
  role="group"
  aria-label={saving ? 'Daily costs and estimated yearly change' : 'Indicative costs'}
>
  <CostDisplay period="summer" estimate={summer} {inTable} />
  <CostDisplay period="winter" estimate={winter} {inTable} />
  {#if saving}
    <AnnualSaving {saving} {inTable} />
  {:else}
    <CostDisplay period="annual" estimate={annual} {inTable} />
  {/if}
</div>

<style>
  div {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
    align-items: start;
  }
  .columns {
    grid-template-columns: subgrid;
    grid-column: 3/-1;
    gap: 0;
  }
  @container (max-width:55rem) {
    .columns {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
      margin-left: auto;
      justify-content: flex-end;
    }
  }
  @container (23.5rem <= width <= 55rem) {
    .columns {
      grid-column: 2;
    }
  }
  @container (23.5rem <= width <= 27rem) {
    .columns.comparing {
      grid-column: 1/-1;
    }
  }
  @container (max-width:25rem) {
    .columns {
      gap: 0.4rem;
    }
  }
  @container (max-width:22rem) {
    div:not(.columns) {
      grid-template-columns: 1fr;
    }
  }
</style>
