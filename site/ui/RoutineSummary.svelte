<script lang="ts">
  type Fact = {
    label: string
    value: string
    cost?: string
    note?: string
    key?: string
    saving?: string | undefined
    close?: boolean
  }
  let {
    title,
    facts,
    notice,
    closePair,
    annualCredit = false,
    onopen,
    source,
  }: {
    title: string
    facts: [Fact, Fact, Fact]
    notice?: string | undefined
    closePair?: string | undefined
    annualCredit?: boolean
    source?: string | undefined
    onopen?: (key: string) => void
  } = $props()
  const periods = ['over the year', 'over Oct–Mar', 'over Apr–Sep']
</script>

<section aria-label={title} aria-live="polite" aria-atomic="true">
  {#if notice}<p class="notice">{notice}</p>{/if}
  <dl>
    {#each facts as fact, i (fact.label)}
      <div>
        <dt>{fact.label}</dt>
        <dd>
          {let key = $derived(fact.key)}
          <strong>
            {#if key && onopen}
              <button
                type="button"
                aria-label={'Open ' + fact.value + ' details · ' + fact.label}
                onclick={() => onopen?.(key)}
              >
                {fact.value}<svg
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path d="M5 2l6 6-6 6" />
                </svg>
              </button>
            {:else}<b>{fact.value}</b>{/if}
          </strong>
          {#if fact.cost}
            {' '}<span class="cost">{fact.cost}</span>{/if}
          {#if fact.saving}
            <span class="saving">
              <b>{fact.saving}</b>{#if fact.saving !== 'Current plan'}
                <span>
                  {' '}{periods[i]}{#if source}<span class="source">{' '}vs {source}</span>{/if}
                </span>{/if}
            </span>
          {/if}
          {#if fact.close}<span class="note">Close estimate</span>{/if}
          {#if fact.note}<span class="note">{fact.note}</span>{/if}
        </dd>
      </div>
    {/each}
  </dl>
  {#if closePair}
    <p class="guidance">
      <b>Close yearly estimates</b> · {closePair}
      Try changing winter consumption in Household settings to see if the order changes.
    </p>
  {/if}
  <!-- Once there is a bill comparison, leave the refund check in the plan details. -->
  {#if annualCredit && !source}
    <p class="guidance">
      This yearly credit assumes you qualify for the listed rates. Check how the retailer handles
      excess credit before counting on a refund.
    </p>
  {/if}
</section>

<style>
  .guidance {
    margin-top: 0.4rem;
    padding-inline: 0.25rem;
    font-size: 0.9rem;
    line-height: 1.4;
  }
  .notice {
    font-weight: 750;
    color: var(--check);
    font-size: 0.94rem;
    margin-bottom: 0.5rem;
  }
  dl {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    background: var(--green);
    color: var(--surface);
    border-radius: var(--radius);
    padding: 0.95rem 0;
    line-height: 1.3;
  }
  div {
    padding: 0 1.5rem;
    position: relative;
    min-height: 2.75rem;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-content: start;
    align-items: baseline;
  }
  div + div {
    border-left: 1px solid #ffffff50;
  }
  /* Share the heading line with the price. The name always gets the full
     width below it, even when a credit adds a sign or another digit. */
  dt {
    grid-area: 1 / 1 / auto / -1;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.075em;
    font-weight: 850;
    color: var(--sun);
  }
  div:first-child dt {
    color: var(--annual);
  }
  div:last-child dt {
    color: var(--winter);
  }
  div:has(.cost) dt {
    grid-column: 1;
  }
  dd {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
  }
  dd:has(.cost) {
    grid-row: 1;
  }
  dd > * {
    grid-column: 1 / -1;
  }
  strong {
    margin: 0.2rem 0;
    font-size: 1.45rem;
    letter-spacing: -0.025em;
    font-weight: 820;
  }
  button {
    display: flex;
    align-items: center;
    gap: 0.2rem;
    min-width: 0;
    text-align: left;
    letter-spacing: inherit;
    text-wrap: balance;
  }
  button::after {
    content: '';
    position: absolute;
    inset: -0.25rem 0;
  }
  button:hover {
    text-decoration: underline;
  }
  button:focus-visible {
    outline-color: var(--sun);
    box-shadow: none;
  }
  svg {
    width: 0.65em;
    flex: none;
  }
  .cost {
    grid-area: 1 / 2;
    justify-self: end;
    white-space: nowrap;
    font-size: 1.12rem;
    font-weight: 750;
    letter-spacing: 0;
  }
  .note,
  .saving {
    display: block;
    font-size: 0.935rem;
  }
  .saving > span {
    color: #d4eae2;
  }
  @container (max-width:62rem) {
    dl {
      text-align: center;
      grid-template-columns: repeat(3, 1fr);
    }
    div {
      padding: 0 0.65rem;
      grid-template-columns: 1fr;
      grid-row: span 2;
      grid-template-rows: subgrid;
      align-items: start;
    }
    dd:has(.cost) {
      grid-row: 2;
    }
    strong {
      font-size: 1.14rem;
    }
    button {
      margin-inline: auto;
      text-align: center;
    }
    .cost {
      grid-column: 1;
      justify-self: center;
      font-size: 0.98rem;
    }
    .saving > span {
      display: block;
    }
    .saving,
    .note {
      font-size: 0.84rem;
    }
    .source {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
  }
  @container (max-width:35rem) {
    dl {
      padding: 0.3125rem 0;
    }
    div {
      padding: 0 0.35rem;
    }
    dt {
      font-size: 0.71rem;
    }
    strong {
      font-size: 1.045rem;
      margin: 0.125rem 0;
    }
    button {
      gap: 0.05rem;
    }
    .cost {
      font-size: 0.83rem;
    }
    .saving,
    .note {
      font-size: 0.78rem;
    }
    .saving > span {
      font-size: 0.735rem;
    }
  }
  @container (max-width:22rem) {
    div {
      padding: 0 0.15rem;
    }
    strong {
      font-size: 0.92rem;
    }
    .cost,
    .saving {
      font-size: 0.74rem;
    }
  }
  @container (max-width:19rem) {
    dl {
      display: block;
      padding: 0.2rem 0.6rem;
    }
    div {
      display: block;
      padding: 0.55rem 0;
    }
    div + div {
      border: 0;
      border-top: 1px solid #ffffff50;
    }
  }
</style>
