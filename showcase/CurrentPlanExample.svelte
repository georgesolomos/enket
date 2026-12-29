<script lang="ts">
  import CurrentPlan from '../site/ui/CurrentPlan.svelte'
  import { lookup } from './generated/cases.ts'

  let { initial = null, empty = false }: { initial?: string | null; empty?: boolean } = $props()
  let current = $derived(initial)
  let requested = $state(false)
</script>

<CurrentPlan
  versions={empty ? {} : lookup.versions}
  zone={lookup.zone}
  {current}
  onchange={(key) => {
    current = key
    requested = false
  }}
  onmanual={() => (requested = true)}
/>
{#if requested}
  <p role="status">Rate entry requested. This example keeps your current plan unchanged.</p>
{/if}
