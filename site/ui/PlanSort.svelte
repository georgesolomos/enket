<script lang="ts">
  import type { Query } from '../../src/national/request.ts'

  const id = $props.id()
  let { value = $bindable('retailer') }: { value?: Query['sort'] } = $props()
  let byCost = $derived(value === 'annual' || value === 'summer' || value === 'winter')
</script>

<div class="sort">
  <label for={id}>Sort by</label>
  <select
    {id}
    name="sort"
    class="entry-input"
    bind:value
    aria-describedby={byCost ? id + '-hint' : undefined}
  >
    <option value="retailer">Retailer A–Z</option>
    <option value="name">Plan name A–Z</option>
    <option value="annual">Annual cost</option>
    <option value="summer">Summer cost</option>
    <option value="winter">Winter cost</option>
  </select>
  <div role="status" id={id + '-hint'}>
    {#if byCost}
      <p>Lowest cost first among alternatives. Missing estimates come last.</p>
    {/if}
  </div>
</div>

<style>
  .sort {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 0 0.65rem;
    min-width: 0;
    max-width: 22rem;
  }
  label {
    font-size: 0.9rem;
    font-weight: 800;
  }
  select {
    cursor: pointer;
  }
  [role='status'] {
    grid-column: 1/-1;
  }
  p {
    margin-top: 0.35rem;
    color: var(--secondary);
    font-size: 0.875rem;
  }
  @container (max-width: 18rem) {
    .sort {
      grid-template-columns: minmax(0, 1fr);
    }
    label {
      margin-bottom: 0.35rem;
    }
  }
  @container (max-width: 12rem) {
    .sort select {
      font-size: 0.875rem;
      padding-inline: 0.25rem;
    }
  }
  @container (max-width: 8.5rem) {
    .sort select {
      padding-inline: 0;
    }
  }
</style>
