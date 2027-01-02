<script lang="ts">
  import { realPlans } from '../catalogue.ts'
  import { energyMadeEasy, retailerPage } from './plan-link.ts'

  let {
    planId,
    postcode,
    comparison = false,
  }: { planId: string; postcode: string; comparison?: boolean } = $props()
  let retailer = $derived(retailerPage(planId))
  let href = $derived(realPlans && (retailer ?? energyMadeEasy(planId, postcode)))
</script>

{#if href}
  <div class={['source', { comparison }]}>
    <a {href} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">
      {retailer ? 'View Battery Rewards on AGL' : 'View on Energy Made Easy'}
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path d="M8 4H4v12h12v-4M10 3h7v7M17 3l-9 9" />
      </svg>
    </a>
    {#if retailer}
      <span>
        Enket has no public listing for this plan. Ask AGL for the Basic Plan Information Document
        or Victorian Energy Fact Sheet.
      </span>
    {/if}
  </div>
{:else if comparison}
  No link available
{/if}

<style>
  .source {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    padding: 1rem 1rem 0;
    color: var(--secondary);
    font-size: 0.875rem;
  }
  .comparison {
    padding: 0;
  }
  a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0.55rem 1rem;
    background: var(--green);
    color: white;
    border-radius: 0.6rem;
    font-size: 1rem;
    font-weight: 800;
    text-decoration: none;
    line-height: 1.25;
  }
  a:hover,
  a:focus-visible {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  svg {
    flex: none;
    width: 1.1em;
  }
</style>
