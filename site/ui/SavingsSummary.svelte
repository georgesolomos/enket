<script lang="ts">
  import type { savingsSummary } from './savings.ts'
  import RetailerCheck from './RetailerCheck.svelte'
  let { summary }: { summary: NonNullable<ReturnType<typeof savingsSummary>> } = $props()
  let saving = $derived(summary.saving)
</script>

<section aria-label="Estimated savings" aria-live="polite" aria-atomic="true">
  <div class="comparison">
    <div>
      <h2>{summary.plan} <span>vs {summary.source}</span></h2>
      {#if saving.kind === 'held'}
        <p class="held">Yearly saving unavailable</p>
        <p>{saving.text}</p>
      {:else}
        <p class={saving.kind}>{saving.text} {saving.kind === 'tie' ? 'for the year' : 'a year'}</p>
        {#if saving.close}
          <p>Close estimate · Less than {summary.threshold} apart before rounding.</p>
        {/if}
      {/if}
    </div>
    {#if saving.kind !== 'held'}
      <dl>
        <div>
          <dt>Summer total</dt>
          <dd>{saving.summer}</dd>
        </div>
        <div>
          <dt>Winter total</dt>
          <dd>{saving.winter}</dd>
        </div>
      </dl>
    {/if}
  </div>
  {#if saving.kind !== 'held'}
    {#if saving.reversal}
      <p>
        <strong>The cheaper plan changes with the season.</strong> The yearly figure assumes you stay
        on one plan all year.
      </p>
    {/if}
    {#if summary.effort}
      <p>This estimate assumes you {summary.effort} on the new plan.</p>
    {/if}
    {#if summary.saleCheck}
      <RetailerCheck message={'Can you earn the stored solar rate on ' + summary.saleCheck + '?'} />
    {/if}
  {/if}
</section>

<style>
  section {
    --routine-radius: 0;
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    overflow: clip;
    color: var(--secondary);
    font-size: 0.9375rem;
  }
  h2,
  dd,
  strong {
    color: var(--ink);
  }
  h2 {
    font-weight: 800;
    font-size: 1.0625rem;
  }
  span {
    font-weight: 600;
    color: var(--secondary);
  }
  .comparison {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem 1.25rem;
    justify-content: space-between;
    padding: 1rem 1.4rem;
  }
  .less,
  .more,
  .tie,
  .held {
    color: var(--ink);
    font-weight: 850;
    font-size: 1.5rem;
    letter-spacing: -0.025em;
    line-height: 1.25;
    margin-top: 0.1rem;
  }
  .less {
    color: var(--sell);
  }
  .more,
  .held {
    color: var(--check);
  }
  .held {
    font-size: 1.2rem;
  }
  dl {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.75rem;
  }
  dt {
    font-size: 0.8125rem;
    font-weight: 650;
  }
  dd {
    font-weight: 800;
    font-size: 1.0625rem;
  }
  section > p {
    margin: 0 1.4rem;
    padding-bottom: 0.75rem;
  }
  .comparison + p {
    border-top: 1px solid var(--rule);
    padding-top: 0.75rem;
  }

  @container (max-width:40rem) {
    section {
      font-size: 0.875rem;
    }
    .comparison {
      padding: 0.875rem;
    }
    section > p {
      margin-inline: 0.875rem;
    }
    dl {
      gap: 0.35rem 1rem;
      flex: 1 1 100%;
    }
    dl div {
      flex: 1 1 7rem;
    }
    dd {
      font-size: 1rem;
    }
    .less,
    .more,
    .tie {
      font-size: 1.35rem;
    }
  }
</style>
