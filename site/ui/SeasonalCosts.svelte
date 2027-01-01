<script lang="ts">
  import { pageSize } from './paging.ts'
  import PlanPager from './PlanPager.svelte'
  import type { Model, Row, Season } from '../model.ts'
  import { amount } from '../format.ts'
  import { nameIndex } from './savings.ts'
  import { costScale, seasonalChoice } from './seasonal.ts'

  let {
    group = '',
    model,
    keys,
    pairFor,
  }: {
    group?: string
    model: Model
    keys?: string[]
    pairFor: (keys: [string, string]) => Model['comparison']['selectedPair']
  } = $props()
  const id = $props.id()
  const seasons = ['summer', 'winter'] as const
  let page = $state({ group: '', size: pageSize })
  let limit = $derived(page.group === group ? page.size : pageSize)
  let heading: HTMLHeadingElement
  function resize(size: number) {
    page = { group, size }
    if (size === pageSize) heading.focus()
  }
  let comparison = $derived(model.comparison)
  let comparable = $derived(new Set(comparison.comparableKeys))

  function daily(row: Row, season: Season) {
    const net = row[season]?.netAUD
    // The worker admits only complete recurring estimates to comparableKeys.
    if (net?.status !== 'indicative') throw Error('Missing daily cost for a comparable plan')
    return { season, value: Number(net.value), label: amount(net.value) }
  }
  let label = $derived(nameIndex(model))
  function name(key: string) {
    return label(model.versions[key]!)
  }
  let plans = $derived(
    (keys ?? comparison.matchingKeys)
      .filter((key) => comparable.has(key))
      .map((key) => {
        const row = model.versions[key]!
        return {
          key,
          name: name(key),
          current: row.saved.pin,
          days: seasons.map((season) => daily(row, season)),
        }
      }),
  )
  let scale = $derived(costScale(plans.flatMap((plan) => plan.days.map((day) => day.value))))
  let choice = $derived(seasonalChoice(comparison, name, pairFor))
</script>

<section aria-labelledby={id} style:--zero={scale.zero + '%'}>
  <div class="heading">
    <h2 {id} tabindex="-1" bind:this={heading}>Cost by season</h2>
    <div class="legend">
      <span><i class="summer"></i>Summer · Oct–Mar</span>
      <span><i class="winter"></i>Winter · Apr–Sep</span>
    </div>
  </div>
  <p class="basis">Average per day · Negative amounts are credits · Comparable plans only</p>
  <div class="origin" aria-hidden="true">
    <span style:left="var(--zero)">$0</span>
  </div>
  <ul>
    {#each plans.slice(0, limit) as plan (plan.key)}
      <li>
        <strong>
          {plan.name}{#if plan.current}<small>Current plan</small>{/if}
        </strong>
        {#each plan.days as day (day.season)}
          {let bar = $derived(scale.bar(day.value))}
          <div class="plot" aria-hidden="true">
            <i class={day.season} style:left={bar.left + '%'} style:width={bar.width + '%'}></i>
          </div>
          <span class="value">
            <span class="visually-hidden">
              {day.season === 'summer' ? 'Summer' : 'Winter'}
            </span>{day.label}
          </span>
        {/each}
      </li>
    {/each}
  </ul>
  <PlanPager total={plans.length} {limit} {resize} seasonal />
  {#if choice}
    <p class="choice" aria-live="polite" aria-atomic="true">
      <strong>{choice.year}</strong>
      {choice.seasons}
    </p>
  {/if}
</section>

<style>
  section {
    --summer-bar: #c77800;
    --winter-bar: #327cb0;
    --name: 13rem;
    --price: 6rem;
    --space: 1rem;
    margin-top: 1rem;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    background: var(--surface);
    padding: 1rem 1.25rem;
    line-height: 1.35;
  }
  .heading,
  .legend,
  .legend span {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.45rem;
  }
  .heading {
    justify-content: space-between;
  }
  h2 {
    font-size: 1.28rem;
    font-weight: 850;
    letter-spacing: -0.025em;
  }
  .legend {
    font-size: 0.875rem;
    font-weight: 750;
    column-gap: 1.2rem;
  }
  .legend span {
    flex-wrap: nowrap;
  }
  /* Repeat the top and bottom positions so colour isn't the only key. */
  .legend i {
    width: 1.12em;
    height: 0.39em;
    border-radius: 0.1em;
    flex: none;
  }
  .legend .summer {
    margin-bottom: 0.55em;
    box-shadow: 0 0.55em var(--rule);
  }
  .legend .winter {
    margin-top: 0.55em;
    box-shadow: 0 -0.55em var(--rule);
  }
  .summer {
    background: var(--summer-bar);
  }
  .winter {
    background: var(--winter-bar);
  }
  .basis,
  small,
  .origin {
    color: var(--secondary);
  }
  .basis {
    margin-top: 0.25rem;
    font-size: 0.9rem;
  }
  small {
    display: block;
    font-weight: 600;
  }
  .origin {
    margin: 0.5rem calc(var(--price) + var(--space)) 0 calc(var(--name) + var(--space));
    position: relative;
    height: 1.1rem;
  }
  .origin span {
    position: absolute;
    transform: translateX(-50%);
    font-size: 0.8rem;
    font-weight: 700;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: grid;
    grid-template-columns: var(--name) minmax(0, 1fr) var(--price);
    column-gap: var(--space);
    align-items: center;
    padding: 0.52rem 0;
  }
  li + li {
    border-top: 1px solid var(--rule);
  }
  strong {
    font-weight: 800;
  }
  li strong {
    grid-row: span 2;
  }
  .value {
    text-align: right;
    font-size: 0.94rem;
    font-weight: 750;
  }
  .plot {
    position: relative;
    background: var(--tint);
    height: 0.75rem;
    border-radius: 0.18rem;
  }
  .plot::after {
    content: '';
    position: absolute;
    inset: -0.35rem auto -0.35rem var(--zero);
    border-left: 1px solid var(--field-border);
  }
  .plot i {
    position: absolute;
    height: 100%;
    border-radius: 0.15rem;
  }
  .choice {
    background: #e4f2ea;
    padding: 0.75rem 0.95rem;
    border-radius: var(--field-radius);
    font-size: 0.94rem;
    margin-top: 0.55rem;
  }
  @container (max-width:55rem) {
    section {
      --name: 9rem;
      --space: 0.75rem;
    }
  }
  @container (max-width:35rem) {
    section {
      --name: 5rem;
      --price: 4.6rem;
      --space: 0.55rem;
      margin-top: 0.6rem;
      padding: 0.8rem;
      font-size: 0.88rem;
    }
    h2 {
      font-size: 1.1rem;
    }
    .legend,
    .basis {
      font-size: 0.8rem;
    }
    .legend {
      column-gap: 0.75rem;
    }
    .value,
    .choice {
      font-size: 0.86rem;
    }
    .choice {
      padding: 0.65rem;
    }
  }
  @container (max-width:24rem) {
    section {
      --space: 0.35rem;
    }
  }
  @container (max-width:19rem) {
    section {
      padding: 0.55rem;
      --name: 0rem;
    }
    li {
      grid-template-columns: minmax(0, 1fr) var(--price);
    }
    li strong {
      grid-row: auto;
      grid-column: 1/-1;
      margin-bottom: 0.3rem;
    }
    .origin {
      display: none;
    }
  }
</style>
