<script lang="ts">
  const id = $props.id()
  let {
    value = $bindable(''),
    result,
  }: {
    value?: string
    result?: { search: string; matches: number }
  } = $props()
  let input: HTMLInputElement

  function clear() {
    value = ''
    input.focus()
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.isComposing || !value) return
    event.preventDefault()
    clear()
  }
</script>

<div class="search">
  <div class="heading">
    <label for={id}>Search plans</label>
    <span id={id + '-hint'}>Name, retailer or ID</span>
  </div>
  <div class="field">
    <svg class="glass" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6" />
    </svg>
    <input
      {id}
      type="search"
      class="entry-input"
      name="search"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      aria-describedby={id + '-hint'}
      bind:this={input}
      bind:value
      {onkeydown}
    />
    {#if value}
      <button type="button" class="clear" aria-label="Clear search" onclick={clear}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6" /></svg>
      </button>
    {/if}
  </div>
  <div role="status">
    {#if value.trim() && result?.search === value}
      {#if result.matches === 0}
        <p>No matches. Try a shorter search or check your filters.</p>
      {:else}
        <p>{result.matches} {result.matches === 1 ? 'match' : 'matches'}</p>
      {/if}
    {/if}
  </div>
</div>

<style>
  .search {
    min-width: 0;
  }
  .heading {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.1rem 0.625rem;
    margin-bottom: 0.35rem;
  }
  label {
    font-size: 0.9rem;
    font-weight: 800;
  }
  span,
  p {
    color: var(--secondary);
    font-size: 0.875rem;
  }
  p {
    margin-top: 0.35rem;
  }
  .field {
    position: relative;
    display: flex;
    align-items: center;
  }
  svg {
    width: 1.125rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .glass {
    position: absolute;
    left: 0.75rem;
    color: var(--secondary);
    pointer-events: none;
  }
  .search input {
    padding-inline: 2.375rem 2.875rem;
    min-height: 3rem;
  }
  input::-webkit-search-cancel-button {
    appearance: none;
  }
  .clear {
    position: absolute;
    right: 0.125rem;
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    color: var(--green);
    border-radius: var(--field-radius);
  }
  .clear:hover {
    background: var(--tint);
  }
  @container (max-width: 16rem) {
    .glass {
      display: none;
    }
    .search input {
      padding-inline-start: 0.5rem;
    }
  }
</style>
