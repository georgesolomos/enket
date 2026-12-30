<script lang="ts">
  import { energy, type Row } from '../html.ts'
  import { words } from '../words.ts'
  import type { PriceBand } from './prices.ts'
  import { chargingSteps } from './charging.ts'
  import { participation, planDate, type DetailHome, type PlanGuide } from './details.ts'
  import CostDisplay from './CostDisplay.svelte'
  import DailyBreakdown from './DailyBreakdown.svelte'
  import PlanRates from './PlanRates.svelte'

  let {
    row,
    bands,
    guide,
    home,
  }: { row: Row; bands: PriceBand[]; guide: PlanGuide; home: DetailHome } = $props()
  let facts = $derived(row.facts)
  let winter = $derived(row.timeline.find((t) => t.period === 'winter'))
  let steps = $derived(chargingSteps(winter?.bands ?? []))
</script>

<section aria-label={'Details for ' + row.label}>
  <div class="columns">
    <div>
      <h4>{guide.headline}</h4>
      <p>{guide.offer}</p>
      <h5>For this home</h5>
      <p>{guide.fit}</p>
      {#if steps.length}
        <h5>
          Winter charging{#if winter?.date}
            · {new Date(winter.date).toLocaleDateString('en-AU', {
              dateStyle: 'medium',
              timeZone: 'UTC',
            })}{/if}
        </h5>
        <ul aria-label="Winter charging">
          {#each steps as step}
            <li>
              <strong>{step.action === 'paid-refill' ? 'Paid top-up' : 'Free refill'}</strong> · {energy(
                step.kWh,
              )} at {step.from}–{step.until}
            </li>
          {/each}
        </ul>
      {/if}
      {#if guide.routines}
        <h5>Yearly estimates on {row.label}</h5>
        <dl>
          {#each guide.routines as option, i}
            <div>
              <dt>
                {option.routine}{#if i === 0}<span> · selected</span>{/if}
                <small>{option.action}</small>
              </dt>
              <dd>{option.value} {option.kind}</dd>
            </div>
          {/each}
        </dl>
      {:else if row.annualAUD.status === 'held'}
        <p class="held">Yearly cost unavailable · {words(row.annualAUD.reasons)}</p>
      {/if}
      {#if guide.question}
        <div class="ask">
          <h5>Ask the retailer</h5>
          <p>{guide.question}</p>
        </div>
      {/if}
    </div>
    <PlanRates {row} {bands} {home} />
  </div>
  <div class="eligibility">
    <h4>Eligibility and battery control</h4>
    {#if facts.enrolment === 'closed'}<p>Closed to new customers.</p>
    {:else if facts.enrolment === 'disputed'}<p>Enrolment is unconfirmed.</p>{/if}
    {#if row.ownerConflicts.length}<p>You declined {words(row.ownerConflicts)}.</p>{/if}
    {#if row.exclusions.length}<p>
        Your equipment doesn’t meet the requirements for this plan.
      </p>{/if}
    {#if facts.requires.length}<p>Required equipment or actions · {words(facts.requires)}</p>{/if}
    <p>
      Eligibility depends on your meter and network tariff. {facts.controlledLoad
        ? 'A separate circuit is excluded from this estimate.'
        : 'General supply only.'}
    </p>
    <p>
      Virtual power plant · <strong>{participation(facts.vpp)}</strong>
      <span>Retailer control · <strong>{participation(facts.retailerControl)}</strong></span>
    </p>
  </div>
  <div class="identity">
    <strong>
      {facts.endpoint}{#if facts.planId !== row.label}
        · {row.label}{/if}
    </strong>
    · Plan ID {facts.planId} · {facts.distributor}
    <p>
      From {planDate(facts.effectiveFrom, home.zone)}{#if facts.effectiveTo}
        to {planDate(facts.effectiveTo, home.zone)}{/if} · Reviewed {planDate(
        facts.reviewedAt,
        home.zone,
      )}
    </p>
  </div>
  {#if facts.kind === 'recurring' && row.summer && row.winter}
    <details>
      <summary>How we worked this out</summary>
      <div class="calculation">
        <DailyBreakdown {facts} summer={row.summer} winter={row.winter} {home} />
        <div class="basis">
          <CostDisplay estimate={row.annualAUD} period="annual" />
          <div>
            {#if row.period}<p>Year from {row.period.from} to {row.period.through}.</p>{/if}
            <p>
              We keep {home.reserveKWh} kWh in reserve. Battery charging and discharge are each {home.efficiencyEachWay *
                100}% efficient.
            </p>
            {#if home.importLimitKW === undefined}
              <p>
                No whole-home import limit is set. The battery, inverter and plan limits still
                apply.
              </p>
            {:else}
              <p>Whole-home import limit · {home.importLimitKW} kW.</p>
            {/if}
          </div>
        </div>
      </div>
    </details>
  {/if}
</section>

<style>
  section {
    background: var(--tint);
    border-radius: 0.625rem;
    padding: 1.15rem 1.35rem 0.25rem;
    container-type: inline-size;
    font-size: 0.9rem;
    line-height: 1.45;
  }
  h4,
  h5,
  p,
  ul {
    margin: 0;
  }
  h4 {
    font-weight: 850;
    font-size: 1rem;
    line-height: 1.3;
    color: var(--green);
  }
  h5 {
    font-size: 0.9rem;
    font-weight: 800;
    margin-top: 0.9rem;
  }
  p {
    margin-top: 0.25rem;
  }
  ul {
    list-style: none;
    padding: 0;
    margin-top: 0.15rem;
  }
  .columns {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 2rem;
    padding-bottom: 1rem;
  }
  .columns > div:first-child {
    border-right: 1px solid var(--rule);
    padding-right: 2rem;
  }
  .ask {
    border-left: 3px solid var(--sun);
    padding-left: 0.75rem;
    margin-top: 0.9rem;
  }
  .ask h5 {
    color: var(--check);
  }
  dl {
    display: flex;
    gap: 0.65rem 2rem;
    flex-wrap: wrap;
    margin-top: 0.3rem;
  }
  dt {
    font-size: 0.8125rem;
    color: var(--secondary);
  }
  dt small {
    display: block;
    font-size: inherit;
  }
  dd {
    font-weight: 800;
  }
  dl div:first-child,
  dt span {
    color: var(--green);
  }
  dt span {
    font-weight: 750;
  }
  .eligibility,
  .identity,
  details {
    border-top: 1px solid var(--rule);
  }
  .eligibility,
  .identity {
    padding-block: 0.8rem;
  }
  .eligibility span {
    display: inline-block;
    margin-left: 1rem;
  }
  .identity {
    font-size: 0.8125rem;
    color: var(--secondary);
  }
  .held {
    margin-top: 0.8rem;
    color: var(--check);
    font-weight: 700;
  }
  summary {
    font-weight: 800;
    color: var(--green);
    padding-block: 0.75rem;
    min-height: 2.75rem;
  }
  summary:hover {
    text-decoration: underline;
  }
  .calculation {
    padding-top: 0.5rem;
  }
  .basis {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem 1.5rem;
    padding: 1rem 0;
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
  .basis p + p {
    margin-top: 0.15rem;
  }
  @container (max-width:44rem) {
    .columns {
      grid-template-columns: minmax(0, 1fr);
      gap: 1rem;
    }
    .columns > div:first-child {
      border-right: none;
      padding-right: 0;
      border-bottom: 1px solid var(--rule);
      padding-bottom: 1rem;
    }
    .eligibility span {
      display: block;
      margin: 0.15rem 0 0;
    }
  }
  @container (max-width:35rem) {
    section {
      padding: 0.85rem 0.75rem 0.1rem;
      font-size: 0.875rem;
    }
  }
</style>
