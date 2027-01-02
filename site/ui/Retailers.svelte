<script lang="ts">
  import { retailerName } from './names.ts'
  let { brands, hidden = $bindable() }: { brands: Map<string, number>; hidden: string[] } = $props()
  let opened = $state(false)
  let search = $state('')
  let options = $derived(
    [...brands]
      .map(([id, count]) => ({ id, count, name: retailerName(id) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'en-AU')),
  )
  let matches = $derived(
    options.filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase())),
  )
  let total = $derived(options.filter(({ id }) => hidden.includes(id)).length)
  function toggle(id: string) {
    hidden = hidden.includes(id) ? hidden.filter((k) => k !== id) : [...hidden, id]
  }
</script>

<button
  type="button"
  aria-haspopup="dialog"
  onclick={() => {
    search = ''
    opened = true
  }}
>
  Retailers{total ? ' · ' + total + ' hidden' : ''}
</button>
{#if opened}
  <dialog
    {@attach (dialog) => dialog.showModal()}
    onclose={() => (opened = false)}
    aria-label="Retailers"
  >
    <form method="dialog">
      <header>
        <h2>Retailers</h2>
        <span>{total} hidden</span>
      </header>
      <div class="search">
        <svg
          viewBox="0 0 24 24"
          width="19"
          height="19"
          stroke="currentColor"
          fill="none"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
        </svg>
        <input
          class="entry-input"
          type="search"
          aria-label="Search retailers"
          placeholder="Search retailers"
          bind:value={search}
        />
      </div>
      <div class="columns">
        <p role="status">
          {matches.length}
          {matches.length === 1 ? 'retailer' : 'retailers'}
          <span class="visually-hidden"> · {total} hidden</span>
        </p>
        <span>Plans</span>
      </div>
      <div class="brands" style:--rows={Math.min(options.length, 8)}>
        {#each matches as item (item.id)}
          <label>
            <input
              type="checkbox"
              aria-label={item.name + ' (' + item.count + ')'}
              checked={!hidden.includes(item.id)}
              onchange={() => toggle(item.id)}
            />
            {item.name}
            <span>{item.count}</span>
          </label>
        {:else}
          <p>No retailers found</p>
        {/each}
      </div>
      <footer>
        <button type="button" onclick={() => (hidden = [])}>Show all retailers</button>
        <button type="submit">Done</button>
      </footer>
    </form>
  </dialog>
{/if}

<style>
  dialog {
    margin: auto;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--ink);
    width: min(26rem, 92vw);
    padding: 0;
    box-shadow: 0 1rem 3rem #102d3926;
  }
  dialog::backdrop {
    background: #102d3970;
  }
  form {
    --inset: clamp(1rem, 4vw, 1.5rem);
    padding: 1.25rem var(--inset) 0.875rem;
  }
  header,
  .columns,
  footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  h2 {
    font-size: 1.375rem;
    font-weight: 800;
  }
  header span,
  .columns,
  label span {
    color: var(--secondary);
    font-size: 0.875rem;
    font-weight: 700;
  }
  .search {
    position: relative;
    margin-block: 1rem;
    color: var(--secondary);
  }
  svg {
    position: absolute;
    top: 50%;
    left: 0.875rem;
    transform: translateY(-50%);
    pointer-events: none;
  }
  .search input {
    appearance: none;
    padding-left: 2.5rem;
  }
  .search input:focus-visible {
    border-color: var(--green);
    outline: 2px solid var(--green);
    outline-offset: -2px;
    box-shadow: 0 0 0 3px var(--tint);
  }
  .columns {
    padding-bottom: 0.5rem;
    border-bottom: 1px solid var(--rule);
  }
  .brands {
    height: min(calc(var(--rows) * 2.875rem), 45dvh);
    overflow: auto;
    overscroll-behavior: contain;
    margin-inline: -0.5rem;
  }
  .brands p {
    padding: 0.75rem;
    text-align: center;
    color: var(--secondary);
  }
  label {
    min-height: 2.875rem;
    padding: 0.375rem 0.5rem;
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 0.75rem;
    font-weight: 600;
    border-radius: var(--field-radius);
  }
  label:hover,
  label:focus-within {
    background: var(--tint);
  }
  .brands label:has(input:focus-visible) {
    outline: 2px solid var(--green);
    outline-offset: -2px;
    box-shadow: none;
  }
  .brands input:focus-visible {
    outline: none;
    box-shadow: none;
  }
  input[type='checkbox'] {
    width: 1.125rem;
    height: 1.125rem;
    margin: 0;
    accent-color: var(--green);
    cursor: pointer;
  }
  footer {
    border-top: 1px solid var(--rule);
    padding-top: 0.875rem;
  }
  button {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    padding: 0.4rem 0.75rem;
    border: 1px solid var(--rule);
    border-radius: 1.5rem;
    color: var(--green);
    font-weight: 750;
    font-size: 0.875rem;
    justify-content: center;
    overflow-wrap: anywhere;
  }
  button:hover {
    background: var(--tint);
  }
  footer button {
    border: 0;
    font-size: 0.9375rem;
  }
  footer button[type='button'] {
    margin-left: -0.75rem;
  }
  footer button[type='submit'] {
    padding-inline: 1.5rem;
    background: var(--green);
    color: var(--surface);
  }
  footer button[type='submit']:hover {
    background: var(--ink);
  }
</style>
