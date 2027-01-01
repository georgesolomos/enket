<script lang="ts">
  import { friendlyName, retailerName } from './names.ts'
  import type { Snippet } from 'svelte'
  import type { Row } from '../model.ts'
  import { words, conditions, energy, amount } from '../format.ts'
  import type { PriceBand } from './prices.ts'
  import ChargingInstructions from './ChargingInstructions.svelte'
  import RetailerCheck from './RetailerCheck.svelte'
  import { winterCharging } from './charging.ts'
  import {
    participation,
    detailNotes,
    planDate,
    type DetailHome,
    type PlanGuide,
  } from './details.ts'
  import { capitalise } from './conditions.ts'
  import ConditionList from './ConditionList.svelte'
  import EstimateAssumptions from './EstimateAssumptions.svelte'
  import CostDisplay from './CostDisplay.svelte'
  import DailyBreakdown from './DailyBreakdown.svelte'
  import PlanRates from './PlanRates.svelte'

  let {
    row,
    bands,
    guide,
    home,
    controlled = false,
    onclose,
    advice,
    comparison,
  }: {
    row: Row
    bands: PriceBand[]
    guide: PlanGuide
    home: DetailHome
    controlled?: boolean
    onclose?: () => void
    advice?: { check?: string | undefined; note?: string | undefined } | undefined
    comparison?: Snippet
  } = $props()
  const id = $props.id()
  let more = $state<'plan' | 'costs' | null>(null)
  let facts = $derived(row.facts)
  let info = $derived(detailNotes(row, home))
  let connections = $derived(
    row.checks.filter(
      (check) =>
        (home.battery && check === 'battery-access') ||
        (home.solar && check === 'export-agreement'),
    ),
  )
  let charging = $derived(!controlled && winterCharging(row, home))
  let canCalculate = $derived(
    !controlled && facts.kind === 'recurring' && !!row.summer && !!row.winter,
  )
  let showingMore = $derived(more === 'plan' || (more === 'costs' && canCalculate))
</script>

{#snippet entry(label: string, value: string)}
  <div>
    <dt>{label}</dt>
    <dd>{value}</dd>
  </div>
{/snippet}

{#snippet close()}
  {#if onclose}
    <button
      class="close"
      type="button"
      aria-label={'Close details for ' + row.label}
      onclick={onclose}
    >
      Close <span aria-hidden="true">↑</span>
    </button>
  {/if}
{/snippet}

<section aria-label={'Details for ' + row.label}>
  {#if charging || advice}
    <div class="guidance">
      {#if charging}<ChargingInstructions {...charging} />{/if}
      {#if advice?.check}<RetailerCheck message={advice.check} />{/if}
      {#if advice?.note}<p>{advice.note}</p>{/if}
    </div>
  {/if}
  <div class="columns">
    <div class="guide">
      {#if info.terms.length}
        <h4>What to check</h4>
        <ConditionList items={info.terms} label="What to check" />
      {/if}
      <h4>Plan features</h4>
      <dl aria-label="Plan features">
        {#if guide.feature}{@render entry('Main offer', guide.feature)}{/if}
        {#if guide.condition}{@render entry('Key condition', guide.condition)}{/if}
        {#if facts.requires.length}{@render entry(
            'Requires',
            capitalise(conditions(facts.requires)),
          )}{/if}

        {@render entry('Virtual power plant', participation(facts.vpp))}
        {@render entry('Retailer control', participation(facts.retailerControl))}
        {#if facts.controlledLoad}
          {#if row.summer?.circuit}
            {@render entry(
              'Separate circuit',
              'Listed circuit ' +
                (row.summer.circuit.index + 1) +
                ' · half of midnight–4 am use. Confirm the circuit and hours.',
            )}
          {:else}
            {@render entry('Separate circuit', 'Excluded from estimate')}
          {/if}
        {/if}
        {#if facts.enrolment === 'closed'}{@render entry('Enrolment', 'Closed to new customers')}
        {:else if facts.enrolment === 'disputed'}{@render entry('Enrolment', 'Unconfirmed')}{/if}
        {#if row.ownerConflicts.length}{@render entry(
            'You declined',
            conditions(row.ownerConflicts),
          )}{/if}
        {#if row.exclusions.length}{@render entry('Equipment', 'Requirements not met')}{/if}
      </dl>

      {#if controlled || guide.household.length || row.annualAUD.status === 'held'}
        <h4>For this home</h4>
        {#if controlled}
          <p>Whole-home estimates are unavailable with a controlled load.</p>
        {:else}
          <dl aria-label="For this home">
            {#each guide.household as item (item.label)}
              {@render entry(item.label, item.value)}
            {/each}
            {#if row.annualAUD.status === 'held'}
              <div class="held">
                <dt>Yearly cost</dt>
                <dd>Unavailable · {words(row.annualAUD.reasons)}</dd>
              </div>
              {#if row.usageOnlyAUD !== undefined && !row.blocks.length}
                <div>
                  <dt>Electricity bought only</dt>
                  <dd>
                    {amount(row.usageOnlyAUD)}/year including GST. Excludes supply, other charges,
                    discounts, and credits.
                  </dd>
                </div>
              {/if}
            {/if}
          </dl>
        {/if}
      {/if}
      <EstimateAssumptions items={info.assumptions} />
      {#if guide.question}
        <div class="ask">
          <h5>Ask the retailer</h5>
          {guide.question}
        </div>
      {/if}
    </div>
    <PlanRates {row} {bands} {home} />
  </div>
  <div class="tools">
    <button
      type="button"
      aria-expanded={more === 'plan'}
      aria-controls={id + '-plan'}
      onclick={() => (more = more === 'plan' ? null : 'plan')}
    >
      Plan info
    </button>
    {#if canCalculate}
      <button
        type="button"
        aria-expanded={more === 'costs'}
        aria-controls={id + '-costs'}
        onclick={() => (more = more === 'costs' ? null : 'costs')}
      >
        Calculations
      </button>
    {/if}
    {#if !showingMore}{@render close()}{/if}
  </div>
  <div id={id + '-plan'} hidden={more !== 'plan'} class="identity">
    <dl aria-label="Plan information">
      {@render entry('Plan ID', facts.planId)}
      {@render entry('Retailer', retailerName(facts.endpoint))}
      {#if friendlyName(facts) !== facts.name}{@render entry('Listed name', facts.name)}{/if}
      {@render entry('Network', facts.distributor)}
      {@render entry(
        'Supply',
        facts.controlledLoad ? 'Separate controlled load' : 'General supply only',
      )}
      {@render entry('From', planDate(facts.effectiveFrom, home.zone))}
      {#if facts.effectiveTo}{@render entry('Until', planDate(facts.effectiveTo, home.zone))}{/if}
      {@render entry('Reviewed', planDate(facts.reviewedAt, home.zone))}
      {#if connections.length}{@render entry('Permissions needed', conditions(connections))}{/if}
    </dl>
  </div>
  {#if !controlled && facts.kind === 'recurring' && row.summer && row.winter}
    <div id={id + '-costs'} hidden={more !== 'costs'} class="calculation">
      {#if guide.routines}
        <h4>Yearly estimates on {row.label}</h4>
        <dl class="routines" aria-label="Yearly estimates">
          {#each guide.routines as option, i (option.action)}
            <div>
              <dt>
                {option.routine}{i === 0 ? ' · selected' : ''} · {option.action}
              </dt>
              <dd>{option.value} {option.kind}</dd>
            </div>
          {/each}
        </dl>
      {/if}
      {#if more === 'costs'}{@render comparison?.()}{/if}
      <DailyBreakdown {facts} summer={row.summer} winter={row.winter} {home} />
      <div class="basis">
        {#if !guide.routines}<CostDisplay estimate={row.annualAUD} period="annual" />{/if}
        <div>
          {#if row.period}<p>Year from {row.period.from} to {row.period.through}.</p>{/if}
          {#if row.annualAUD.status === 'indicative'}
            <p>We use the listed rates for the whole year. Prices can change.</p>
            {#if Number(row.annualAUD.value) < 0}
              <p>Ask if excess credit carries over or qualifies for a refund.</p>
            {/if}
          {/if}
          {#if home.battery}<p>
              We keep {energy(home.reserveKWh)} in reserve. Battery charging and discharge are each {home.efficiencyEachWay *
                100}% efficient.
            </p>{/if}
          {#if home.solar || home.battery}<p>
              Inverter · {home.inverterKW} kW{#if home.solar}. Grid export limit · {home.exportLimitKW}
                kW{/if}.
            </p>{/if}
          {#if home.importLimitKW === undefined}
            <p>
              No whole-home import limit is set.{#if home.battery}
                The battery, inverter, and plan limits still apply.{/if}
            </p>
          {:else}
            <p>Whole-home import limit · {home.importLimitKW} kW.</p>
          {/if}
        </div>
      </div>
    </div>
  {/if}
  {#if showingMore}{@render close()}{/if}
</section>

<style>
  section {
    background: var(--tint);
    border-radius: 0.625rem;
    padding: 0 1.15rem;
    container-type: inline-size;
    font-size: 0.9rem;
    line-height: 1.4;
  }
  .guidance p {
    padding: 0.45rem 1rem;
    font-weight: 650;
  }
  .guidance {
    --routine-radius: 0px;
    margin-inline: -1.15rem;
    border-radius: 0.625rem 0.625rem 0 0;
    overflow: clip;
  }
  .columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
    gap: 1.5rem;
    padding-block: 0.95rem;
  }
  .guide {
    border-right: 1px solid var(--rule);
    padding-right: 1.5rem;
  }
  h4,
  h5 {
    margin: 0;
    font-weight: 850;
  }
  h4 {
    font-size: 1rem;
    color: var(--green);
  }
  dl {
    margin-top: 0.3rem;
  }
  dl + h4 {
    border-top: 1px solid var(--rule);
    padding-top: 0.65rem;
    margin-top: 0.55rem;
  }
  dl > div {
    display: grid;
    grid-template-columns: min(36%, 9.25rem) 1fr;
    column-gap: 0.65rem;
    padding-block: 0.16rem;
  }
  dt {
    font-weight: 600;
    color: var(--secondary);
  }
  dd {
    grid-column: 2;
    font-weight: 700;
  }
  .held dd,
  .ask h5 {
    color: var(--check);
  }
  .ask {
    margin-top: 0.75rem;
    border-left: 3px solid var(--sun);
    padding-left: 0.7rem;
  }
  h5 {
    font-size: inherit;
  }
  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: 0 1.35rem;
    border-top: 1px solid var(--rule);
  }
  button {
    display: flex;
    align-items: center;
    text-align: left;
    gap: 0.45rem;
    font-size: 0.875rem;
    font-weight: 800;
    color: var(--green);
    min-height: 2.75rem;
    border-radius: 0.25rem;
  }
  button:hover {
    text-decoration: underline;
  }
  button[aria-expanded]::before {
    content: '';
    width: 0.4rem;
    height: 0.4rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
    margin: -0.15rem 0.2rem 0;
    flex: none;
  }
  button[aria-expanded='true']::before {
    transform: rotate(225deg);
    margin-top: 0.25rem;
  }
  .close {
    margin-left: auto;
  }
  .identity,
  .calculation {
    padding-block: 0.8rem;
    border-top: 1px solid var(--rule);
  }
  .identity dl {
    margin: 0;
  }
  .guide dd {
    text-wrap: pretty;
  }
  .routines {
    margin-bottom: 0.9rem;
  }
  .routines div {
    grid-template-columns: minmax(0, 22rem) auto;
    justify-content: start;
  }
  .basis {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem 1.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--rule);
    margin-top: 0.8rem;
  }
  .basis > div {
    flex: 1 1 24rem;
  }
  .basis p {
    margin: 0;
    font-size: 0.84rem;
  }
  @container (max-width:48rem) {
    .columns {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.8rem;
    }
    .guide {
      border-right: 0;
      padding-right: 0;
      border-bottom: 1px solid var(--rule);
      padding-bottom: 0.75rem;
    }
  }
  @container (max-width:35rem) {
    .columns {
      padding-block: 0.65rem;
      gap: 0.5rem;
    }
    dl > div {
      padding-block: 0.1rem;
    }
    .guide {
      padding-bottom: 0.5rem;
    }
    .guidance {
      margin-inline: -0.75rem;
    }
    section {
      padding-inline: 0.75rem;
      font-size: 0.875rem;
    }
    .tools {
      gap: 0 0.7rem;
    }
    button {
      font-size: 0.8125rem;
      gap: 0.3rem;
    }
    .routines div {
      grid-template-columns: 1fr;
    }
    .routines dd {
      grid-column: 1;
    }
  }
  @container (max-width:14rem) {
    dl > div {
      grid-template-columns: 1fr;
    }
    dd {
      grid-column: 1;
    }
  }
</style>
