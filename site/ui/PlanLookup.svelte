<script lang="ts">
  import { retailerName } from './names.ts'
  import { tick, untrack } from 'svelte'
  import type { Row } from '../model.ts'
  import PlanIdentity from './PlanIdentity.svelte'
  import { matches } from './lookup.ts'

  const id = $props.id()
  let {
    versions,
    selected,
    dates,
    onchoose,
  }: {
    versions: Row[]
    selected: Row | undefined
    dates: Map<string, string>
    onchoose: (key: string) => void
  } = $props()

  let retailers = $derived(
    [...new Set(versions.map((row) => row.facts.endpoint))].sort((a, b) =>
      retailerName(a).localeCompare(retailerName(b), 'en-AU'),
    ),
  )
  let retailer = $state<string | null>(untrack(() => selected?.facts.endpoint ?? ''))
  let method = $state<'name' | 'id'>('name')
  let exact = $derived(method === 'id')
  let draft = $state({ name: '', id: '' })
  let input = $state<HTMLInputElement>()
  let found = $derived(matches(versions, retailer ?? '', method, draft[method]))

  // A failed search in either mode must never seed rates from the old pin.
  export function canReuseCurrent() {
    return retailer === (selected?.facts.endpoint ?? '') && !draft.name.trim() && !draft.id.trim()
  }
  function reset() {
    draft = { name: '', id: '' }
    method = 'name'
  }
  async function switchMethod() {
    method = exact ? 'name' : 'id'
    await tick()
    input?.focus()
  }
</script>

{#if retailers.length}
  <label for={id}>Retailer</label>
  <select {id} class="entry-input" bind:value={retailer} onchange={reset}>
    <option value="">Choose…</option>
    {#each retailers as endpoint (endpoint)}
      <option value={endpoint}>{retailerName(endpoint)}</option>
    {/each}
    <option value={null}>Other</option>
  </select>
{/if}
{#if retailer && retailers.includes(retailer)}
  <div class="method">
    <label for={id + '-query'}>{exact ? 'Exact plan ID' : 'Plan name'}</label>
    <button type="button" onclick={switchMethod}>
      {exact ? 'Search by name' : 'Find by plan ID'}
    </button>
  </div>
  <input
    id={id + '-query'}
    class="entry-input"
    type="text"
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    placeholder={exact ? 'Full ID from your bill' : 'Search plans'}
    aria-describedby={exact ? id + '-hint' : undefined}
    bind:this={input}
    bind:value={draft[method]}
  />
  {#if exact}<p id={id + '-hint'}>Include the full suffix, such as @EME.</p>{/if}
{/if}

<div role="status">
  {#if !retailers.length}
    <p>No local plans to search. You can enter your rates or skip this step.</p>
  {:else if retailer === null}
    <p>Retailer missing? You can enter the rates on your bill.</p>
  {:else if retailer && (!exact || draft.id.trim())}
    {#if !found.length}
      <p>
        No match. Check the retailer and {exact ? 'full plan ID' : 'plan name'}, or enter your
        rates.
      </p>
    {:else if found.length > 1}
      <p>{found.length} matches. Check the date and rates on your bill.</p>
    {:else}
      <span class="visually-hidden">1 match</span>
    {/if}
  {/if}
</div>

{#each found as row (row.facts.key)}
  <button type="button" class="match" value={row.facts.key} onclick={() => onchoose(row.facts.key)}>
    <PlanIdentity {row} date={dates.get(row.facts.key)!} choose />
    {#if row.facts.key === selected?.facts.key}<span class="current">Current plan</span>{/if}
  </button>
{/each}

<style>
  label {
    display: block;
    font-weight: 800;
    font-size: 0.925rem;
  }
  select {
    margin-top: 0.35rem;
    cursor: pointer;
  }
  .method {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0 0.5rem;
    margin-top: 0.35rem;
  }
  p {
    font-size: 0.875rem;
    color: var(--secondary);
    margin-top: 0.45rem;
  }
  button {
    min-height: 2.75rem;
    font-size: 0.9rem;
    color: var(--green);
    font-weight: 800;
    text-align: left;
    max-width: 100%;
  }
  button:hover {
    text-decoration: underline;
  }
  .match {
    display: block;
    width: 100%;
    padding: 0.65rem 0.85rem;
    margin-top: 0.65rem;
    border: 1px solid var(--rule);
    border-radius: var(--field-radius);
    background: var(--tint);
  }
  .match:hover {
    border-color: var(--green);
    text-decoration: none;
  }
  .current {
    display: inline-block;
    margin-top: 0.3rem;
    font-size: 0.8125rem;
    color: var(--surface);
    background: var(--green);
    border-radius: 0.375rem;
    padding: 0.15rem 0.4rem;
  }
</style>
