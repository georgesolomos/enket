<script lang="ts">
  import type { PriceBand } from './prices.ts'
  import TimeAxis from './TimeAxis.svelte'
  import PlanRow from './PlanRow.svelte'
  import type { Model, Row } from '../model.ts'
  import type { Snippet } from 'svelte'
  let {
    rows,
    expanded = $bindable({}),
    prices,
    period,
    reference,
    starred,
    toggleStar,
    description,
    details,
  }: {
    rows: Row[]
    expanded?: Record<string, boolean>
    prices: (row: Row) => PriceBand[]
    period: 'winter' | 'june'
    reference: Model['reference']
    starred: string[]
    toggleStar: (key: string) => void
    description: Snippet<[Row]>
    details: Snippet<[Row, () => void]>
  } = $props()
</script>

<div class={['plans', { savings: reference?.status === 'indicative' }]}>
  <div class="head" aria-hidden="true">
    <span>Plan</span>
    <TimeAxis />
    {#if period === 'winter'}
      <span>Summer<br />$/day</span><span>Winter<br />$/day</span><span>
        {reference?.status === 'indicative' ? 'vs current' : 'Cost'}<br />per year
      </span>
    {:else}
      <span class="held">Price</span>
    {/if}
  </div>
  {#each rows as row (row.facts.key)}
    <PlanRow
      {row}
      bind:expanded={expanded[row.facts.key]}
      bands={prices(row)}
      {period}
      {reference}
      starred={starred.includes(row.facts.key)}
      onstar={() => toggleStar(row.facts.key)}
      {description}
      {details}
    />
  {/each}
</div>

<style>
  .plans {
    --inset: 1.25rem;
    display: grid;
    grid-template-columns: minmax(10rem, 0.38fr) minmax(0, 1fr) 6rem 6rem var(--year-width, 7rem);
    border-top: 1px solid var(--rule);
  }
  .savings {
    --year-width: 9rem;
  }
  .head {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: subgrid;
    align-items: center;
    padding: 0.8rem var(--inset);
    background: var(--tint);
    color: var(--secondary);
    font-size: 0.8125rem;
    font-weight: 700;
    text-align: right;
  }
  .head > span:first-child {
    text-align: left;
  }
  .held {
    grid-column: 3/-1;
  }
  @container (max-width: 55rem) {
    .plans {
      --inset: 0.75rem;
      grid-template-columns: 1fr;
    }
    .head > span {
      display: none;
    }
    .head {
      padding: 0.6rem var(--inset);
    }
  }
</style>
