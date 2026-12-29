<script lang="ts">
  import CostDisplay from './CostDisplay.svelte'
  import type { Estimate } from './costs.ts'

  let {
    summer,
    winter,
    annual,
    inTable = false,
  }: {
    summer: Estimate
    winter: Estimate
    annual: Estimate
    inTable?: boolean
  } = $props()
</script>

<div class={{ columns: inTable }} role="group" aria-label="Indicative costs">
  <CostDisplay period="summer" estimate={summer} {inTable} />
  <CostDisplay period="winter" estimate={winter} {inTable} />
  <CostDisplay period="annual" estimate={annual} {inTable} />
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
    }
  }
  @container (23.5rem <= width <= 55rem) {
    .columns {
      grid-column: 2;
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
