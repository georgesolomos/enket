<script lang="ts">
  import { tick } from 'svelte'
  import HouseholdEntry from '../site/ui/HouseholdEntry.svelte'
  import type { EntryHome } from '../site/model.ts'
  import rooftop from '../design/rooftop.svg'
  import Comparison from './Comparison.svelte'

  let home = $state.raw<EntryHome>()
  let editing = $state(true)
  let entry: HouseholdEntry
  let results = $state<Comparison>()

  async function showView(view: 'entry' | 'comparison') {
    editing = view === 'entry'
    await tick()
    window.scrollTo(0, 0)
    if (editing) entry.focusPostcode()
    else results?.focusHeading()
  }

  function compare(submitted: EntryHome) {
    if (submitted.postcode !== '5000')
      return 'This Storybook preview only covers Adelaide. Use 5000 to compare fictional plans.'
    home = submitted
    void showView('comparison')
    return undefined
  }
</script>

<!-- Keep the entry draft separate from the last submitted home, including blank sizes. -->
<div class="entry" hidden={!editing}>
  <HouseholdEntry bind:this={entry} illustration={rooftop} oncompare={compare} />
</div>
{#if home}
  <div hidden={editing}>
    <Comparison
      bind:this={results}
      scenario="filters"
      {home}
      onchangehome={() => showView('entry')}
    />
  </div>
{/if}

<style>
  .entry {
    min-height: 100vh;
  }
</style>
