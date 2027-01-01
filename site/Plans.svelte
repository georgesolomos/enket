<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { EntryHome, Model, Row } from './model.ts'
  import { hasCircuitExamples } from './comparison.ts'
  import type { Results, Settings, Navigation } from './comparison.ts'
  import PlanLink from './ui/PlanLink.svelte'
  import LimitedOffer from './LimitedOffer.svelte'
  import ComparisonView from './ComparisonView.svelte'
  import PlanDetails from './ui/PlanDetails.svelte'
  import SavingsSummary from './ui/SavingsSummary.svelte'
  import { savingsSummary } from './ui/savings.ts'
  import { planPicks, planAdvice } from './routines.ts'
  import { startingUsage } from './ui/usage.ts'
  import { routineCosts } from './routine-costs.ts'
  import { listedPrices, offerGuide, restrictions } from './offers.ts'

  let {
    navigation = $bindable(),
    updating,
    failure,
    home,
    distributor,
    baseline,
    results,
    draft = $bindable(),
    catalogueNotice,
    onchangehome,
  }: {
    navigation: Navigation
    updating: boolean
    failure: boolean
    home: EntryHome
    distributor: string
    baseline: Model
    results: Results
    draft: Settings
    catalogueNotice: Snippet
    onchangehome: () => void
  } = $props()
  let view: ComparisonView
  export function focusHeading() {
    view.focusHeading()
  }
  let { model, options } = $derived(results)
  let inspecting = $derived(Object.values(navigation.expanded).some(Boolean))
  let routine = $state.raw<{ results: Results; model?: Model }>()
  let alternative = $derived(routine?.results === results ? routine.model : undefined)

  $effect(() => {
    const visit = results
    if (updating || failure || !inspecting || !visit.loadAlternative || routine?.results === visit)
      return
    let current = true
    void visit.loadAlternative().then(
      (other) => {
        if (current && other) routine = { results: visit, model: other }
      },
      () => {
        if (current) routine = { results: visit }
      },
    )
    return () => {
      current = false
    }
  })
  let profile = $derived(
    home.solar
      ? { solarKW: baseline.assumptions.solarKW, monthly: baseline.assumptions.solarYield }
      : undefined,
  )
  let separate = $derived(hasCircuitExamples(model))
  let summary = $derived(
    model.comparison.matchingKeys.length && (options.circuit !== 'yes' || separate)
      ? planPicks(model)
      : null,
  )
  function prices(row: Row) {
    return listedPrices(row, model.assumptions)
  }
  function guide(row: Row) {
    return {
      ...offerGuide(row, model.assumptions),
      routines: routineCosts(
        row,
        home.solar ? 'solar' : 'winter',
        options.preferences.routine,
        alternative?.versions[row.facts.key],
      ),
    }
  }
</script>

<ComparisonView
  bind:this={view}
  bind:navigation
  {updating}
  {failure}
  {home}
  {distributor}
  {model}
  editable={model}
  {summary}
  {profile}
  example={startingUsage(baseline.assumptions)}
  selection={results.selection}
  pairFor={results.pairFor}
  {prices}
  {catalogueNotice}
  {onchangehome}
  bind:order={draft.order}
  bind:rates={draft.rates}
  bind:circuit={draft.circuit}
  bind:current={draft.current}
  bind:usage={draft.usage}
  bind:payment={draft.payment}
  bind:includeOffers={draft.includeOffers}
  bind:filters={draft.filters}
  bind:starred={draft.starred}
  bind:system={draft.system}
  bind:preferences={draft.preferences}
  bind:selected={draft.selected}
  bind:comparing={draft.comparing}
>
  {#snippet caption(boost: boolean)}
    See rates for GST and discounts.
    {#if boost}*Higher export rate. See plan details for limits.{/if}
  {/snippet}
  {#snippet description(row: Row)}
    {restrictions(row)}
    {#if home.solar && model.assumptions.exportLimitKW === 0}
      Grid export is zero. No solar sales in this comparison.{/if}
  {/snippet}
  {#snippet details(row: Row, onclose: () => void)}
    {let controlled = $derived(options.circuit === 'yes' && !separate)}
    {let advice = $derived(
      !row.blocks.length && !controlled
        ? planAdvice(
            row,
            model.assumptions,
            model.comparison.winterPick === row.facts.key ? alternative : undefined,
          )
        : undefined,
    )}
    {let saving = $derived(savingsSummary(model, row))}
    <PlanLink planId={row.facts.planId} postcode={home.postcode} />
    {#if row.status === 'review-inactive'}
      <p class="update">Review newer than comparison. Check current terms with the retailer.</p>
    {:else if row.facts.kind !== 'recurring'}
      <LimitedOffer {row} home={model.assumptions} {onclose} />
    {:else}
      {#if results.loadAlternative && !alternative && !updating && !failure}
        <p class="update" role="status">
          {routine?.results === results
            ? 'Other routine unavailable.'
            : 'Comparing battery routines…'}
        </p>
      {/if}
      <PlanDetails
        {row}
        {advice}
        {controlled}
        {onclose}
        home={model.assumptions}
        bands={prices(row)}
        guide={guide(row)}
      >
        {#snippet comparison()}
          {#if saving}<SavingsSummary summary={saving} />{/if}
        {/snippet}
      </PlanDetails>
    {/if}
  {/snippet}
</ComparisonView>

<style>
  .update {
    padding: 0.65rem 1rem 0;
    color: var(--secondary);
    font-size: 0.875rem;
  }
</style>
