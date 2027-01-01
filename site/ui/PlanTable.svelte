<script lang="ts">
  import { pageSize as batch } from './paging.ts'
  import PlanPager from './PlanPager.svelte'
  import type { PriceBand } from './prices.ts'
  import TimeAxis from './TimeAxis.svelte'
  import PlanRow from './PlanRow.svelte'
  import type { Model, Row, TableOrder } from '../model.ts'
  import { tick, type Snippet } from 'svelte'
  let {
    group = '',
    order = $bindable({ sort: 'annual', descending: false }),
    rows,
    expanded = $bindable({}),
    prices,
    period,
    usageFiltered,
    reference,
    starred,
    toggleStar,
    description,
    details,
  }: {
    group?: string
    order?: TableOrder
    rows: Row[]
    expanded?: Record<string, boolean>
    prices: (row: Row) => PriceBand[]
    period: 'winter' | 'june' | 'controlled'
    usageFiltered: boolean
    reference: Model['reference']
    starred: string[]
    toggleStar: (key: string) => void
    description: Snippet<[Row]>
    details: Snippet<[Row, () => void]>
  } = $props()

  // Keep the complete ranking and all stars. Mount long lists in batches.
  let page = $state({ group: '', size: batch })
  let limit = $derived(page.group === group ? page.size : batch)
  let list: HTMLElement
  export async function openPlan(key: string) {
    page = {
      group,
      size: Math.max(
        limit,
        batch * Math.ceil((rows.findIndex((row) => row.facts.key === key) + 1) / batch),
      ),
    }
    expanded[key] = true
    await tick()
    const button = list.querySelector<HTMLButtonElement>(
      'article[data-plan="' + CSS.escape(key) + '"] button.name',
    )
    button?.focus({ preventScroll: true })
    button?.scrollIntoView({ block: 'start' })
  }
  async function resize(size: number) {
    page = { group, size }
    if (size > batch) return
    await tick()
    list.querySelector<HTMLButtonElement>('button.name')?.focus({ preventScroll: true })
    list.scrollIntoView({ block: 'start' })
  }
  const labels = { name: 'Plan name', summer: 'Summer', winter: 'Winter', annual: 'Total cost' }
  function sortBy(sort: TableOrder['sort']) {
    order = { sort, descending: sort === order.sort && !order.descending }
  }
</script>

{#snippet heading(column: TableOrder['sort'])}
  {let active = $derived(column === order.sort)}
  <button type="button" class={{ active }} aria-pressed={active} onclick={() => sortBy(column)}>
    <span>
      {labels[column]}<i aria-hidden="true">{active ? (order.descending ? '↓' : '↑') : '↕'}</i>
    </span>
    {#if column !== 'name'}<small>{column === 'annual' ? '$/year' : '$/day'}</small>{/if}
  </button>
{/snippet}
<div class="plans" bind:this={list}>
  <div class="head" role="group" aria-label="Sort plans">
    {#if period === 'winter'}
      {@render heading('name')}
      <TimeAxis />
      {@render heading('summer')}
      {@render heading('winter')}
      {@render heading('annual')}
      <span class="visually-hidden" aria-live="polite" aria-atomic="true">
        Sorted by {labels[order.sort]}, {order.descending ? 'descending' : 'ascending'}
      </span>
    {:else}
      <span>Plan</span><TimeAxis /><span class="held">
        {period === 'controlled' ? 'Whole-home costs unavailable' : 'Price'}
      </span>
    {/if}
  </div>
  {#each rows.slice(0, limit) as row (row.facts.key)}
    <PlanRow
      {row}
      bind:expanded={expanded[row.facts.key]}
      bands={prices(row)}
      {period}
      {usageFiltered}
      {reference}
      starred={starred.includes(row.facts.key)}
      onstar={() => toggleStar(row.facts.key)}
      {description}
      {details}
    />
  {/each}
  <PlanPager total={rows.length} {limit} {resize} />
</div>

<style>
  .plans {
    --inset: 1.25rem;
    display: grid;
    /* Leave room for the star, wrapped name, and focus ring before Buy. */
    grid-template-columns: minmax(11.25rem, 0.38fr) minmax(0, 1fr) 6rem 6rem 9rem;
    border-top: 1px solid var(--rule);
  }
  .head {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: subgrid;
    align-items: center;
    padding: 0.35rem var(--inset);
    background: var(--tint);
    color: var(--secondary);
    font-size: 0.9rem;
    font-weight: 800;
  }
  .held {
    grid-column: 3/-1;
    text-align: right;
  }
  button {
    display: grid;
    align-content: center;
    justify-items: end;
    min-height: 2.75rem;
    border-radius: 0.3rem;
    line-height: 1.25;
  }
  button:first-child {
    justify-items: start;
  }
  button:hover,
  button.active {
    color: var(--green);
  }
  .active span,
  button:hover span {
    text-decoration: underline;
    text-underline-offset: 0.18rem;
    text-decoration-thickness: 2px;
  }
  i {
    font-style: normal;
    margin-left: 0.2rem;
  }
  small {
    font-weight: 600;
    font-size: 0.78rem;
    margin-top: 0.2rem;
  }
  @container (max-width:55rem) {
    .plans {
      --inset: 0.55rem;
      grid-template-columns: minmax(0, 1fr);
    }
    .head {
      grid-template-columns: 1.15fr 1fr 1fr 1.15fr;
      padding: 0 var(--inset) 0.28rem;
    }
    .head :global(.axis) {
      grid-column: 1/-1;
      grid-row: 2;
      font-size: 0.75rem;
    }
    .head > span:not(.visually-hidden),
    small {
      display: none;
    }
    .head button {
      grid-row: 1;
      justify-items: center;
      font-size: 0.8rem;
    }
    i {
      margin-left: 0.1rem;
    }
  }
  @container (max-width:22rem) {
    .head button {
      font-size: 0.71rem;
    }
  }
  @container (max-width:19rem) {
    .head {
      grid-template-columns: 1fr 1fr;
    }
    .head button {
      grid-row: auto;
    }
    .head :global(.axis) {
      grid-row: 3;
    }
  }
</style>
