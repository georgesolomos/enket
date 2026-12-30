<script lang="ts">
  import { onDestroy, tick } from 'svelte'
  import HouseholdEntry from './ui/HouseholdEntry.svelte'
  import CoveragePanel from './ui/CoveragePanel.svelte'
  import CatalogueNotice from './ui/CatalogueNotice.svelte'
  import RecoveryPanel from './ui/RecoveryPanel.svelte'
  import SupplyChoice from './ui/SupplyChoice.svelte'
  import type { CoverageGap, SupplyAnswer, SupplyPrompt } from './ui/supply.ts'
  import type { EntryHome } from './model.ts'
  import { createSession, type Problem, type Loaded } from './session.ts'
  import LimitedPlans from './LimitedPlans.svelte'

  const rooftop = new URL('../design/rooftop.svg', import.meta.url).href
  const visits = createSession((receive, fail) => {
    const worker = new Worker(new URL('../src/national/worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = ({ data }) => receive(data)
    worker.onmessageerror = fail
    worker.onerror = (event) => {
      event.preventDefault()
      fail()
    }
    return worker
  })
  onDestroy(visits.stop)

  type Submission = { home: EntryHome; choice: SupplyAnswer | undefined }
  let entry: HouseholdEntry
  let panel = $state<SupplyChoice | CoveragePanel | RecoveryPanel>()
  let notice = $state<CatalogueNotice>()

  let example = $state<LimitedPlans>()
  let pending = $state.raw<
    Submission & ({ route: SupplyPrompt | CoverageGap } | { problem: Problem })
  >()

  let active = $state.raw<Submission & Loaded>()
  let busy = $state(false)
  let status = $state('')

  async function showView() {
    await tick()
    window.scrollTo(0, 0)
    if (pending) panel?.focusHeading()
    else if (active?.offline) notice?.focusNotice()
    else if (active) example?.focusHeading()
    else entry.focusPostcode()
  }

  function onchangehome() {
    visits.cancel()
    busy = false
    status = ''
    active = pending = undefined
    void showView()
  }

  function compare(submitted: EntryHome) {
    void visit(submitted)
    return undefined
  }

  async function visit(home: EntryHome, choice?: SupplyAnswer) {
    if (busy) return
    busy = true
    status = 'Checking for plans…'
    const previous = active
    const outcome = await visits.load({ at: new Date().toISOString(), home }, choice)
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
{#if active}
  <div class="example">
    <LimitedPlans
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

<style>
  .entry,
  .example {
    min-height: 100vh;
  }
</style>
