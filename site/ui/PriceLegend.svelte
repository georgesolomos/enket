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
      <span>
        <i class={style} aria-hidden="true"></i>{#if style === 'boost' || style === 'gap'}<span
            class="wide"
          >
            {label}
          </span><span class="brief" aria-hidden="true">
            {style === 'boost' ? 'Boost' : 'Unlisted'}
          </span>{:else}{label}{/if}
      </span>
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
      gap: 0.25rem 0.4rem;
      font-size: 0.72rem;
    }
    span {
      gap: 0.2rem;
    }
    i:not(.missing) {
      width: 0.7rem;
      height: 0.625rem;
    }
  }

  .brief {
    display: none;
  }
  @container (max-width:27rem) {
    .wide {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    .brief {
      display: inline;
    }
    .legend {
      gap: 0.2rem 0.3rem;
      justify-content: space-between;
    }
    span {
      gap: 0.14rem;
    }
  }
  @container (max-width:22rem) {
    .legend {
      font-size: 0.66rem;
      gap: 0.15rem;
    }
  }
</style>
