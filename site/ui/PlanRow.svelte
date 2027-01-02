<script lang="ts">
  import { offerTab } from './offer-tabs.ts'
  import { unpricedReasons } from './unpriced.ts'
  import { tariffLabel } from './names.ts'
  import type { Snippet } from 'svelte'
  import type { Model, Row } from '../model.ts'
  import { savingFor } from './savings.ts'
  import { restrictionReason } from './conditions.ts'
  import { supplyLabel } from './lookup.ts'
  import PlanCosts from './PlanCosts.svelte'
  import PlanStatus from './PlanStatus.svelte'
  import type { PriceBand } from './prices.ts'
  import ShortlistStar from './ShortlistStar.svelte'
  import Timeline from './Timeline.svelte'
  let {
    row,
    expanded = $bindable(),
    bands,
    period,
    usageFiltered,
    reference,
    starred,
    onstar,
    description,
    details,
  }: {
    row: Row
    expanded?: boolean | undefined
    bands: PriceBand[]
    period: 'winter' | 'june' | 'controlled'
    usageFiltered: boolean
    reference: Model['reference']
    starred: boolean
    onstar: () => void
    description: Snippet<[Row]>
    details: Snippet<[Row, () => void]>
  } = $props()
  const id = $props.id()
  let unpriced = $derived(offerTab(row) === 'Unpriced')
  let restricted = $derived(row.blocks.includes('restricted sign-up'))
  let trigger: HTMLButtonElement
  // Delegate pointer clicks to the existing disclosure without covering
  // the rate tooltips, preventing selection, or adding another tab stop.
  function toggleSummary(event: MouseEvent & { currentTarget: HTMLDivElement }) {
    if (event.defaultPrevented || !(event.target instanceof Element)) return
    if (event.target.closest('button, a, input, select, textarea, label, summary')) return
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed && selection.containsNode(event.currentTarget, true))
      return
    trigger.focus({ preventScroll: true })
    trigger.click()
  }

  function closeDetails() {
    expanded = false
    trigger.focus()
  }
</script>

<article aria-label={row.label} class={{ current: row.saved.pin }} data-plan={row.facts.key}>
  <div class="overview" role="presentation" onclick={toggleSummary}>
    <div class="identity">
      <ShortlistStar plan={row.label} bind:starred={() => starred, onstar} />
      <div class="title">
        <div class="heading">
          <h3>
            <button
              class="name"
              bind:this={trigger}
              type="button"
              aria-describedby={row.status === 'review-inactive' ? undefined : id + '-supply'}
              aria-expanded={!!expanded}
              aria-controls={id}
              onclick={() => (expanded = !expanded)}
            >
              <span>{row.label}</span><svg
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
          {#if row.status !== 'review-inactive'}
            <span class="supply" id={id + '-supply'}>Supply {supplyLabel(row.facts, true)}</span>
          {/if}
        </div>
        {#if restricted}
          <span class="restriction">{restrictionReason(row.facts)}</span>
        {/if}
        <PlanStatus
          {restricted}
          saved={{ ...row.saved, starred }}
          visible={row.visible}
          switching={row.switching}
          status={row.status}
        />
      </div>
    </div>
    <div class="hours">
      <Timeline {bands} showBuyGap tariff={usageFiltered ? undefined : tariffLabel(row.facts)} />
      <p>
        {@render description(row)}
        {#if unpriced && row.annualAUD.status === 'held'}
          {unpricedReasons(row.annualAUD.reasons)}
        {/if}
      </p>
    </div>
    {#if period === 'winter'}
      <PlanCosts
        summer={row.summer?.netAUD ?? null}
        winter={row.winter?.netAUD ?? null}
        annual={row.annualAUD}
        saving={reference?.status === 'indicative' ? savingFor(reference, row) : undefined}
        inTable
        hideReasons={unpriced}
      />
    {:else}
      <strong class="held">
        {period === 'controlled'
          ? 'Controlled load · whole-home cost unavailable'
          : 'Price disputed'}
      </strong>
    {/if}
  </div>
  <div class="detail" {id} hidden={!expanded}>
    {#if expanded}
      {@render details(row, closeDetails)}
    {/if}
  </div>
</article>

<style>
  .restriction {
    color: var(--check);
    font-size: 0.8125rem;
    font-weight: 700;
    overflow-wrap: anywhere;
  }
  article {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1/-1;
    border-top: 1px solid var(--rule);
  }
  .overview {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1/-1;
    align-items: center;
    cursor: pointer;
    padding: 0.8rem var(--inset);
  }
  .identity {
    display: flex;
    align-items: flex-start;
    gap: 0.25rem;
    margin-left: -0.55rem;
    margin-right: 0.625rem;
  }
  @media (hover: hover) {
    .overview:hover:not(:has(:global(.star:hover))) {
      background: color-mix(in srgb, var(--green) 4%, transparent);
    }
  }
  .title {
    min-width: 0;
  }
  /* Use the lower part of the 44 px target for the separate description.
     Two name lines and supply still fit the old two-line name height. */
  .heading {
    --supply-height: 0.8125rem;
    min-width: 0;
  }
  .heading:has(.supply) .name {
    line-height: 1.1;
    padding-bottom: var(--supply-height);
  }
  .supply {
    position: relative;
    display: block;
    margin-top: calc(-1 * var(--supply-height));
    line-height: var(--supply-height);
    font-size: 0.75rem;
    color: var(--secondary);
    font-weight: 700;
  }
  h3 {
    min-width: 0;
    font-size: 1.125rem;
  }
  .name {
    text-align: left;
    min-height: 2.75rem;
    max-width: 100%;
    border-radius: 0.4rem;
    position: relative;
  }
  /* Reserve space on the final line so the arrow stays beside the name. */
  .name span {
    padding-inline-end: 1.15rem;
  }
  .name svg {
    position: absolute;
    margin-inline-start: -0.85rem;
    width: 0.85rem;
    height: 0.85rem;
    margin-block-start: calc((1lh - 0.85rem) / 2);
  }
  .name[aria-expanded='true'] svg {
    transform: rotate(90deg);
  }
  .current {
    background: #eff7f1;
    box-shadow: inset 3px 0 var(--green);
  }
  .hours p:empty {
    display: none;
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
    margin: 0 var(--inset) 0.8rem;
    background: var(--tint);
    border-radius: 0.6rem;
    font-size: 0.9375rem;
  }

  @container (max-width:55rem) {
    .overview {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.3rem;
      padding: 0.16rem var(--inset) 0.62rem;
    }
    .identity,
    .title {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
    }
    .identity {
      margin-left: -0.42rem;
      margin-right: 0;
    }
    .name:focus-visible {
      outline-offset: 1px;
    }
    .title {
      flex: 1;
      justify-content: space-between;
      gap: 0.4rem;
    }
    .held {
      grid-column: 1;
      text-align: left;
    }
    h3 {
      font-size: 1.03rem;
    }
    .hours p {
      margin-left: 0;
      font-size: 0.8rem;
    }
  }
  /* With double text on a small phone, give the name the space left
     after the star's minimum touch target and its enlarged icon. */
  @container (max-width: 12rem) {
    .identity :global(.star) {
      min-width: max(44px, 1.4rem);
    }
    .title {
      row-gap: 0;
    }
  }
</style>
