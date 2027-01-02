<script lang="ts">
  import { planIdLabel } from './plan-link.ts'
  import { availability, catalogueLabel, scope } from '../catalogue.ts'
  import type { Response } from '../../src/national/worker.ts'
  import { nameIndex } from './savings.ts'
  import { versionDates } from './lookup.ts'
  import HowItWorks from './HowItWorks.svelte'
  import ActionButton from './ActionButton.svelte'
  import { catalogueAge, catalogueTime, sourceStatus } from './catalogue.ts'

  let {
    response,
    offline,
    busy,
    showRetry = true,
    onretry,
  }: {
    response: Response
    offline: boolean
    busy: boolean
    showRetry?: boolean
    onretry: () => void
  } = $props()
  const description = $props.id()
  let notice: HTMLElement
  export function focusNotice() {
    notice.focus({ preventScroll: true })
  }
  let freshness = $derived(response.freshness)
  let age = $derived(catalogueAge(freshness.ageMs))
  let label = $derived(response.result && nameIndex(response.result.comparison))
  let rows = $derived(Object.values(response.result?.comparison.versions ?? {}))
  let dates = $derived(versionDates(rows, response.result?.comparison.assumptions.zone ?? null))
  let sources = $derived(response.result?.sources)
  let checkSources = $derived(rows.some((row) => sources?.[row.facts.key]?.stale !== false))
  let warning = $derived(offline || checkSources)
</script>

<aside
  bind:this={notice}
  tabindex="-1"
  class={{ warning }}
  aria-label="Plan catalogue"
  aria-describedby={description}
>
  <div class="evidence">
    <div id={description}>
      {#if offline}<strong>We couldn’t update the plans</strong>{/if}
      <strong>{catalogueLabel}</strong>
      <span class="age">
        {freshness.ageMs === null ? 'Catalogue age unknown' : 'Catalogue is ' + age.toLowerCase()}
      </span>
      <span>{availability}</span>
      {#if offline}
        <p>
          You can still compare offline. Check rates and availability with the retailer before
          switching.
        </p>
      {:else if checkSources}
        <p>Some rates need checking. See the plan sources below before switching.</p>
      {/if}
    </div>
    <details>
      <summary>Catalogue details</summary>
      <p>Edition {response.sequence} · Generated {catalogueTime(freshness.generatedAt)}</p>
      <p>Rates and availability can change. Confirm them with the retailer before switching.</p>
      {#if response.result && typeof response.result.comparison.coverage === 'object'}
        {let local = $derived(response.result.comparison.coverage)}
        <p>
          Before filters and across circuits, {local.listed} offers listed here, {local.reviewed} reviewed,
          and {local.priced} with annual estimates. Priced offers can still be restricted.
        </p>
      {/if}
      <p>{scope}</p>
      <p>
        {response.coverage.networks} network files · {response.coverage.postcodes} postcodes in the index
      </p>
      <p>{response.attribution.join(' · ')}</p>
      <h2>Plan sources</h2>
      <dl>
        {#each rows as row (row.facts.key)}
          <div>
            <dt>
              {label ? label(row) : row.label}
              <small>{planIdLabel(row.facts.planId)} · {dates.get(row.facts.key)}</small>
            </dt>
            <dd>{sourceStatus(sources?.[row.facts.key])}</dd>
          </div>
        {/each}
      </dl>
    </details>
  </div>
  {#if offline && showRetry}
    <ActionButton
      variant="secondary"
      label={busy ? 'Trying again…' : 'Try again'}
      disabled={busy}
      onclick={onretry}
    />
  {/if}
  <HowItWorks generatedAt={freshness.generatedAt} />
</aside>

<style>
  aside {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem 1rem;
    align-items: center;
    margin-bottom: 0.65rem;
    font-size: 0.88rem;
    color: var(--secondary);
  }
  .evidence {
    flex: 1 1 24rem;
    min-width: 0;
  }
  .warning {
    border-left: 4px solid var(--sun);
    border-radius: 0 0.45rem 0.45rem 0;
    background: #fff7e3;
    padding: 0.72rem 1rem;
    margin-bottom: 0.9rem;
    color: var(--ink);
    font-size: 0.94rem;
  }
  strong {
    display: inline-block;
    margin-right: 0.6rem;
    font-size: 0.9rem;
    font-weight: 850;
  }
  .age {
    margin-right: 0.6rem;
    display: inline-block;
    max-width: 100%;
  }
  aside:not(.warning) .evidence {
    display: flex;
    align-items: baseline;
    gap: 0.2rem 0.9rem;
    flex-wrap: wrap;
  }
  details[open] {
    flex-basis: 100%;
  }
  summary {
    font-weight: 750;
    font-size: 0.88rem;
    color: var(--green);
    width: fit-content;
    max-width: 100%;
    min-height: 2.75rem;
    align-content: center;
  }
  h2 {
    font-size: 1rem;
    margin-block: 0.55rem 0.25rem;
  }
  dl {
    max-width: 34rem;
  }
  dl div {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.1rem 0.75rem;
    border-top: 1px solid var(--rule);
    min-height: 2.75rem;
    align-content: center;
  }
  dt small {
    display: block;
    font-weight: 600;
  }
  dt {
    overflow-wrap: anywhere;
    font-weight: 750;
  }
  @container (max-width:34rem) {
    .warning {
      padding: 0.7rem 0.8rem;
      font-size: 0.9rem;
    }
    .warning :global(.action) {
      width: 100%;
    }
  }
</style>
