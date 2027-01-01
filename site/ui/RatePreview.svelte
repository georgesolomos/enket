<script lang="ts">
  import { amount } from '../format.ts'
  import { preview, week, type HouseholdRates } from './household.ts'
  import type { dayChoices } from './bill-input.ts'
  import Timeline from './Timeline.svelte'
  import TimeAxis from './TimeAxis.svelte'
  import { describePrice } from './prices.ts'
  import SegmentedSelector from './SegmentedSelector.svelte'
  const id = $props.id()
  let {
    bill,
    solar,
    zone,
    choices,
    pending,
  }: {
    bill: HouseholdRates | undefined
    solar: boolean
    zone: string
    choices: ReturnType<typeof dayChoices>
    pending: boolean
  } = $props()
  let weekday = $state(2)
  const groups = { weekday: 2, weekend: 5 }
  let group = $state<keyof typeof groups>('weekday')
  let day = $derived(choices === 'groups' ? groups[group] : weekday)
  let bands = $derived(bill ? preview(bill, solar, day, zone) : [])
</script>

<aside aria-label="Your electricity rates">
  <h3>Your electricity rates</h3>
  {#if choices === 'week'}
    <label>
      Preview local day<select class="entry-input" bind:value={weekday}>
        {#each week as name, i}<option value={i}>{name}</option>{/each}
      </select>
    </label>
  {:else if choices === 'groups'}
    <SegmentedSelector
      compact
      name={id}
      label="Preview local day"
      options={[
        ['weekday', 'Weekday'],
        ['weekend', 'Weekend'],
      ]}
      bind:value={group}
    />
  {/if}
  {#if bill}
    <div class="clock"><TimeAxis /><Timeline {bands} /></div>
    {#if pending}<p class="notice">Preview excludes the unfinished period.</p>{/if}
    <!-- Opening the full breakdown releases the sticky card on phones.
         Keep its heading in view even after scrolling down to Sell. -->
    <details
      ontoggle={(event) => {
        if (event.currentTarget.open)
          event.currentTarget.querySelector('summary')?.scrollIntoView({ block: 'nearest' })
      }}
    >
      <summary>Hours and rates</summary>
      {#each bands as band}
        <p><b>{band.track === 'buy' ? 'Buy' : 'Sell'}</b> · {describePrice(band)}</p>
      {/each}
    </details>
    <p class="supply">Daily supply <strong>{amount(bill.supplyAUD)}</strong></p>
    {#if bands.some((band) => band.boost)}<p>* Higher credit for direct solar only.</p>{/if}
  {:else}
    <p class="empty">Enter a plan name, daily supply, and valid rates to preview your day.</p>
  {/if}
</aside>

<style>
  aside {
    min-width: 0;
    container-type: inline-size;
    background: var(--page);
    padding: 1.25rem;
    border-radius: var(--radius);
    border: 1px solid var(--rule);
    align-self: start;
    font-size: 0.875rem;
    position: sticky;
    top: 0;
    z-index: 2;
    max-height: 65dvh;
    overflow: auto;
  }
  h3 {
    font-size: 1.1rem;
    margin-bottom: 0.65rem;
    font-weight: 850;
  }
  .clock {
    margin: 1rem 0 0.35rem;
  }
  label {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    flex-wrap: wrap;
    font-weight: 800;
  }
  select {
    flex: 1 1 max-content;
  }
  summary {
    min-height: 2.75rem;
    line-height: 1.4;
    align-content: center;
    font-weight: 800;
    color: var(--green);
  }
  details p {
    margin-bottom: 0.45rem;
  }
  p {
    color: var(--secondary);
  }
  .supply {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.5rem;
    flex-wrap: wrap;
    border-top: 1px solid var(--rule);
    padding: 0.8rem 0 0.35rem;
  }
  strong {
    font-size: 1rem;
    color: var(--ink);
  }
  .notice {
    font-weight: 700;
    color: var(--check);
  }
  @container editor (width < 48rem) {
    aside {
      grid-row: 1;
      padding: 0.5rem 0.65rem;
      /* Mask the scrolling fields around the rounded top corners. */
      box-shadow: 0 -0.45rem 0 0.4rem var(--surface);
      top: -0.4rem;
      max-height: none;
      overflow: visible;
    }
    aside:has(details[open]),
    aside:has(.empty) {
      position: static;
    }
    h3,
    .supply {
      display: none;
    }
    .clock {
      margin: 0.3rem 0 0;
    }
    aside {
      font-size: 0.8125rem;
    }
    select {
      padding-block: 0.2rem;
    }
    @media (max-height: 40rem) {
      aside {
        position: static;
      }
    }
  }
  @container (width < 16rem) {
    aside {
      position: static;
    }
  }
  @container (width < 10rem) {
    aside,
    select.entry-input {
      padding-inline: 0.25rem;
    }
  }
</style>
