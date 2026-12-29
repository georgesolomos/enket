<script lang="ts">
  import { tick } from 'svelte'
  import { newPeriod, title, days, limits, type Side, type DraftPeriod } from './household.ts'
  const id = $props.id()
  let {
    side,
    rows = $bindable(),
    error,
  }: { side: Side; rows: DraftPeriod[]; error: (i: number) => string } = $props()
  let button: HTMLButtonElement
  async function add() {
    rows.push(newPeriod())
    await tick()
    document.getElementById(id + '-' + (rows.length - 1))?.focus()
  }
  async function remove(i: number) {
    rows.splice(i, 1)
    await tick()
    button.focus()
  }
</script>

<section>
  <h3>{title[side]} periods</h3>
  {#each rows as row, i (row)}
    <fieldset>
      <legend>{title[side]} {i + 1}</legend>
      <div class="grid">
        <label>
          From<input
            class="entry-input"
            id={id + '-' + i}
            type="time"
            bind:value={row.from}
            aria-invalid={!!error(i)}
            aria-describedby={error(i) ? id + '-' + i + '-issue' : undefined}
          />
        </label>
        <label>Until<input class="entry-input" type="time" bind:value={row.until} /></label>
        {#if row.from && row.until && row.from > row.until}<p>Ends the next day.</p>{/if}
        <label>
          Rate ($/kWh)<input class="entry-input" inputmode="decimal" bind:value={row.price} />
        </label>
        <label>
          Days<select class="entry-input" bind:value={row.days}>
            {#each Object.entries(days) as [k, v]}<option value={k}>{v}</option>{/each}
          </select>
        </label>
        <label class="wide">
          Allowance<select class="entry-input" bind:value={row.limit}>
            {#each Object.entries(limits) as [k, v]}<option value={k}>{v}</option>{/each}
          </select>
        </label>
        {#if row.limit === 'limited'}
          <label>
            First (kWh)<input class="entry-input" inputmode="decimal" bind:value={row.first} />
          </label>
          <label>
            Then ($/kWh)<input class="entry-input" inputmode="decimal" bind:value={row.excess} />
          </label>
        {/if}
      </div>
      {#if error(i)}<p class="entry-error" role="alert" id={id + '-' + i + '-issue'}>
          {error(i)}
        </p>{/if}
      <button type="button" onclick={() => remove(i)}>Remove {title[side]} period {i + 1}</button>
    </fieldset>
  {/each}
  <button type="button" bind:this={button} onclick={add}>Add time period · {title[side]}</button>
</section>

<style>
  section {
    margin: 1rem 0;
  }
  h3,
  legend,
  button {
    font-size: 0.95rem;
    font-weight: 800;
    color: var(--green);
  }
  fieldset {
    min-width: 0;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    padding: 0.65rem;
    margin: 0.5rem 0;
    background: var(--tint);
  }
  .grid {
    display: grid;
    gap: 0.5rem;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  label,
  p {
    font-size: 0.9rem;
    font-weight: 700;
    min-width: 0;
  }
  input,
  select {
    margin-top: 0.25rem;
    max-width: 100%;
  }
  p,
  .wide {
    grid-column: 1/-1;
  }
  button {
    min-height: 2.75rem;
    text-align: left;
  }
  button:hover {
    text-decoration: underline;
  }
  @container (width < 23rem) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
