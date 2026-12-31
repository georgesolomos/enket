<script lang="ts">
  import { tick } from 'svelte'
  import {
    newPeriod,
    title,
    days,
    type Side,
    type DraftPeriod,
    type PeriodIssue,
  } from './household.ts'
  import { swatch, dollars } from './bill-input.ts'
  import { cents } from './prices.ts'

  const id = $props.id()
  let {
    side,
    base,
    rows = $bindable(),
    active,
    issue,
    change,
  }: {
    side: Side
    base: string
    rows: DraftPeriod[]
    active: DraftPeriod | undefined
    issue: PeriodIssue | undefined
    change: (row?: DraftPeriod) => boolean
  } = $props()
  let button: HTMLButtonElement
  let first = $state<HTMLInputElement>()
  let list: HTMLDivElement

  function validation(field: PeriodIssue['field']) {
    return {
      'aria-invalid': issue?.field === field,
      'aria-describedby': issue?.field === field ? id + '-error' : undefined,
    }
  }

  function setPrice(row: DraftPeriod, value: string) {
    row.price = value
    if (row.limit === 'uncapped' && swatch(side, row, base) !== 'free') row.limit = 'standard'
  }

  async function add() {
    if (!change()) return
    rows.push(newPeriod())
    change(rows.at(-1))
    await tick()
    first?.focus()
  }
  async function toggle(row: DraftPeriod) {
    const closing = row === active
    if (!change(closing ? undefined : row)) return
    await tick()
    if (closing)
      list.querySelectorAll<HTMLButtonElement>('button[aria-expanded]')[rows.indexOf(row)]?.focus()
    else first?.focus()
  }
  async function remove(index: number) {
    rows.splice(index, 1)
    change()
    await tick()
    button.focus()
  }
</script>

<div class="rows" bind:this={list}>
  {#each rows as row, i (row)}
    {const expanded = $derived(row === active)}
    {const colour = $derived(swatch(side, row, base))}
    {const free = $derived(colour === 'free')}
    {const overnight = $derived(row.from && row.until && row.from > row.until)}
    <div class={['period', { expanded }]}>
      <button type="button" class="summary" aria-expanded={expanded} onclick={() => toggle(row)}>
        <span aria-hidden="true" class={['swatch', colour]}></span>
        <span class="times">
          <span class="visually-hidden">{title[side]} period {i + 1} </span>
          {#if row.from && row.until}
            {row.from}–{row.until}{overnight ? ' next day' : ''}
          {:else}
            New {title[side]} period
          {/if}
          <span class="days">{days[row.days]}</span>
        </span>
        <strong>
          {#if free}Free{:else if colour !== 'missing'}{cents(dollars(row.price))}{/if}
        </strong>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path stroke="currentColor" stroke-width="2" fill="none" d="M3 6l5 5 5-5" />
        </svg>
        {#if !expanded && row.limit === 'limited'}
          <span class="cap">First {row.first} kWh, then {cents(dollars(row.excess))}/kWh</span>
        {:else if !expanded && row.limit === 'uncapped'}
          <span class="cap">No cap</span>
        {/if}
      </button>
      {#if expanded}
        <div class="grid">
          <label>
            From<input
              class="entry-input"
              bind:this={first}
              type="time"
              bind:value={row.from}
              {...validation('from')}
            />
          </label>
          <label>
            Until<input
              class="entry-input"
              type="time"
              bind:value={row.until}
              {...validation('until')}
            />
          </label>
          {#if issue}<p id={id + '-error'} class="entry-error" role="alert">{issue.message}</p>{/if}
          {#if overnight}<p class="wide">Ends the next day.</p>{/if}
          <label>
            Rate (¢/kWh)<input
              class="entry-input"
              inputmode="decimal"
              bind:value={() => row.price, (value) => setPrice(row, value)}
              {...validation('price')}
            />
          </label>
          <label>
            Days<select class="entry-input" bind:value={row.days}>
              {#each Object.entries(days) as [key, label]}<option value={key}>
                  {label}
                </option>{/each}
            </select>
          </label>
          {#if free}
            <fieldset class="wide">
              <legend>Is there a limit on free electricity?</legend>
              <label>
                <input
                  type="radio"
                  name={id}
                  value="uncapped"
                  bind:group={row.limit}
                  {...validation('limit')}
                />No cap
              </label>
              <label>
                <input
                  type="radio"
                  name={id}
                  value="limited"
                  bind:group={row.limit}
                  {...validation('limit')}
                />Set a limit
              </label>
              <p>The house uses the allowance before the battery.</p>
            </fieldset>
          {:else}
            <button
              class="wide"
              type="button"
              onclick={() => (row.limit = row.limit === 'limited' ? 'standard' : 'limited')}
            >
              {row.limit === 'limited' ? 'Remove cap' : '+ Add a cap'}
            </button>
          {/if}
          {#if row.limit === 'limited'}
            <label>
              First (kWh)<input
                class="entry-input"
                inputmode="decimal"
                bind:value={row.first}
                {...validation('first')}
              />
            </label>
            <label>
              Then (¢/kWh)<input
                class="entry-input"
                inputmode="decimal"
                bind:value={row.excess}
                {...validation('excess')}
              />
            </label>
          {/if}
          <div class="wide actions">
            <button class="remove" type="button" onclick={() => remove(i)}>
              Remove <span class="visually-hidden">{title[side]} </span>period<span
                class="visually-hidden"
              >
                {i + 1}
              </span>
            </button>
            <button class="done" type="button" onclick={() => toggle(row)}>Done</button>
          </div>
        </div>
      {/if}
    </div>
  {/each}
</div>
<button type="button" class="add" bind:this={button} onclick={add}>
  <span aria-hidden="true">+</span> Add time period<span class="visually-hidden">
    · {title[side]}
  </span>
</button>

<style>
  .rows:not(:empty) {
    margin-top: 0.75rem;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
  }
  .period + .period {
    border-top: 1px solid var(--rule);
  }
  .expanded {
    background: var(--tint);
    border-radius: var(--radius);
  }
  button {
    min-height: 2.75rem;
    text-align: left;
    font-size: 0.9rem;
    font-weight: 800;
    color: var(--green);
  }
  button:hover {
    text-decoration: underline;
  }
  .summary {
    display: grid;
    width: 100%;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 0.15rem 0.65rem;
    padding: 0.65rem 0.85rem;
    color: var(--ink);
    line-height: 1.35;
    border-radius: var(--radius);
  }
  .summary:hover {
    background: var(--tint);
    text-decoration: none;
  }
  .summary:focus-visible {
    position: relative;
    z-index: 1;
  }
  strong {
    font-size: 1rem;
    max-width: 9rem;
  }
  .times {
    display: flex;
    gap: 0.1rem 0.65rem;
    flex-wrap: wrap;
    align-items: center;
  }
  .swatch {
    width: 0.85rem;
    height: 0.85rem;
    border-radius: 0.25rem;
    border: 1px solid rgb(18 61 56 / 18%);
  }
  .days,
  .cap,
  p {
    font-weight: 600;
    font-size: 0.82rem;
    color: var(--secondary);
  }
  .cap {
    grid-column: 2/-1;
  }
  .expanded svg {
    transform: rotate(180deg);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.65rem;
    padding: 0.25rem 0.85rem 0.75rem;
  }
  label,
  legend {
    font-size: 0.875rem;
    font-weight: 800;
    min-width: 0;
  }
  /* The editable field already has a focus ring. */
  .grid label:has(.entry-input:focus-visible) {
    outline: none;
    box-shadow: none;
  }
  .entry-input {
    margin-top: 0.25rem;
    max-width: 100%;
  }
  .wide {
    grid-column: 1/-1;
  }
  fieldset {
    min-width: 0;
    border: 0;
    padding: 0;
  }
  fieldset label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.75rem;
    margin-right: 0.875rem;
  }
  input[type='radio'] {
    margin: 0;
    accent-color: var(--green);
    width: 1.1rem;
    height: 1.1rem;
  }
  .actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .remove {
    color: var(--error);
  }
  .done {
    background: var(--green);
    color: var(--surface);
    padding: 0.4rem 1rem;
    border-radius: var(--field-radius);
  }
  .add {
    margin-top: 0.2rem;
  }
  .add span:first-child {
    font-size: 1.1rem;
  }
  @container (width < 21rem) {
    .summary {
      gap: 0.15rem 0.45rem;
      padding: 0.65rem;
    }
    .days {
      width: 100%;
    }
    .grid {
      padding: 0.25rem 0.55rem 0.65rem;
      gap: 0.5rem;
    }
    .entry-input {
      padding-inline: 0.35rem;
    }
    strong {
      max-width: 5.5rem;
    }
  }
  @container (width < 18rem) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @container (width < 15rem) {
    .summary {
      grid-template-columns: auto minmax(0, 1fr) auto;
    }
    strong {
      grid-column: 2;
    }
    svg {
      grid-column: 3;
      grid-row: 1;
    }
  }
</style>
