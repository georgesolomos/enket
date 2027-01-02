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
      <h2>Retailers</h2>
      <label>Search retailers<input type="search" bind:value={search} /></label>
      <p role="status">{total} hidden · {matches.length} found</p>
      <div class="brands">
        {#each matches as item (item.id)}
          <label>
            <input
              type="checkbox"
              checked={!hidden.includes(item.id)}
              onchange={() => toggle(item.id)}
            />
            {item.name} ({item.count})
          </label>
        {/each}
      </div>
      <button type="button" onclick={() => (hidden = [])}>Show all retailers</button>
      <button type="submit">Done</button>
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
    width: min(25rem, 92vw);
    padding: 1rem;
  }
  dialog::backdrop {
    background: #102d3970;
  }
  .brands {
    max-height: 45dvh;
    overflow: auto;
    margin-block: 0.5rem;
  }
  label,
  button {
    min-height: 44px;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    overflow-wrap: anywhere;
  }
  input[type='search'] {
    width: 100%;
    min-width: 0;
    min-height: 44px;
  }
  input[type='checkbox'] {
    width: 1.2rem;
    height: 1.2rem;
    accent-color: var(--green);
  }
  button {
    display: inline-flex;
    padding: 0.4rem 0.75rem;
    border: 1px solid var(--rule);
    border-radius: 1.5rem;
    color: var(--green);
    font-weight: 750;
    font-size: 0.875rem;
    justify-content: center;
  }
  button:hover {
    background: var(--tint);
  }
</style>
