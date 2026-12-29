<script lang="ts">
  import { priceLegend } from './clock.ts'
  import type { PriceBand } from './prices.ts'

  let { schedules }: { schedules: PriceBand[][] } = $props()
  let legend = $derived(priceLegend(schedules))
</script>

{#if legend.items.length}
  <div class="legend" role="group" aria-label="Price legend">
    {#if legend.priced}<b>¢/kWh</b>{/if}
    {#each legend.items as [style, label] (style)}
      <span><i class={style} aria-hidden="true"></i>{label}</span>
    {/each}
  </div>
{/if}

<style>
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 1rem;
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--secondary);
    align-items: center;
  }
  span {
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }
  i {
    display: inline-grid;
    place-items: center;
    width: 0.9rem;
    height: 0.75rem;
    flex: none;
    border-radius: 0.2rem;
    font-style: normal;
    line-height: 1;
  }
  .gap {
    border: 1px solid var(--field-border);
  }
  .missing {
    border: 1px dashed currentColor;
    width: 1.25rem;
    height: 1.05rem;
    font-size: 0.8125rem;
  }
  .missing::before {
    content: '?';
  }
  @container (max-width:40rem) {
    .legend {
      gap: 0.3rem 0.5rem;
      font-size: 0.75rem;
    }
    span {
      gap: 0.2rem;
    }
    i:not(.missing) {
      width: 0.7rem;
      height: 0.625rem;
    }
  }
</style>
