<script lang="ts">
  import type { PriceBand } from './prices.ts'
  import PlanRow from './PlanRow.svelte'
  import type { Row } from '../html.ts'
  import type { Snippet } from 'svelte'
  let {
    rows,
    prices,
    period,
    starred,
    toggleStar,
    description,
    details,
  }: {
    rows: Row[]
    prices: (row: Row) => PriceBand[]
    period: 'winter' | 'june'
    starred: string[]
    toggleStar: (key: string) => void
    description: Snippet<[Row]>
    details: Snippet<[Row]>
  } = $props()
</script>

<div class="plans">
  <div class="head" aria-hidden="true">
    <span>Plan</span>
    <div class="axis">
      {#each ['00:00', '03:00', '06:00', '09:00', 'Noon', '15:00', '18:00', '21:00', '24:00'] as label, i}
        <span style:left={i * 12.5 + '%'}>{label}</span>
      {/each}
    </div>
    {#if period === 'winter'}
      <span>Summer<br />$/day</span><span>Winter<br />$/day</span><span>Cost<br />per year</span>
    {:else}
      <span class="held">Price</span>
    {/if}
  </div>
  {#each rows as row (row.facts.key)}
    <PlanRow
      {row}
      bands={prices(row)}
      {period}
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
    grid-template-columns: minmax(10rem, 0.38fr) minmax(0, 1fr) 6rem 6rem 7rem;
    border-top: 1px solid var(--rule);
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
  .axis {
    position: relative;
    margin-left: var(--track-label);
    height: 1.5em;
    container-type: inline-size;
  }
  .axis span {
    position: absolute;
    white-space: nowrap;
    transform: translateX(-50%);
  }
  .axis span:first-child {
    transform: none;
  }
  .axis span:last-child {
    transform: translateX(-100%);
  }
  .held {
    grid-column: 3/-1;
  }
  @container (max-width: 30rem) {
    .axis span:nth-child(even) {
      display: none;
    }
  }
  @container (max-width: 15rem) {
    .axis span:nth-child(3),
    .axis span:nth-child(7) {
      display: none;
    }
  }
  @container (max-width: 8rem) {
    .axis span:nth-child(5) {
      display: none;
    }
  }
  @container (max-width: 6rem) {
    .axis span {
      display: none;
    }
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
