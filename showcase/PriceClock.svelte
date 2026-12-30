<script lang="ts">
  import PriceLegend from '../site/ui/PriceLegend.svelte'
  import TimeAxis from '../site/ui/TimeAxis.svelte'
  import Timeline from '../site/ui/Timeline.svelte'
  import type { PriceBand } from '../site/ui/prices.ts'
  let { bands }: { bands: PriceBand[] } = $props()
</script>

<PriceLegend schedules={[bands]} />
<div class="clock">
  <TimeAxis />
  <Timeline {bands} />
</div>
{#if bands.some((band) => band.boost)}
  <small>* Higher rate for eligible stored solar only.</small>
{/if}

<style>
  .clock {
    margin-block: 0.875rem 0.375rem;
  }
  small {
    color: var(--secondary);
  }
</style>
