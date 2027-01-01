<script lang="ts">
  import { timelineTracks } from './clock.ts'
  import { cents, exportLabel, describePrice, priceStyle, type PriceBand } from './prices.ts'
  import type { tariffLabel } from './names.ts'
  let {
    bands,
    showBuyGap = false,
    tariff,
  }: {
    bands: PriceBand[]
    showBuyGap?: boolean
    tariff?: ReturnType<typeof tariffLabel>
  } = $props()
  let lines = $derived(timelineTracks(bands))
  let example = $derived(bands.find((band) => band.exampleDate)?.exampleDate)
  function rate(band: PriceBand, separate: boolean) {
    if (!separate) return describePrice(band)
    return (band.stored ? 'Stored solar only · ' : 'Direct solar · ') + describePrice(band)
  }
</script>

{#snippet trackLabel(label: string)}
  {#if label === 'Buy' && tariff}
    <span class="buy">
      <strong>Buy</strong>
      <span title={tariff} aria-hidden="true">{tariff === 'Single rate' ? 'Single' : 'TOU'}</span>
      <span class="visually-hidden">{tariff}</span>
    </span>
  {:else}
    <strong>{label}</strong>
  {/if}
{/snippet}

{#if example}<small>Rates vary · Example for {example}</small>{/if}
{#if showBuyGap && !lines.some((line) => line.label === 'Buy')}
  <div class="track">
    {@render trackLabel('Buy')}
    <div class="rail gap"><span class="visually-hidden">No purchase rates shown.</span></div>
  </div>
{/if}
{#each lines as { label, drawn, gaps, separate } (label)}
  <div class="track">
    {@render trackLabel(label)}
    <div class="rail gap" aria-hidden="true">
      {#each drawn as { band, ranges } (band)}
        {const tier = $derived(exportLabel(band))}
        {#each ranges as [left, right] (left)}
          <div
            class={['band', priceStyle(band)]}
            title={rate(band, separate)}
            style:left={(left / 1440) * 100 + '%'}
            style:width={((right - left) / 1440) * 100 + '%'}
          >
            {#if band.priceAUDPerKWh === null}
              <span class="question">?</span>
            {:else if tier}
              <span class="tier">
                <span class="full">{tier.exact}{band.boost ? '*' : ''}</span>
                <span class="brief">{tier.compact}{band.boost ? '*' : ''}</span>
                <span>{tier.limit}</span>
              </span>
            {:else if priceStyle(band) === 'free' && band.tier?.firstKWh}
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
    <span class="visually-hidden">
      {drawn.map(({ band }) => rate(band, separate)).join('. ')}{#if gaps.length}. No rate shown for {gaps.join(
          ', ',
        )}.{/if}
    </span>
  </div>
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
  .buy {
    display: grid;
    line-height: 1;
    gap: 0.08rem;
  }
  .buy [title] {
    font-size: 0.6875rem;
    font-weight: 800;
    color: var(--secondary);
  }
  .rail {
    height: 1.65rem;
    position: relative;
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
  .tier {
    text-align: center;
    font-size: 0.75rem;
    max-width: 100%;
    min-width: 0;
  }
  .tier span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tier .brief {
    display: none;
  }
  @container (width < 4.5rem) {
    .tier .full {
      display: none;
    }
    .tier .brief {
      display: block;
    }
    .tier {
      font-size: clamp(0.6rem, 27cqi, 0.75rem);
      letter-spacing: -0.025em;
      word-spacing: -0.12em;
    }
  }
  /* Keep two digits and the kWh unit inside a three-hour phone band. */
  @container (width < 2.5rem) {
    .tier {
      max-width: 116%;
      transform: scaleX(0.85);
    }
  }
  .missing {
    border: 2px dashed var(--secondary);
  }
  .compact {
    display: none;
  }
  /* Wider fallback fonts need more room for “Free 24 kWh”. Use the band's
     digit width as well as the text size before stacking or dropping the cap. */
  @container (max-width: max(5.5rem, 10.5ch)) {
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
  @container (max-width: max(2.85rem, 5.5ch)) {
    .allowance span {
      display: none;
    }
  }
  @container (max-width:2.85rem) {
    .compact {
      font-size: 0.688rem;
    }
  }
  @container (max-width:1.8rem) {
    .band > span:not(.question) {
      display: none;
    }
  }
  @container (max-width: 0.65rem) {
    .question {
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
