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
    hideReasons = false,
  }: {
    summer: Estimate
    winter: Estimate
    annual: Estimate
    saving?: Saving | undefined
    hideReasons?: boolean
    inTable?: boolean
  } = $props()
</script>

<div
  class={{ columns: inTable, comparing: !!saving }}
  role="group"
  aria-label={saving ? 'Daily costs and estimated yearly change' : 'Indicative costs'}
>
  <CostDisplay period="summer" estimate={summer} {inTable} {hideReasons} />
  <CostDisplay period="winter" estimate={winter} {inTable} {hideReasons} />
  {#if saving}
    <div class="annual">
      <CostDisplay period="annual" estimate={annual} {inTable} {hideReasons} />
      {#if annual?.status === 'indicative'}<AnnualSaving {saving} {inTable} />{/if}
    </div>
  {:else}
    <CostDisplay period="annual" estimate={annual} {inTable} {hideReasons} />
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
    align-items: center;
    gap: 0;
  }

  .annual {
    display: flex;
    flex-direction: column;
    align-items: end;
    gap: 0;
  }
  .annual :global(.credit small:not(.subcent)) {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
  .annual :global(.column dd) {
    line-height: 1.3;
  }

  @container (max-width:55rem) {
    .columns {
      grid-column: 1/-1;
      grid-template-columns: 1fr 1fr 1.3fr;
      align-items: start;
      gap: 0.15rem;
    }
    .columns > :global(dl:not(:last-child)) {
      text-align: left;
    }
  }
  @container (max-width:19rem) {
    .columns,
    div:not(.columns) {
      grid-template-columns: 1fr;
    }
    .annual {
      align-items: start;
    }
    .columns :global(dl) {
      text-align: left;
    }
  }
</style>
