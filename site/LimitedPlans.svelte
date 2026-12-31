<script lang="ts">
  import { planName } from './ui/savings.ts'
  import { realPlans } from './catalogue.js'
  import type { Snippet } from 'svelte'
  import EnketHeader from './ui/EnketHeader.svelte'
  import type { Model } from './model.ts'
  import type { Row } from './model.ts'
  import LimitedOffer from './LimitedOffer.svelte'
  let {
    tools,
    reference,
    postcode,
    distributor,
    area,
    comparison,
    catalogueNotice,
    onchangehome,
  }: {
    tools?: Snippet<[Row]>
    reference?: Snippet
    postcode: string
    distributor: string
    area?: string
    comparison: Model
    catalogueNotice?: Snippet
    onchangehome: () => void
  } = $props()
  let heading: HTMLHeadingElement
  let home = $derived(comparison.assumptions)

  export function focusHeading() {
    heading.focus({ preventScroll: true })
  }
</script>

<EnketHeader location={postcode + ' · ' + distributor} {onchangehome} />
<main>
  <h1 tabindex="-1" bind:this={heading}>
    {comparison.listings?.length && !Object.keys(comparison.versions).length
      ? 'Check unpriced plans'
      : 'Compare plans'}
  </h1>
  {@render catalogueNotice?.()}
  <p>
    {home.solar ? home.solarKW + ' kW solar' : 'No solar'} · {home.battery
      ? home.usableKWh + ' kWh usable battery'
      : 'No battery'}
  </p>
  {#if comparison.gaps}
    <aside aria-label="Other tariffs">
      <h2>Other tariffs to check</h2>
      <p>These options are outside the cost comparison.</p>
      <ul>
        {#each comparison.gaps as gap}<li>{gap}</li>{/each}
      </ul>
    </aside>
  {/if}
  {@render reference?.()}
  {#each comparison.comparison.matchingKeys as key (key)}
    {let version = $derived(comparison.versions[key]!)}
    {let row = $derived({ ...version, label: planName(comparison, version) })}
    <article aria-label={row.label}>
      <p class="network">
        {distributor}{area ? ' · ' + area : ''}
      </p>
      <h2>{row.label}</h2>
      {#if tools}{@render tools(row)}{/if}
      <LimitedOffer {row} {home} />
    </article>
  {/each}
  <p>
    {realPlans ? 'Private sample of real plans' : 'Fictional example only'} · Eligibility unconfirmed
  </p>
</main>

<style>
  aside {
    padding: 1rem;
    background: var(--tint);
    border-radius: var(--radius);
    margin-block: 1rem;
  }
  aside h2 {
    font-size: 1.05rem;
  }
  ul {
    padding-left: 1.1rem;
  }
  li {
    margin-top: 0.5rem;
  }
  main {
    max-width: 40rem;
    margin: 3rem auto;
    padding-inline: var(--gutter);
  }
  h1,
  h2 {
    line-height: 1.15;
    letter-spacing: -0.035em;
    margin-bottom: 0.45rem;
  }
  article {
    margin-block: 1.5rem 1rem;
    padding: clamp(1rem, 4vw, 2rem);
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
  }
  p {
    color: var(--secondary);
  }
  .network {
    font-weight: 750;
    margin-bottom: 0.35rem;
  }
</style>
