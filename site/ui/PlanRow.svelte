<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Model, Row } from '../html.ts'
  import { savingFor } from './savings.ts'
  import PlanCosts from './PlanCosts.svelte'
  import PlanStatus from './PlanStatus.svelte'
  import type { PriceBand } from './prices.ts'
  import ShortlistStar from './ShortlistStar.svelte'
  import Timeline from './Timeline.svelte'
  let {
    row,
    bands,
    period,
    reference,
    starred,
    onstar,
    description,
    details,
  }: {
    row: Row
    bands: PriceBand[]
    period: 'winter' | 'june'
    reference: Model['reference']
    starred: boolean
    onstar: () => void
    description: Snippet<[Row]>
    details: Snippet<[Row]>
  } = $props()
  const id = $props.id()
  let expanded = $state(false)
  let trigger: HTMLButtonElement
  function closeDetails() {
    expanded = false
    trigger.focus()
  }
</script>

<article aria-label={row.label}>
  <div class="identity">
    <ShortlistStar plan={row.label} bind:starred={() => starred, onstar} />
    <div class="title">
      <h3>
        <button
          class="name"
          bind:this={trigger}
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onclick={() => (expanded = !expanded)}
        >
          {row.label}
          <svg
            viewBox="0 0 16 16"
            stroke="currentColor"
            stroke-width="2"
            fill="none"
            aria-hidden="true"
          >
            <path d="m5 2 6 6-6 6" />
          </svg>
        </button>
      </h3>
      <PlanStatus
        saved={{ ...row.saved, starred }}
        visible={row.visible}
        switching={row.switching}
        status={row.status}
      />
    </div>
  </div>
  <div class="hours">
    <Timeline {bands} />
    <p>{@render description(row)}</p>
  </div>
  {#if period === 'winter'}
    <PlanCosts
      summer={row.summer?.netAUD ?? null}
      winter={row.winter?.netAUD ?? null}
      annual={row.annualAUD}
      saving={reference?.status === 'indicative' ? savingFor(reference, row) : undefined}
      inTable
    />
  {:else}
    <strong class="held">Price disputed</strong>
  {/if}
  <div class="detail" {id} hidden={!expanded}>
    {#if expanded}
      {@render details(row)}
      <button
        type="button"
        class="close"
        aria-label={'Close details for ' + row.label}
        onclick={closeDetails}
      >
        Close details <span aria-hidden="true">↑</span>
      </button>
    {/if}
  </div>
</article>

<style>
  article {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1/-1;
    align-items: center;
    row-gap: 0.6rem;
    padding: 0.8rem var(--inset);
    border-top: 1px solid var(--rule);
  }
  .identity {
    display: flex;
    align-items: flex-start;
    gap: 0.25rem;
    margin-left: -0.55rem;
  }
  button {
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 0.4rem;
  }
  button:hover {
    background: var(--tint);
  }
  .title {
    min-width: 0;
  }
  h3 {
    font-size: 1.125rem;
  }
  .name {
    text-align: left;
    gap: 0.35rem;
    max-width: 100%;
  }
  .name svg {
    width: 0.85rem;
    flex: none;
  }
  .name[aria-expanded='true'] svg {
    transform: rotate(90deg);
  }
  .hours p {
    font-size: 0.875rem;
    color: var(--secondary);
    margin: 0.4rem 0 0 var(--track-label);
  }
  .held {
    grid-column: 3/-1;
    text-align: right;
    color: var(--check);
  }
  .detail {
    grid-column: 1/-1;
    min-width: 0;
    background: var(--tint);
    border-radius: 0.6rem;
    font-size: 0.9375rem;
  }
  .close {
    margin: 0 0.85rem 0 auto;
    padding-inline: 0.5rem;
    gap: 0.5rem;
    color: var(--green);
    font-size: 0.875rem;
    font-weight: 800;
  }
  .close:hover {
    text-decoration: underline;
  }
  @container (max-width:55rem) {
    article {
      display: flex;
      flex-wrap: wrap;
      column-gap: 0.5rem;
      row-gap: 0.3rem;
      padding: 0.45rem var(--inset) 0.65rem;
    }
    .identity {
      margin-right: auto;
    }
    .hours {
      order: 1;
      width: 100%;
    }
    .detail {
      order: 2;
      width: 100%;
    }
  }
  @container (23.5rem <= width <= 55rem) {
    article {
      display: grid;
      grid-template-columns: minmax(8rem, 1fr) auto;
      row-gap: 0.35rem;
    }
    .held {
      grid-column: 2;
    }
    .hours {
      grid-column: 1/-1;
    }
  }
  @container (max-width:25rem) {
    .hours p {
      margin-left: 0;
    }
    h3 {
      font-size: 0.9375rem;
      line-height: 1.2;
    }
    .identity {
      gap: 0;
    }
  }
</style>
