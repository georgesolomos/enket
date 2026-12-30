<script lang="ts">
  import type { ComponentProps } from 'svelte'
  import ChargingInstructions from './ChargingInstructions.svelte'
  import RetailerCheck from './RetailerCheck.svelte'

  type Fact = { label: string; value: string; cost?: string; note: string }
  let {
    title,
    stay,
    facts,
    check,
    charging,
  }: {
    title: string
    stay?: string | undefined
    facts: [Fact, Fact, Fact]
    check?: string | undefined
    charging?: ComponentProps<typeof ChargingInstructions>
  } = $props()
</script>

<section aria-label={title} aria-live="polite" aria-atomic="true">
  {#if stay}
    <p class="stay">Staying on {stay} costs less than every priced alternative shown.</p>
  {/if}
  <dl>
    {#each facts as fact}
      <div>
        <dt>{fact.label}</dt>
        <dd>
          <strong>
            {fact.value}{#if fact.cost}{' '}
              <span class="cost">{fact.cost}</span>{/if}
          </strong> <span class="note">{fact.note}</span>
        </dd>
      </div>
    {/each}
  </dl>
  {#if charging}<ChargingInstructions {...charging} />{/if}
  {#if check}<RetailerCheck message={check} />{/if}
</section>

<style>
  section {
    --routine-radius: 0px;
    border-radius: var(--radius);
    overflow: hidden;
  }
  .stay {
    background: var(--green);
    color: var(--surface);
    font-weight: 800;
    padding: 0.85rem 1.25rem;
    border-bottom: 1px solid color-mix(in srgb, var(--surface) 30%, transparent);
  }
  dl {
    background: var(--green);
    color: var(--surface);
    display: grid;
    grid-template-columns: 1fr 1.1fr 1fr;
    padding: 1rem 0;
  }
  div {
    padding: 0 1.5rem;
  }
  div + div {
    border-left: 1px solid color-mix(in srgb, var(--surface) 30%, transparent);
  }
  dt {
    font-size: 0.8rem;
    letter-spacing: 0.075em;
    text-transform: uppercase;
    font-weight: 800;
    color: var(--sun);
  }
  div:first-child dt {
    color: var(--annual);
  }
  div:last-child dt {
    color: var(--winter);
  }
  .cost {
    display: inline-block;
    white-space: nowrap;
  }
  .cost::before {
    content: '· ';
  }
  dd strong {
    display: block;
    font-size: 1.45rem;
    letter-spacing: -0.025em;
    line-height: 1.3;
    margin: 0.2rem 0;
  }
  dd .note {
    font-size: 0.9375rem;
  }
  @container (max-width: 55rem) {
    dl {
      grid-template-columns: 1fr 1fr;
      padding: 0.9rem 0;
    }
    div {
      padding: 0 0.85rem;
    }
    div:first-child {
      grid-column: 1/-1;
      margin-bottom: 0.65rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    div:first-child dd {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.3rem;
    }
    div:first-child dd strong {
      margin: 0;
    }
    dd {
      line-height: 1.3;
    }
    div:nth-child(2) {
      border: 0;
    }
    div:first-child strong {
      display: inline-block;
      margin-right: 0.4rem;
    }
    dd strong {
      font-size: 1.125rem;
    }
    dd .note {
      font-size: 0.875rem;
      display: inline-block;
    }
    dt {
      font-size: 0.7rem;
    }
  }
  @container (max-width: 35rem) {
    .cost {
      display: block;
    }
    .cost::before {
      content: none;
    }
    dl {
      padding: 0.7rem 0;
    }
    dd strong {
      font-size: 1.025rem;
    }
    div:first-child {
      margin-bottom: 0.45rem;
    }
    dd .note {
      font-size: 0.825rem;
      line-height: 1.35;
    }
  }
  @container (max-width: 19rem) {
    dl {
      display: block;
    }
    div + div {
      border: 0;
      margin-top: 0.75rem;
    }
  }
</style>
