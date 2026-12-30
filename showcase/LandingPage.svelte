<script lang="ts">
  import { tick } from 'svelte'
  import { createStaticCatalogue } from '../src/national/snapshot.ts'
  import HouseholdEntry from '../site/ui/HouseholdEntry.svelte'
  import CoveragePanel from '../site/ui/CoveragePanel.svelte'
  import SupplyChoice from '../site/ui/SupplyChoice.svelte'
  import {
    isSupplyFollowUp,
    type CoverageGap,
    type SupplyAnswer,
    type SupplyPrompt,
  } from '../site/ui/supply.ts'
  import type { EntryHome, Model } from '../site/model.ts'
  import rooftop from '../design/rooftop.svg'
  import { at, supplyFiles } from './generated/editions.ts'
  import Comparison from './Comparison.svelte'
  import SupplyExample from './SupplyExample.svelte'

  const files = new Map(supplyFiles)
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  let entry: HouseholdEntry
  let panel = $state<SupplyChoice | CoveragePanel>()
  let results = $state<Comparison>()
  let example = $state<SupplyExample>()
  let pending = $state.raw<{ home: EntryHome; route: SupplyPrompt | CoverageGap }>()
  let adelaide = $state.raw<EntryHome>()
  let limited = $state.raw<{
    postcode: string
    distributor: string
    comparison: Model
    area?: string
  }>()
  let editing = $state(true)
  let busy = $state(false)
  let failed = $state(false)

  async function showView(view: 'entry' | 'supply' | 'comparison') {
    editing = view !== 'comparison'
    if (view !== 'supply') pending = undefined
    await tick()
    window.scrollTo(0, 0)
    if (view === 'entry') entry.focusPostcode()
    else if (view === 'supply') panel?.focusHeading()
    else (example ?? results)?.focusHeading()
  }

  // Other fixture postcodes may have offers without a presentation in this story.
  function compare(submitted: EntryHome) {
    if (!['5000', '2113', '6725', '0872', '2648'].includes(submitted.postcode))
      return 'This Storybook preview has fictional examples for 5000, 2113, 6725, 0872, or 2648.'
    void visit(submitted)
    return undefined
  }

  async function visit(submitted: EntryHome, choice?: SupplyAnswer) {
    if (busy) return
    busy = true
    failed = false
    try {
      // Adelaide keeps the editable nine-plan edition.
      if (submitted.postcode === '5000') {
        adelaide = submitted
        limited = undefined
      } else {
        await catalogue.refresh(submitted.postcode, choice)
        const { route, result } = catalogue.compare({ at, home: submitted }, choice)
        if (isSupplyFollowUp(route)) {
          pending = { home: submitted, route }
          return showView('supply')
        }
        if (!result) throw Error('Missing supply example')
        limited = {
          postcode: submitted.postcode,
          distributor: result.distributor,
          comparison: result.comparison,
          ...(typeof choice === 'object' && { area: choice.confirmArea }),
        }
      }
      return showView('comparison')
    } catch {
      failed = true
      return showView('entry')
    } finally {
      busy = false
    }
  }
</script>

{#snippet followUp()}
  {#if pending}
    {#key pending}
      {#if pending.route.status === 'choose-network'}
        <SupplyChoice
          bind:this={panel}
          postcode={pending.home.postcode}
          prompt={pending.route}
          onchangehome={() => showView('entry')}
          onchoose={(choice) => pending && visit(pending.home, choice)}
        />
      {:else}
        <CoveragePanel
          bind:this={panel}
          postcode={pending.home.postcode}
          gap={pending.route}
          caption="Fictional example"
          onchangehome={() => showView('entry')}
        />
      {/if}
    {/key}
  {/if}
{/snippet}

<!-- Keep the entry draft separate from the last submitted home, including blank sizes. -->
<div class="entry" hidden={!editing} inert={busy}>
  {#if failed}<p role="alert">We couldn’t open this example. Try comparing again.</p>{/if}
  <HouseholdEntry
    bind:this={entry}
    illustration={rooftop}
    oncompare={compare}
    followUp={pending ? followUp : undefined}
  />
</div>
{#if limited}
  <div class="example" hidden={editing}>
    <SupplyExample bind:this={example} {...limited} onchangehome={() => showView('entry')} />
  </div>
{/if}
<!-- Keep the Adelaide shortlist and reference scoped to that supply. -->
{#if adelaide}
  <div hidden={editing || !!limited}>
    <Comparison
      bind:this={results}
      scenario="filters"
      home={adelaide}
      onchangehome={() => showView('entry')}
    />
  </div>
{/if}

<style>
  .entry,
  .example {
    min-height: 100vh;
  }
</style>
