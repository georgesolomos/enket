<script lang="ts">
  import ActionButton from './ActionButton.svelte'
  import type { CoverageGap } from './supply.ts'

  let {
    postcode,
    gap,
    caption,
    onchangehome,
  }: {
    postcode: string
    gap: CoverageGap
    caption?: string
    onchangehome: () => void
  } = $props()
  let heading: HTMLHeadingElement

  export function focusHeading() {
    heading.focus({ preventScroll: true })
  }
</script>

<div class="coverage">
  <div class="where">
    <span>Postcode {postcode}</span>
    {#if caption}<span class="caption">{caption}</span>{/if}
  </div>
  <h1 bind:this={heading} tabindex="-1">
    {gap.status === 'unsupported'
      ? 'Enket doesn’t cover this postcode'
      : 'No reviewed plans for this network'}
  </h1>
  {#if gap.status === 'unsupported'}
    <p>Retailers may still offer plans at your address.</p>
  {:else}
    <p>
      Enket lists <strong>{gap.distributor}</strong> for {postcode}. Your retailer may have plans
      that aren’t in our catalogue.
    </p>
  {/if}
  <div class="check">
    <h2>What to check</h2>
    {#if gap.status === 'unsupported'}
      <p>
        Check the postcode for the supply address on your bill. If it’s {postcode}, ask your
        retailer about plans and rates for your home.
      </p>
    {:else}
      <p>
        Check the distributor on your bill. If the network is right, ask your retailer which plans
        and rates apply to your home.
      </p>
    {/if}
  </div>
  <ActionButton label="Change home" onclick={onchangehome} />
</div>

<style>
  .coverage {
    color: var(--secondary);
    text-wrap: pretty;
  }
  .where {
    min-height: 2.6rem;
    color: var(--ink);
    font-weight: 750;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.4rem;
    flex-wrap: wrap;
    padding-bottom: 0.68rem;
    border-bottom: 1px solid var(--rule);
    margin-bottom: 1.35rem;
  }
  .caption {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--secondary);
  }
  h1 {
    color: var(--ink);
    font-size: 1.72rem;
    letter-spacing: -0.036em;
    line-height: 1.14;
    font-weight: 850;
    text-wrap: balance;
    margin-bottom: 0.72rem;
  }
  h2,
  strong {
    font-size: inherit;
    font-weight: 800;
    color: var(--ink);
  }
  .check {
    background: var(--page);
    border-left: 4px solid var(--sun);
    padding: 0.85rem 1rem;
    margin-block: 1.25rem 1.45rem;
    font-size: 0.98rem;
  }
  h2 {
    margin-bottom: 0.2rem;
  }
  .coverage :global(.primary) {
    width: 100%;
  }
  @container (max-width:52rem) {
    h1 {
      font-size: 1.55rem;
    }
    .where {
      margin-bottom: 1.1rem;
    }
    .check {
      margin-block: 1rem 1.2rem;
    }
  }
</style>
