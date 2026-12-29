<script lang="ts">
  import type { Snippet } from 'svelte'
  import { amount, type Row } from '../html.ts'
  import { daily } from '../words.ts'
  import type { PriceBand } from './prices.ts'
  import Timeline from './Timeline.svelte'
  let {
    row,
    bands,
    period,
    starred,
    onstar,
    description,
    details,
  }: {
    row: Row
    bands: PriceBand[]
    period: 'winter' | 'june'
    starred: boolean
    onstar: () => void
    description: Snippet<[Row]>
    details: Snippet<[Row]>
  } = $props()
  const id = $props.id()
  let expanded = $state(false)
</script>

<article aria-label={row.label}>
  <div class="identity">
    <button
      class="star"
      type="button"
      aria-pressed={starred}
      aria-label={'Shortlist ' + row.label}
      onclick={onstar}
    >
      <svg
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m12 2 3.1 6.4 7 1-5 5 1.1 7-6.2-3.3L5.8 21.4l1.1-7-5-5 7-1z" />
      </svg>
    </button>
    <h3>
      <button
        class="name"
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
  </div>
  <div class="hours">
    <Timeline {bands} />
    <p>{@render description(row)}</p>
  </div>
  {#if period === 'winter'}
    <dl>
      <div>
        <dt>Summer/day</dt>
        <dd>{row.summer ? daily(row.summer) : 'Unavailable'}</dd>
      </div>
      <div>
        <dt>Winter/day</dt>
        <dd>{row.winter ? daily(row.winter) : 'Unavailable'}</dd>
      </div>
      <div>
        <dt>Per year</dt>
        <dd>
          {row.annualAUD.status === 'indicative' ? amount(row.annualAUD.value) : 'Unavailable'}
        </dd>
      </div>
    </dl>
  {:else}
    <strong class="held">Price disputed</strong>
  {/if}
  <div class="detail" {id} hidden={!expanded}>{@render details(row)}</div>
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
    align-items: center;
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
  .star {
    min-width: 2.75rem;
    color: var(--secondary);
  }
  .star svg {
    width: 1.35rem;
    fill: none;
  }
  .star[aria-pressed='true'] svg {
    fill: var(--sun);
    color: var(--check);
  }
  h3 {
    font-size: 1.125rem;
    min-width: 0;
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
  dl {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 3/-1;
    text-align: right;
  }
  dd {
    font-weight: 700;
    font-size: 1.0625rem;
  }
  dt {
    font-size: 0.75rem;
    color: var(--secondary);
    font-weight: 600;
  }
  .held {
    grid-column: 3/-1;
    text-align: right;
    color: var(--check);
  }
  .detail {
    grid-column: 1/-1;
    padding: 1rem;
    background: var(--tint);
    border-radius: 0.6rem;
    font-size: 0.9375rem;
  }
  @container (min-width:55.001rem) {
    dt {
      position: absolute;
      clip-path: inset(50%);
      height: 1px;
      width: 1px;
      overflow: hidden;
    }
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
    dl {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
      margin-left: auto;
    }
    .hours {
      order: 1;
      width: 100%;
    }
    .detail {
      order: 2;
      width: 100%;
    }
    dd {
      font-size: 0.9375rem;
    }
  }
  @container (23.5rem <= width <= 55rem) {
    article {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      row-gap: 0.35rem;
    }
    dl,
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
    dl {
      gap: 0.4rem;
    }
    dt {
      font-size: 0.7rem;
    }
    .identity {
      gap: 0;
    }
  }
</style>
