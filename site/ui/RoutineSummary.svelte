<script lang="ts">
  import type { Snippet } from 'svelte'
  type Fact = { label: string; value: string; cost?: string; note: string }
  let {
    title,
    facts,
    check,
    children,
  }: { title: string; facts: [Fact, Fact, Fact]; check: string; children?: Snippet } = $props()
</script>

<section aria-label={title} aria-live="polite" aria-atomic="true">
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
  {#if children}
    <aside aria-label="Charging instructions">{@render children()}</aside>
  {/if}
  <p>
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
    >
      <circle cx="10" cy="10" r="8.5" /><path stroke-linecap="round" d="M10 9v5M10 5.8v.3" />
    </svg>
    <span><strong>Check first</strong> · {check}</span>
  </p>
</section>

<style>
  section {
    border-radius: var(--radius);
    overflow: hidden;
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
  aside {
    background: var(--green);
    color: var(--surface);
    padding: 0.7rem 1.5rem;
    border-top: 1px solid color-mix(in srgb, var(--surface) 30%, transparent);
  }
  aside :global(strong) {
    color: var(--sun);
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
  p {
    background: var(--check-bg);
    color: var(--check);
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    padding: 0.75rem 1.5rem;
  }
  svg {
    width: 1.15rem;
    flex: none;
    margin-top: 0.16rem;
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
    aside {
      padding: 0.65rem 0.85rem;
      font-size: 0.875rem;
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
    dd .note,
    p {
      font-size: 0.875rem;
    }
    dd .note {
      display: inline-block;
    }
    dt {
      font-size: 0.7rem;
    }
    p {
      padding: 0.65rem 0.85rem;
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
    dd .note,
    aside,
    p {
      font-size: 0.825rem;
      line-height: 1.35;
    }
    aside,
    p {
      padding: 0.55rem 0.85rem;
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
