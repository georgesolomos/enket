<script lang="ts">
  import type { Snippet } from 'svelte'
  import { shortlistLeaders } from '../site/ui/shortlist.ts'
  import SavingsSummary from '../site/ui/SavingsSummary.svelte'
  import { savingsSummary } from '../site/ui/savings.ts'
  import type { Reference } from '../site/ui/household.ts'
  import { compare, type LocalEdition } from './savings.ts'
  import { examples } from './generated/cases.ts'
  import type { Query } from '../src/national/request.ts'
  import { defaultSystem } from '../site/ui/system.ts'
  import { defaultTariff, defaultUsage } from '../site/ui/usage.ts'
  import {
    defaultPayment,
    clearFilters,
    defaults,
    preset,
    type Preferences,
  } from '../site/ui/preferences.ts'
  import { planPicks, planAdvice, otherRoutine, disputedTimer } from './routines.ts'
  import { solarRates, batteryRates, adelaideRates } from './rates.ts'
  import PlanDetails from '../site/ui/PlanDetails.svelte'
  import { guideFor, discountGuide } from './plan-guide.ts'
  import { cents } from '../site/ui/prices.ts'
  import type { EntryHome, Row, TableOrder } from '../site/model.ts'
  import { energy, conditions } from '../site/format.ts'

  import ComparisonView from '../site/ComparisonView.svelte'
  let view: ComparisonView
  export function focusHeading() {
    view.focusHeading()
  }
  let order = $state<TableOrder>({ sort: 'annual', descending: false })
  let rates = $state(defaultTariff.rates)
  let circuit = $state(defaultTariff.circuit)
  let {
    scenario,
    initial = null,
    home: submitted,
    edition,
    catalogueNotice,
    onchangehome,
  }: {
    scenario: keyof typeof examples
    initial?: Reference
    home?: EntryHome
    edition?: LocalEdition
    catalogueNotice?: Snippet | undefined
    onchangehome?: () => void
  } = $props()
  let current = $derived(initial)
  let disputed = $derived(scenario === 'disputed')
  let paymentExample = $derived(scenario === 'payment')
  let adelaide = $derived(paymentExample || scenario === 'filters')
  let home = $derived(
    submitted ?? {
      postcode: disputed ? '3062' : '5000',
      solar: scenario === 'solar' || adelaide,
      battery: true,
    },
  )
  let { solar, battery } = $derived(home)
  function prices(row: Row) {
    if (adelaide) return adelaideRates(row, home)
    return solar ? solarRates(row) : batteryRates(row)
  }
  let example = $derived(paymentExample ? { ...defaultUsage, overnightKWh: 9 } : defaultUsage)
  let usage = $derived(example)
  let payment = $state(defaultPayment)
  let filters = $state(clearFilters)
  let starred = $state<string[]>([])
  // Hidden filters must never restrict a different equipment combination.
  let applicable = $derived({
    ...filters,
    noVppOnly: battery && filters.noVppOnly,
    eveningBoostOnly: solar && battery && filters.eveningBoostOnly,
  })
  let system = $state(defaultSystem)
  function estimate(choices: Preferences, starredKeys = starred, exportPair?: Query['exportPair']) {
    return scenario === 'disputed'
      ? null
      : compare(scenario, choices, current, {
          home,
          edition,
          rates,
          circuit,
          order,
          usage,
          system,
          payment,
          filters: applicable,
          starredKeys,
          exportPair,
        })
  }
  let preferences = $state<Preferences>(defaults)
  let editable = $derived(estimate(preferences))
  let alternative = $derived.by(() => {
    if (!battery || !editable) return undefined
    // In Custom isolate sales without quietly restoring a grid timer.
    if (preferences.routine === 'custom') {
      if (!solar || !preferences.share) return editable
      return estimate({ ...preferences, share: 0 })
    }
    return estimate(preset(otherRoutine(preferences.routine)))
  })
  let model = $derived(editable ?? examples.disputed)
  let profile = $derived.by(() => {
    if (!solar || !editable) return
    // The settings sliders need the unadjusted monthly yield.
    const source =
      scenario === 'filters' || scenario === 'payment'
        ? examples[scenario]
        : examples.solar.balanced
    return { ...source.profile, solarKW: editable.assumptions.solarKW }
  })
  // Each synthetic comparison covers one network with at least one named offer.
  let supply = $derived({
    postcode: home.postcode,
    solar,
    distributor: Object.values(model.versions)[0]!.facts.distributor,
  })
  let shown = $derived(
    model.comparison.matchingKeys
      .filter((key) => !disputed || !filters.shortlistOnly || starred.includes(key))
      .map((key) => model.versions[key]!),
  )
  let selected = $state<string[]>([])
  let comparing = $state(false)
  let matches = $derived(shown.map((row) => row.facts.key))
  let outside = $derived(selected.filter((key) => !matches.includes(key)))
  // Only the side-by-side request narrows the stars. The underlying list,
  // exact reference, and open details keep their original scope.
  let selection = $derived.by(() => {
    if (!comparing || outside.length) return
    const [first, second] = selected
    if (!first || !second) return
    const pair: Query['exportPair'] = selected.length === 2 ? [first, second] : undefined
    const result = estimate(preferences, selected, pair)
    if (!result) return
    const leaders = pair
      ? undefined
      : shortlistLeaders(
          result.comparison,
          (keys) => estimate(preferences, selected, keys)!.comparison.selectedPair,
        )
    return {
      rows: selected.map((key) => result.versions[key]!),
      pair: pair ? result.comparison.selectedPair : undefined,
      leaders,
    }
  })
  let summary = $derived.by(() => {
    if (!shown.length || circuit === 'yes') return null
    if (!editable) return disputedTimer()
    return planPicks(editable)
  })
</script>

<ComparisonView
  bind:this={view}
  {home}
  distributor={supply.distributor}
  {model}
  {editable}
  {summary}
  {example}
  {profile}
  {selection}
  {prices}
  {description}
  {details}
  {catalogueNotice}
  {onchangehome}
  bind:order
  bind:rates
  bind:circuit
  bind:current
  bind:usage
  bind:payment
  bind:filters
  bind:starred
  bind:system
  bind:preferences
  bind:selected
  bind:comparing
  pairFor={(keys) => estimate(preferences, starred, keys)!.comparison.selectedPair}
>
  {#snippet caption(hasBoost: boolean)}
    {#if disputed}The dashed window shows possible hours only. The listing gives no price unit.
    {:else if adelaide}Buy rates before GST and payment discounts.{#if hasBoost}{' '}*Stored solar
        only, limits apply.{/if}
    {:else if solar}{hasBoost ? '* Higher rate for eligible stored solar only. ' : ''}Negative
      totals are credits.
    {:else}Listed buy rates are before GST. Stripes mark hours outside the example.
    {/if}
  {/snippet}
</ComparisonView>
{#snippet description(row: Row)}
  {#if row.exclusions.length}Requires {conditions(row.exclusions)}.{/if}
  {#if row.ownerConflicts.length}You declined {conditions(row.ownerConflicts)}.{/if}
  {#if adelaide && row.facts.kind === 'recurring' && row.facts.payment}
    {#if payment.payOnTime && payment.directDebit}10% off if both discounts apply.{:else}{discountGuide(
        payment,
      ).condition}{/if}
  {/if}
  {#if row.blocks.includes('circuit-mismatch')}This plan does not match your controlled load
    setting.{/if}
  {#if row.blocks.includes('import-limit')}
    This routine needs more than the {system.importLimitKW} kW grid import limit.
  {:else if solar && system.exportLimitKW === 0}
    Grid export is zero. No solar sales in this comparison.
  {:else if solar && system.inverterKW === 0}
    The inverter is off. No solar generation{battery ? ' or battery use' : ''}.
  {/if}
  {#if adelaide && row.facts.kind === 'recurring'}
    {#if row.facts.enrolment === 'closed'}Closed to new customers.
    {:else if row.facts.enrolment === 'disputed'}Enrolment disputed. Check availability first.
    {:else if row.facts.controlledLoad}Separate circuit. Free allowance unknown.
    {:else if row.facts.vpp === 'required'}Requires a VPP and remote control. Monthly allowance
      unknown.
    {:else if row.facts.vpp === 'assumed-required'}Check whether VPP membership is required.
    {:else if row.facts.reward}Optional VPP. Avoid evening purchases for the reward.{#if battery && solar}{' '}Check
        eligibility for stored solar sales.{/if}
    {:else if row.facts.payment}
      {#if row.summer?.effort.includes('stored-sale') || row.winter?.effort.includes('stored-sale')}
        Stored solar must qualify.
      {/if}
    {/if}
  {:else if solar && row.summer}
    {#each prices(row).filter((b) => b.boost) as sale}
      {cents(sale.priceAUDPerKWh)} for the first {sale.tier?.firstKWh} kWh of stored solar at
      <span class="hours">{sale.from}–{sale.until}</span>, then {cents(
        sale.tier?.excessAUDPerKWh ?? null,
      )}.
      {#if !preferences.share}Evening sales are off.
      {:else if !row.summer.effort.includes('stored-sale') && !row.winter?.effort.includes('stored-sale')}No
        stored solar sold for this home.{/if}
    {:else}
      {#if row.facts.kind === 'recurring' && row.facts.schedule}
        Sell spare solar directly for {cents(row.facts.schedule.sell.default)}/kWh.
      {/if}
    {/each}
  {:else if row.winter}
    {#if row.winter.netAUD.status === 'held' && row.winter.netAUD.reasons.includes('unknown-excess')}
      The price above the shared allowance is unknown.
    {:else if circuit !== 'yes' && row.winter.netAUD.status === 'indicative' && row.winter.peakKWh !== '0'}Buy
      {energy(row.winter.peakKWh)} in the evening.
    {/if}
  {:else}
    The retailer advertises free hours, but the listing shows a price.
  {/if}
{/snippet}

{#snippet details(row: Row, onclose: () => void)}
  {let advice = $derived(
    !row.blocks.length && circuit !== 'yes'
      ? planAdvice(
          row,
          model.assumptions,
          model.comparison.winterPick === row.facts.key ? (alternative ?? undefined) : undefined,
        )
      : undefined,
  )}
  {let saving = $derived(
    editable && savingsSummary(editable, row, advice?.check ? row.facts.key : undefined),
  )}
  <PlanDetails
    {advice}
    controlled={circuit === 'yes'}
    {row}
    {onclose}
    home={model.assumptions}
    bands={prices(row)}
    guide={guideFor(
      row,
      model.assumptions,
      preferences.routine,
      alternative?.versions[row.facts.key],
      preferences.share === 0,
      payment,
    )}
  >
    {#snippet comparison()}
      {#if saving}<SavingsSummary summary={saving} />{/if}
    {/snippet}
  </PlanDetails>
{/snippet}

<style>
  .hours {
    white-space: nowrap;
  }
</style>
