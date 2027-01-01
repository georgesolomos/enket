<script lang="ts">
  import { planIdLabel } from './plan-link.ts'
  import { friendlyName, retailerName } from './names.ts'
  import { tick, untrack } from 'svelte'
  import type { Listing } from '../../src/national/regions.ts'
  import { listingMatches } from './lookup.ts'
  import { catalogueTime } from './catalogue.ts'
  let {
    listings,
    distributor,
    reviewed,
    city,
  }: { listings: Listing[]; distributor: string; reviewed: number; city: string | undefined } =
    $props()
  let open = $state(untrack(() => !reviewed))
  let query = $state('')
  let page = $state(0)
  let previous: HTMLButtonElement
  let next: HTMLButtonElement
  const size = 25
  async function changePage(index: number) {
    page = index
    // At either end the button just used becomes disabled.
    await tick()
    if (current === 0) next.focus()
    else if (current === last) previous.focus()
  }
  let matches = $derived(listings.filter((r) => listingMatches(r, query)))
  let last = $derived(Math.max(0, Math.ceil(matches.length / size) - 1))
  let current = $derived(Math.min(last, page))
  let start = $derived(current * size)
</script>

<section aria-label="Unpriced listings">
  <p>
    {#if reviewed}
      We reviewed {reviewed}
      {reviewed === 1 ? 'offer' : 'offers'}. Unpriced plans could change your choice.
    {:else}
      No reviewed terms for this supply yet. You may still have a choice.
    {/if}
    {#if city && reviewed}Solar estimates assume {city} conditions.{/if}
  </p>
  <details bind:open>
    <summary>
      Check {listings.length} unpriced {listings.length === 1 ? 'listing' : 'listings'}
    </summary>
    <p>
      Confirm your address, network tariff, meter, and eligibility with the retailer. Embedded or
      isolated supplies may have different sellers.
      {#if city}Check local generation and export limits.{/if}
      {#if reviewed}These listings are outside the comparison, its filters, and the shortlist.{/if}
    </p>
    <label>
      Search by retailer, name, or plan ID
      <input
        class="entry-input"
        type="search"
        autocomplete="off"
        bind:value={query}
        oninput={() => (page = 0)}
      />
    </label>
    <nav aria-label="Listing pages">
      <button
        type="button"
        bind:this={previous}
        disabled={!current}
        onclick={() => changePage(current - 1)}
      >
        Previous
      </button>
      <span role="status">
        {matches.length
          ? start + 1 + '–' + Math.min(matches.length, start + size) + ' of ' + matches.length
          : 'No matches'}
      </span>
      <button
        type="button"
        bind:this={next}
        disabled={current === last}
        onclick={() => changePage(current + 1)}
      >
        Next
      </button>
    </nav>
    <ul>
      {#each matches.slice(start, start + size) as offer (offer)}
        <li>
          <strong>{friendlyName({ name: offer.name, distributor })}</strong>
          <span>
            {retailerName(offer.endpoint)} · {planIdLabel(offer.planId)} · {offer.offerType}
          </span>
          <span>
            {offer.controlledLoad ? 'Controlled load listed' : 'Check circuit'} · Updated {offer.lastUpdated}
          </span>
          <span>
            Collected {catalogueTime(offer.observedAt)}{offer.effectiveTo
              ? ' · Ends ' + catalogueTime(offer.effectiveTo)
              : ''}
          </span>
        </li>
      {/each}
    </ul>
  </details>
</section>

<style>
  section {
    background: var(--tint);
    border-radius: var(--radius);
    padding: 0.55rem 0.85rem 0.15rem;
    margin-bottom: 0.5rem;
    overflow-wrap: anywhere;
    font-size: 0.94rem;
  }
  summary,
  button {
    color: var(--green);
    font-weight: 800;
    cursor: pointer;
    padding-block: 0.7rem;
    min-height: 2.75rem;
  }
  button {
    min-width: 2.75rem;
  }
  button:disabled {
    opacity: 0.55;
    cursor: default;
  }
  label,
  span {
    display: block;
  }
  label {
    margin-top: 1rem;
    font-weight: 800;
  }
  input {
    display: block;
    max-width: 30rem;
    margin-top: 0.3rem;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
  }
  ul {
    padding: 0;
    list-style: none;
  }
  li {
    padding-block: 0.65rem;
    border-top: 1px solid var(--rule);
  }
</style>
