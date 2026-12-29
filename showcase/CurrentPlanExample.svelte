<script lang="ts">
  import CurrentPlan from '../site/ui/CurrentPlan.svelte'
  import type { Reference } from '../site/ui/household.ts'
  import { simpleVersions, lookup } from './generated/cases.ts'

  let {
    initial = null,
    empty = false,
    simple = false,
  }: { initial?: Reference; empty?: boolean; simple?: boolean } = $props()
  let current = $derived(initial)
  const solarSupply = { postcode: '5000', distributor: 'Local', solar: true }
  const batterySupply = { ...lookup.area, solar: false }
  let versions = $derived(simple ? simpleVersions : lookup.versions)
</script>

<CurrentPlan
  versions={empty ? {} : versions}
  zone={lookup.zone}
  supply={simple ? solarSupply : batterySupply}
  {current}
  onchange={(choice) => (current = choice)}
/>
