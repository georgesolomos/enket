<script lang="ts">
  import { readSaved, saveHome, forgetHome, resumedSettings, type Remembered } from './remember.ts'
  import { catalogueLabel, entryNotice } from './catalogue.ts'
  import { onDestroy, tick, untrack } from 'svelte'
  import ProgressSpinner from './ui/ProgressSpinner.svelte'
  import { onGuide } from './guide.ts'
  import GuideLink from './ui/GuideLink.svelte'
  import HouseholdEntry from './ui/HouseholdEntry.svelte'
  import CoveragePanel from './ui/CoveragePanel.svelte'
  import CatalogueNotice from './ui/CatalogueNotice.svelte'
  import RecoveryPanel from './ui/RecoveryPanel.svelte'
  import SupplyChoice from './ui/SupplyChoice.svelte'
  import type { CoverageGap, SupplyAnswer, SupplyPrompt } from './ui/supply.ts'
  import type { EntryHome } from './model.ts'
  import { homeFragment, readHome } from './home-link.ts'
  import { createSession, type Problem, type Loaded } from './session.ts'
  import {
    calculate,
    openingQuery,
    initialSettings,
    restoreSettings,
    type Settings,
    type Results,
    type Navigation,
  } from './comparison.ts'
  import UnpricedListings from './ui/UnpricedListings.svelte'
  import CurrentPlan from './ui/CurrentPlan.svelte'
  import ShortlistStar from './ui/ShortlistStar.svelte'
  import Plans from './Plans.svelte'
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
  let entry = $state<HouseholdEntry>()
  let link = $state.raw<{ home: EntryHome | undefined }>({ home: undefined })
  let linkError = $state(false)
  let panel = $state<SupplyChoice | CoveragePanel | RecoveryPanel>()
  let notice = $state<CatalogueNotice>()

  let example = $state<LimitedPlans | Plans>()
  let saved = $state<Record<string, Settings>>({})
  let screens = $state<Record<string, Navigation>>({})
  let navigation = $state<Navigation>({ panel: null, expanded: {} })
  let draft = $state(initialSettings())
  let revision = 0
  let pending = $state.raw<
    Submission & ({ route: SupplyPrompt | CoverageGap } | { problem: Problem })
  >()

  type Visit = Submission & Loaded & { results: Results }
  let active = $state.raw<Visit>()
  let calculating = $state(false)
  let failure = $state(false)
  let retry = $state<HTMLButtonElement>()

  let remembered = $state.raw<Remembered>()
  let saving = $state(false)
  let resuming = $state(false)
  let storageMessage = $state('')
  try {
    remembered = readSaved(localStorage)
  } catch {
    storageMessage = 'Saved preferences unavailable. You can still compare.'
  }

  function forget() {
    saving = resuming = false
    try {
      forgetHome(localStorage)
      remembered = undefined
      storageMessage = 'Saved home removed.'
    } catch {
      storageMessage = 'Saving stopped. We couldn’t remove the saved home from this browser.'
    }
  }
  function resume() {
    if (!remembered) return
    const home = readHome(remembered.home)
    if (!home) return
    saved = {}
    screens = {}
    link = { home }
    resuming = true
    compare(home)
  }

  $effect(() => {
    const view = active
    if (!view || !saving || calculating || failure || busy) return
    try {
      remembered = saveHome(
        localStorage,
        view.home,
        view.result.distributor,
        $state.snapshot(draft),
      )
      storageMessage = 'Saved on this device.'
    } catch {
      saving = false
      storageMessage = 'Changes weren’t saved. Check browser storage or continue without saving.'
    }
  })

  // Stars affect the picks only when the shortlist filters the results.
  // An unchanged key also leaves an in-flight edit running.
  function comparisonKey(options: Settings) {
    return JSON.stringify({
      ...options,
      starred: options.filters.shortlistOnly ? options.starred : [],
    })
  }
  let draftKey = $derived(comparisonKey(draft))

  $effect(() => {
    const view = active
    if (!view) return
    if (draftKey === comparisonKey(view.results.options)) {
      if (untrack(() => failure || calculating)) {
        revision++
        visits.cancel()
        busy = calculating = failure = false
        status = 'Previous settings restored.'
      }
      return
    }
    const options = untrack(() => $state.snapshot(draft))
    const id = ++revision
    visits.cancel()
    busy = false
    calculating = true
    failure = false
    status = 'Updating comparison…'

    // The worker cannot interrupt a synchronous comparison. Update the
    // draft immediately, but let a drag or repeated arrow keys settle.
    const { routine, share } = options.preferences
    if (routine === 'custom' && share !== view.results.options.preferences.share) {
      const timer = setTimeout(() => void revise(view, options, id), 150)
      return () => clearTimeout(timer)
    }
    return untrack(() => void revise(view, options, id))
  })

  async function revise(view: Visit, options: Settings, id: number) {
    if (id !== revision) return
    try {
      const results = await calculate(
        visits,
        view,
        view.home,
        view.choice,
        options,
        new Date().toISOString(),
      )
      if (id !== revision || !results) return
      active = { ...view, results, response: results.response }
      status = 'Comparison updated.'
    } catch {
      if (id !== revision) return
      failure = true
      status = ''
      await tick()
      if (id === revision) retry?.focus()
    } finally {
      if (id === revision) calculating = false
    }
  }
  let busy = $state(false)
  let waiting = $derived(busy && !active && !pending)
  let status = $state('')

  async function showView() {
    await tick()
    window.scrollTo(0, 0)
    if (pending) panel?.focusHeading()
    else if (active?.offline || (active?.results.editable && active.results.model.listings?.length))
      notice?.focusNotice()
    else if (active) example?.focusHeading()
    else entry?.focusPostcode()
  }

  function leaveComparison() {
    saving = resuming = false
    storageMessage = ''
    revision++
    visits.cancel()
    calculating = failure = false
    busy = false
    status = ''
    active = pending = undefined
  }

  // Replace the current entry so normal edits don't accumulate household history.
  let homeHash = ''
  function setLink(home?: EntryHome) {
    const url = new URL(location.href)
    url.hash = home ? homeFragment(home) : ''
    homeHash = url.hash
    if (url.href !== location.href) history.replaceState(null, '', url)
  }

  function onchangehome() {
    leaveComparison()
    setLink()
    void showView()
  }

  function compare(submitted: EntryHome) {
    linkError = false
    setLink(submitted)
    void visit(submitted)
    return undefined
  }

  function openLink() {
    leaveComparison()
    // A different bookmark is a fresh comparison, even for the same postcode.
    saved = {}
    screens = {}
    draft = initialSettings()
    navigation = { panel: null, expanded: {} }
    const home = readHome(location.hash)
    link = { home }
    linkError = !!location.hash && !home
    if (home) compare(home)
    else {
      setLink()
      void showView()
    }
  }

  // Resolve bookmarks before the first render so the entry form never flashes.
  if (location.hash) openLink()

  async function visit(home: EntryHome, choice?: SupplyAnswer) {
    if (busy) return
    const id = ++revision
    calculating = false
    busy = true
    status = 'Checking for plans…'
    const previous = active
    const at = new Date().toISOString()
    const outcome = await visits.load(openingQuery(home, at), choice)
    if (id !== revision || !outcome) return
    if ('result' in outcome) {
      const scope = JSON.stringify([
        home.postcode,
        outcome.result.distributor,
        typeof choice === 'object' ? choice.confirmArea : null,
      ])
      const restore =
        resuming &&
        remembered?.network === outcome.result.distributor &&
        remembered.home === homeFragment(home)
          ? remembered
          : undefined
      const baseline = restoreSettings(outcome.result.comparison, saved[scope])
      const options = restore ? resumedSettings(baseline, restore) : baseline
      try {
        const results = await calculate(
          visits,
          outcome,
          home,
          choice,
          $state.snapshot(options),
          at,
          'submit',
        )
        if (!results || id !== revision) return
        if (resuming) {
          saving = !!restore
          if (!restore) storageMessage = 'Different supply. Starting without saved choices.'
          resuming = false
        }
        saved[scope] = options
        draft = saved[scope]!
        screens[scope] ??= { panel: null, expanded: {} }
        navigation = screens[scope]!
        if (!home.battery && navigation.panel === 'battery') navigation.panel = null
        active = { home, choice, ...outcome, results }
        pending = undefined
      } catch {
        if (id !== revision) return
        active = undefined
        pending = { home, choice, problem: 'comparison' }
      }
    } else {
      active = undefined
      pending = { home, choice, ...outcome }
    }
    busy = failure = false
    status = previous && active && !active.offline ? 'Catalogue checked.' : ''
    await showView()
  }
</script>

<svelte:window
  onhashchange={() => {
    // History traversal to the guide hides the bookmark. Returning restores
    // its fragment without starting a new visit or losing offline edits.
    if (!onGuide(location.pathname) && location.hash !== homeHash) openLink()
  }}
/>

{#snippet catalogueNotice()}
  {#if active}
    {let model = $derived(active.results.model)}
    {#if model.filters.retained.some((r) => r.starred && !model.versions[r.key])}
      <p role="status">A shortlisted version is no longer available for this supply.</p>
    {/if}
    {#if model.reference?.status === 'held' && model.reference.reasons.includes('withdrawn')}
      <p role="status">
        Your current plan has been withdrawn. Choose a new reference to compare savings.
      </p>
    {/if}
    {#if failure}
      <div class="unapplied">
        <p role="alert" id="edit-error">
          Changes weren’t applied. The results still use your previous settings. Restore those
          settings or try again.
        </p>
        <button
          bind:this={retry}
          aria-describedby="edit-error"
          disabled={busy}
          onclick={() => active && visit(active.home, active.choice)}
        >
          {busy ? 'Trying again…' : 'Try again'}
        </button>
      </div>
    {/if}
    <CatalogueNotice
      bind:this={notice}
      response={active.response}
      offline={active.offline}
      showRetry={!failure}
      {busy}
      onretry={() => active && visit(active.home, active.choice)}
    />
    {#if model.listings?.length}
      {#key active.result}
        <UnpricedListings
          city={model.assumptions.solarCity}
          listings={model.listings}
          distributor={active.result.distributor}
          reviewed={Object.keys(model.versions).length}
        />
      {/key}
    {/if}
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
          caption={catalogueLabel}
          {onchangehome}
        />
      {/if}
    {/key}
  {/if}
{/snippet}

{#if waiting}
  <main class="loading">
    <ProgressSpinner />
    <p role="status">{status}</p>
    <p>We’re checking your supply and comparing costs for your home.</p>
  </main>
{:else}
  <p class={calculating ? 'updating' : 'visually-hidden'} role="status">
    {#if calculating}<ProgressSpinner />{/if}
    {status}
  </p>
{/if}
<!-- Keep the entry draft separate from the last submitted home, including blank sizes. -->
<div class="entry" hidden={!!active || waiting}>
  {#if !pending && !active && !waiting}
    {#if remembered}
      <div class="remember">
        <button type="button" onclick={resume}>Resume saved home</button>
        <button type="button" onclick={forget}>Forget this home</button>
        <p>Or start fresh below. Check your supply again if asked.</p>
      </div>
    {/if}
    {#if storageMessage}<p role="status">{storageMessage}</p>{/if}
  {/if}
  {#key link}
    <HouseholdEntry
      bind:this={entry}
      initial={link.home}
      {linkError}
      note="Your link will include your postcode, solar capacity, and usable battery capacity. Your browser may save or sync it."
      illustration={rooftop}
      oncompare={compare}
      followUp={pending ? followUp : undefined}
    />
  {/key}
  <div class="privacy">
    <p>{entryNotice} The server can see which regional plan file you download.</p>
    {#if !active && !waiting}<GuideLink />{/if}
  </div>
</div>
{#if active}
  <div class="example" aria-busy={calculating}>
    {let model = $derived(active.results.model)}
    {#if active.results.editable}
      <Plans
        bind:this={example}
        updating={calculating || busy}
        {failure}
        bind:draft
        bind:navigation
        {catalogueNotice}
        home={active.home}
        distributor={active.result.distributor}
        baseline={active.result.comparison}
        results={active.results}
        {onchangehome}
      />
    {:else}
      <LimitedPlans
        bind:this={example}
        {catalogueNotice}
        postcode={active.home.postcode}
        distributor={active.result.distributor}
        comparison={active.results.model}
        {...typeof active.choice === 'object' && { area: active.choice.confirmArea }}
        {onchangehome}
      >
        {#snippet reference()}
          {#if active && Object.keys(model.versions).length}
            <CurrentPlan
              compact
              versions={model.versions}
              zone={model.assumptions.zone}
              supply={{
                postcode: active.home.postcode,
                distributor: active.result.distributor,
                solar: active.home.solar,
              }}
              current={draft.current}
              onchange={(value) => (draft.current = value)}
            />
          {/if}
        {/snippet}
        {#snippet tools(row)}
          <ShortlistStar
            plan={row.label}
            bind:starred={
              () => draft.starred.includes(row.facts.key),
              (value) => {
                draft.starred = value
                  ? [...draft.starred, row.facts.key]
                  : draft.starred.filter((k) => k !== row.facts.key)
              }
            }
          />
        {/snippet}
      </LimitedPlans>
    {/if}
    <div class="remember">
      <label>
        <input
          type="checkbox"
          checked={saving}
          onchange={(event) => {
            if (event.currentTarget.checked) saving = true
            else forget()
          }}
        /> Remember on this device
      </label>
      <p>
        Anyone using this browser could see your home, circuit, limits, custom rates, hidden
        retailers, and starred versions. Saving replaces any previously saved home.
      </p>
      {#if remembered}<button type="button" onclick={forget}>Forget this home</button>{/if}
      {#if storageMessage}<p role="status">{storageMessage}</p>{/if}
    </div>
  </div>
{/if}

<style>
  .remember {
    font-size: 0.875rem;
    color: var(--secondary);
    margin: 0.65rem auto;
    max-width: 65rem;
    padding-inline: var(--gutter);
  }
  .remember label,
  .remember button {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    margin-right: 1rem;
    color: var(--green);
    font-weight: 750;
  }
  .remember button {
    text-decoration: underline;
  }
  .remember input {
    accent-color: var(--green);
    width: 1.15rem;
    height: 1.15rem;
  }

  .updating {
    --spinner-size: 1.15em;
    --spinner-border: 0.2em;
    position: fixed;
    z-index: 3;
    bottom: max(1rem, env(safe-area-inset-bottom));
    inset-inline: 0;
    margin: 0 auto;
    width: fit-content;
    max-width: calc(100% - 2rem);
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.65rem 1rem;
    background: var(--surface);
    border: 1px solid var(--green);
    border-radius: var(--radius);
    box-shadow: 0 3px 12px #123d3826;
    font-weight: 800;
    pointer-events: none;
    /* Skip flashes on quick edits without delaying the live announcement. */
    animation: reveal 120ms step-end;
  }
  @keyframes reveal {
    from {
      opacity: 0;
    }
  }
  .loading {
    display: grid;
    place-items: center;
    align-content: center;
    gap: 0.65rem;
    text-align: center;
    padding: 1.5rem;
    min-height: 100dvh;
  }
  .loading p {
    margin: 0;
    max-width: 34ch;
  }
  .loading [role='status'] {
    font-size: 1.4rem;
    font-weight: 850;
  }
  .unapplied {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    background: #fff7e3;
    border-left: 4px solid var(--sun);
    padding: 0.75rem 1rem;
    margin-bottom: 1rem;
  }
  .unapplied p {
    flex: 1 1 20rem;
  }
  .unapplied button {
    min-height: 2.75rem;
    color: var(--green);
    font-weight: 800;
    text-decoration: underline;
  }
  .privacy {
    padding: 0 var(--gutter) 1rem;
    font-size: 0.875rem;
    text-align: center;
    color: var(--secondary);
  }
  .entry,
  .example {
    min-height: 100vh;
  }
</style>
