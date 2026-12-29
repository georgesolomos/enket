<script lang="ts">
  import { cents, describePrice, priceStyle, type PriceBand } from './prices.ts'
  let { bands }: { bands: PriceBand[] } = $props()
  function minute(time: string) {
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  }
  function segments(band: PriceBand): [number, number][] {
    const start = minute(band.from),
      end = minute(band.until)
    return start < end
      ? [[start, end]]
      : [
          [0, end],
          [start, 1440],
        ]
  }
  let lines = $derived(
    ['buy', 'sell'].map((track) => ({
      label: track === 'buy' ? 'Buy' : 'Sell',
      periods: bands.filter((b) => b.track === track),
    })),
  )
</script>

{#each lines as { label, periods }}
  {#if periods.length}
    <div class="track">
      <strong>{label}</strong>
      <div class="rail" aria-hidden="true">
        {#each periods as band}
          {#each segments(band) as [left, right]}
            <div
              class={['band', priceStyle(band)]}
              title={describePrice(band)}
              style:left={(left / 1440) * 100 + '%'}
              style:width={((right - left) / 1440) * 100 + '%'}
            >
              {#if priceStyle(band) === 'free' && band.tier?.firstKWh}
                <span class="allowance">Free <span>{band.tier.firstKWh} kWh</span></span>
              {:else}
                <span class="exact">{cents(band.priceAUDPerKWh)}{band.boost ? '*' : ''}</span>
                <span class="compact">
                  {cents(band.priceAUDPerKWh, true)}{band.boost ? '*' : ''}
                </span>
              {/if}
            </div>
          {/each}
        {/each}
      </div>
      <span class="visually-hidden">{periods.map(describePrice).join('. ')}</span>
    </div>
  {/if}
{/each}

<style>
  .track {
    display: grid;
    grid-template-columns: var(--track-label) 1fr;
    align-items: center;
    font-size: 0.8125rem;
  }
  .track + .track {
    margin-top: 0.22rem;
  }
  strong {
    color: var(--secondary);
    font-weight: 600;
  }
  .rail {
    height: 1.65rem;
    position: relative;
    background: repeating-linear-gradient(130deg, var(--surface) 0 4px, var(--tint) 4px 8px);
    border-radius: 0.32rem;
    overflow: hidden;
  }
  .rail::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(
        to right,
        color-mix(in srgb, var(--ink) 10%, transparent) 1px,
        transparent 1px
      )
      0 0 / 12.5% 100%;
  }
  .band {
    position: absolute;
    top: 0;
    bottom: 0;
    display: grid;
    place-items: center;
    font-weight: 800;
    box-shadow: inset 1px 0 var(--surface);
    container-type: inline-size;
  }
  .band span {
    white-space: nowrap;
    line-height: 1.05;
  }
  .missing {
    border: 2px dashed var(--secondary);
  }
  .compact {
    display: none;
  }
  @container (max-width:5.5rem) {
    .allowance {
      text-align: center;
      font-size: 0.7rem;
    }
    .allowance span {
      display: block;
    }
  }
  @container (max-width:3.25rem) {
    .exact {
      display: none;
    }
    .compact {
      display: inline;
      font-size: 0.75rem;
    }
  }
  @container (max-width:2.5rem) {
    .allowance span {
      display: none;
    }
    .compact {
      font-size: 0.688rem;
    }
  }
  @container (max-width:1.8rem) {
    .band > span {
      display: none;
    }
  }
  @media (forced-colors: active) {
    .band {
      border: 1px solid CanvasText;
    }
    .missing {
      border-style: dashed;
    }
  }
</style>
