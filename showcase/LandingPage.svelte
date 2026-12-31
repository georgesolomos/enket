<script lang="ts">
  import { onDestroy, tick } from 'svelte'
  import HouseholdEntry from '../site/ui/HouseholdEntry.svelte'
  import CoveragePanel from '../site/ui/CoveragePanel.svelte'
  import CatalogueNotice from '../site/ui/CatalogueNotice.svelte'
  import RecoveryPanel from '../site/ui/RecoveryPanel.svelte'
  import SupplyChoice from '../site/ui/SupplyChoice.svelte'
  import type { CoverageGap, SupplyAnswer, SupplyPrompt } from '../site/ui/supply.ts'
  import type { EntryHome } from '../site/model.ts'
  import rooftop from '../design/rooftop.svg'
  import { at, editions } from './generated/editions.ts'
  import { createVisits, type Problem, type Loaded } from './visits.ts'
  import type { LocalEdition } from './savings.ts'
  import Comparison from './Comparison.svelte'
  import SupplyExample from '../site/LimitedPlans.svelte'

  let { failures = [], decisionTime = at }: { failures?: number[]; decisionTime?: string } =
    $props()
  const files = new Map(editions.filters)
  let attempt = 0
  // Fail only the specified downloads. Local edits never consult the reader.
  const visits = createVisits(async (path) => {
    if (path === '/v1/latest.json' && failures.includes(++attempt)) throw Error('Interrupted')
    const body = files.get(path)
    if (!body) throw Error('Missing example file')
    return body
  })
  onDestroy(visits.cancel)

  type Submission = { home: EntryHome; choice: SupplyAnswer | undefined }
  let entry: HouseholdEntry
  let panel = $state<SupplyChoice | CoveragePanel | RecoveryPanel>()
  let notice = $state<CatalogueNotice>()
  let results = $state<Comparison>()
  let example = $state<SupplyExample>()
  let pending = $state.raw<
    Submission & ({ route: SupplyPrompt | CoverageGap } | { problem: Problem })
  >()
  let adelaide = $state.raw<{ home: EntryHome; edition: LocalEdition }>()
  let active = $state.raw<Submission & Loaded>()
  let busy = $state(false)
  let status = $state('')

  async function showView() {
    await tick()
    window.scrollTo(0, 0)
    if (pending) panel?.focusHeading()
    else if (active?.offline) notice?.focusNotice()
    else if (active) (example ?? results)?.focusHeading()
    else entry.focusPostcode()
  }

  function onchangehome() {
    visits.cancel()
    busy = false
    status = ''
    active = pending = undefined
    void showView()
  }

  // Other fixture postcodes may have offers without a presentation in this story.
  function compare(submitted: EntryHome) {
    if (!['5000', '2113', '6725', '0872', '2648'].includes(submitted.postcode))
      return 'This Storybook preview has fictional examples for 5000, 2113, 6725, 0872, or 2648.'
    void visit(submitted)
    return undefined
  }

  async function visit(home: EntryHome, choice?: SupplyAnswer) {
    if (busy) return
    busy = true
    status = 'Checking for plans…'
    const previous = active
    const outcome = await visits.load({ at: decisionTime, home }, choice)
    if (!outcome) {
      if (previous && previous === active) {
        busy = false
        status = 'Update cancelled. Using the loaded plans.'
      }
      return
    }
    busy = false
    status = ''
    if ('result' in outcome) {
      if (previous && !outcome.offline) status = 'Catalogue checked.'
      if (home.postcode === '5000') {
        adelaide = { home, edition: { at: decisionTime, compare: visits.compare } }
      }
      active = { home, choice, ...outcome }
      pending = undefined
    } else {
      active = undefined
      pending = { home, choice, ...outcome }
    }
    await showView()
  }
</script>

{#snippet catalogueNotice()}
  {#if active}
    <CatalogueNotice
      bind:this={notice}
      response={active.response}
      offline={active.offline}
      {busy}
      onretry={() => active && visit(active.home, active.choice)}
    />
  {/if}
{/snippet}

{#snippet followUp()}
  {#if pending}
    {#key pending}
      {#if 'problem' in pending}
        <RecoveryPanel
          bind:this={panel}
          postcode={pending.home.postcode}
          choice={pending.choice}
          problem={pending.problem}
          {busy}
          {onchangehome}
          onretry={() => pending && visit(pending.home, pending.choice)}
        />
      {:else if pending.route.status === 'choose-network'}
        <SupplyChoice
          bind:this={panel}
          postcode={pending.home.postcode}
          prompt={pending.route}
          {busy}
          {onchangehome}
          onchoose={(choice) => pending && visit(pending.home, choice)}
        />
      {:else}
        <CoveragePanel
          bind:this={panel}
          postcode={pending.home.postcode}
          gap={pending.route}
          caption="Fictional example"
          {onchangehome}
        />
      {/if}
    {/key}
  {/if}
{/snippet}

<p class="visually-hidden" role="status">{status}</p>
<!-- Keep the entry draft separate from the last submitted home, including blank sizes. -->
<div class="entry" hidden={!!active} inert={busy && !pending}>
  <HouseholdEntry
    bind:this={entry}
    illustration={rooftop}
    oncompare={compare}
    followUp={pending ? followUp : undefined}
  />
</div>
{#if active && active.home.postcode !== '5000'}
  <div class="example">
    <SupplyExample
      bind:this={example}
      {catalogueNotice}
      postcode={active.home.postcode}
      distributor={active.result.distributor}
      comparison={active.result.comparison}
      {...typeof active.choice === 'object' && { area: active.choice.confirmArea }}
      {onchangehome}
    />
  </div>
{/if}
<!-- Keep the Adelaide shortlist and reference scoped to that supply. -->
{#if adelaide}
  <div hidden={active?.home.postcode !== '5000'}>
    <Comparison
      bind:this={results}
      catalogueNotice={active?.home.postcode === '5000' ? catalogueNotice : undefined}
      scenario="filters"
      home={adelaide.home}
      edition={adelaide.edition}
      {onchangehome}
    />
  </div>
{/if}

<style>
  .entry,
  .example {
    min-height: 100vh;
  }
</style>
