<script lang="ts">
  import type { Band } from '../html.ts'
  import { energy } from '../html.ts'
  let { bands }: { bands: Band[] } = $props()
  const tracks = { buy: 'Buy', charge: 'Charge', sell: 'Sell' }
  function minute(time: string) {
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  }
  function segments(band: Band): [number, number][] {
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
    Object.entries(tracks).map(([track, label]) => ({
      track,
      label,
      periods: bands.filter((b) => b.track === track),
    })),
  )
  function cents(rate: string) {
    return (Number(rate) * 100).toLocaleString('en-AU', { maximumFractionDigits: 6 }) + '¢'
  }
</script>

{#each lines as { track, label, periods }}
  {#if periods.length}
    <div class="track" style:--flow={'var(--' + track + ')'}>
      <strong>{label}</strong>
      <div class="rail" aria-hidden="true">
        {#each periods as b}
          {#each segments(b) as [left, right]}
            <div
              class={['band', { uncertain: b.priceAUDPerKWh === null }]}
              style:left={(left / 1440) * 100 + '%'}
              style:width={((right - left) / 1440) * 100 + '%'}
            >
              <span class={b.priceAUDPerKWh === '0' ? 'zero' : ''}>
                {b.priceAUDPerKWh === null ? '?' : cents(b.priceAUDPerKWh)}
              </span>
            </div>
          {/each}
        {/each}
      </div>
      <span class="visually-hidden">
        {#each periods as b}
          {b.from}–{b.until} · {b.priceAUDPerKWh === null
            ? 'Price unconfirmed'
            : cents(b.priceAUDPerKWh) + '/kWh'}
          {b.kWh === null ? '' : ' · ' + energy(b.kWh)}.
        {/each}
      </span>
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
    margin-top: 0.25rem;
  }
  strong {
    color: var(--flow);
  }
  .rail {
    height: 1.55rem;
    position: relative;
    background:
      linear-gradient(to right, var(--rule) 1px, transparent 1px) 0 0 / 12.5% 100%,
      var(--tint);
    border-radius: 0.3rem;
    overflow: hidden;
  }
  .band {
    position: absolute;
    top: 0;
    bottom: 0;
    display: grid;
    place-items: center;
    background: var(--flow);
    color: var(--surface);
    border-radius: 0.25rem;
    font-weight: 700;
    container-type: inline-size;
  }
  .uncertain {
    background: repeating-linear-gradient(125deg, var(--tint) 0 4px, var(--surface) 4px 8px);
    border: 2px dashed var(--flow);
    color: var(--ink);
  }
  .band span {
    white-space: nowrap;
    font-size: clamp(0.75rem, 25cqi, 0.8125rem);
  }
  @container (max-width: 2.72rem) {
    .band:not(.uncertain) span:not(.zero) {
      display: none;
    }
  }
  @container (max-width: 1.25rem) {
    .band span {
      display: none;
    }
  }
  @media (forced-colors: active) {
    .band {
      border: 2px solid CanvasText;
    }
    .uncertain {
      border-style: dashed;
    }
  }
</style>
