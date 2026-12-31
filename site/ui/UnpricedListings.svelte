<script lang="ts">
  import { untrack } from 'svelte'
  import type { Listing } from '../../src/national/regions.ts'
  import { catalogueTime } from './catalogue.ts'
  let {
    listings,
    reviewed,
    city,
  }: { listings: Listing[]; reviewed: number; city: string | undefined } = $props()
  let open = $state(untrack(() => !reviewed))
  let query = $state('')
  let page = $state(0)
  const size = 25
  let matches = $derived(
    listings.filter((r) =>
      [r.endpoint, r.planId, r.name].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
    ),
  )
  let last = $derived(Math.max(0, Math.ceil(matches.length / size) - 1))
  let current = $derived(Math.min(last, page))
  let start = $derived(current * size)
</script>

<section aria-label="Unpriced listings">
  <p>
    {#if reviewed}
      Only {reviewed}
      {reviewed === 1 ? 'offer has' : 'offers have'} reviewed terms here. Unpriced offers could change
      your choice.
    {:else}
      No reviewed terms for this supply yet. You may still have a choice.
    {/if}
    {#if city}Solar output uses the {city} example. Check local generation and export limits.{/if}
    Confirm your address, network tariff, meter, and eligibility with the retailer. Embedded or isolated
    supplies may have different sellers.
  </p>
  <details bind:open>
    <summary>
      Check {listings.length} unpriced {listings.length === 1 ? 'listing' : 'listings'}
    </summary>
    <p>
      Prices and access are unverified. These listings stay separate from the comparison, its
      filters, and the shortlist.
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
      <button type="button" disabled={!current} onclick={() => (page = current - 1)}>
        Previous
      </button>
      <span role="status">
        {matches.length
          ? start + 1 + '–' + Math.min(matches.length, start + size) + ' of ' + matches.length
          : 'No matches'}
      </span>
      <button type="button" disabled={current === last} onclick={() => (page = current + 1)}>
        Next
      </button>
    </nav>
    <ul>
      {#each matches.slice(start, start + size) as offer}
        <li>
          <strong>{offer.name}</strong>
          <span>{offer.endpoint} · {offer.planId} · {offer.offerType}</span>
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
    padding: 1rem;
    margin-bottom: 1rem;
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
