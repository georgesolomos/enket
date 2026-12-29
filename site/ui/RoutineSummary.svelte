<script lang="ts">
  type Fact = { label: string; value: string; note: string }
  let {
    title,
    choice,
    midday,
    extra,
    check,
  }: { title: string; choice: Fact; midday: Fact; extra: Fact; check: string } = $props()
</script>

<section aria-label={title} aria-live="polite" aria-atomic="true">
  <dl>
    {#each [choice, midday, extra] as fact}
      <div>
        <dt>{fact.label}</dt>
        <dd><strong>{fact.value}</strong> <span>{fact.note}</span></dd>
      </div>
    {/each}
  </dl>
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
    grid-template-columns: 0.85fr 1fr 1fr;
    padding: 1.15rem 0;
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
  dd strong {
    display: block;
    font-size: 1.45rem;
    letter-spacing: -0.025em;
    line-height: 1.3;
    margin: 0.2rem 0;
  }
  dd span {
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
      margin-bottom: 0.8rem;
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
    dd span,
    p {
      font-size: 0.875rem;
    }
    dd span {
      display: inline-block;
    }
    dt {
      font-size: 0.7rem;
    }
    p {
      padding: 0.65rem 0.85rem;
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
