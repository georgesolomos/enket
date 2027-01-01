<script lang="ts">
  import { tick } from 'svelte'
  import ActionButton from './ActionButton.svelte'
  import { supplyAnswer, type SupplyAnswer, type SupplyPrompt } from './supply.ts'

  const id = $props.id()
  let {
    postcode,
    prompt,
    busy,
    onchangehome,
    onchoose,
  }: {
    postcode: string
    prompt: SupplyPrompt
    busy: boolean
    onchangehome: () => void
    onchoose: (choice: SupplyAnswer) => void
  } = $props()
  let heading: HTMLHeadingElement
  let form: HTMLFormElement
  let selected = $state<string>()
  let confirmed = $state(false)
  let attempted = $state(false)
  let multiple = $derived(prompt.networks.length > 1)
  let town = $derived(!multiple && prompt.confirmArea === 'Town supply only')
  let missingNetwork = $derived(attempted && multiple && !selected)
  let missingArea = $derived(attempted && !!prompt.confirmArea && !confirmed)

  export function focusHeading() {
    heading.focus({ preventScroll: true })
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    const choice = supplyAnswer(prompt, selected, confirmed)
    if (choice) return onchoose(choice)
    attempted = true
    await tick()
    form.querySelector<HTMLInputElement>('input:invalid')?.focus()
  }
</script>

<form bind:this={form} novalidate onsubmit={submit} autocomplete="off">
  <div class="where">
    <span>Postcode {postcode}</span>
    <button type="button" onclick={onchangehome}>Change home</button>
  </div>
  <h1 {id} bind:this={heading} tabindex="-1">
    {#if multiple}Which electricity network supplies your home?
    {:else if town}Is your home on the town supply?
    {:else}Does this supply condition apply to your home?{/if}
  </h1>
  {#if multiple}
    <p id={id + '-hint'}>
      Plans can differ between networks in this postcode. Look for the distributor on your
      electricity bill.
    </p>
    <fieldset aria-labelledby={id} aria-describedby={id + '-hint'}>
      {#each prompt.networks as network (network)}
        <label>
          <input
            type="radio"
            disabled={busy}
            name="network"
            value={network}
            required
            bind:group={selected}
            data-invalid={missingNetwork}
            aria-describedby={missingNetwork ? id + '-network' : undefined}
          />
          {network}
        </label>
      {/each}
      {#if missingNetwork}
        <p class="entry-error" id={id + '-network'} role="alert">
          Choose your electricity network.
        </p>
      {/if}
    </fieldset>
  {:else if town}
    <p>
      These plans only cover the town supply. If you’re unsure, check with {prompt.networks[0]} before
      comparing.
    </p>
  {/if}
  {#if prompt.confirmArea}
    <div class="supply" id={id + '-condition'}>
      {#if !multiple}<b>{prompt.networks[0]}</b>{/if}
      <span>{prompt.confirmArea}</span>
    </div>
    <label>
      <input
        type="checkbox"
        disabled={busy}
        required
        bind:checked={confirmed}
        aria-invalid={missingArea}
        aria-describedby={id + '-condition' + (missingArea ? ' ' + id + '-area' : '')}
      />
      {town ? 'My home is on the town supply' : 'My home meets this supply condition'}
    </label>
    {#if missingArea}
      <p class="entry-error" id={id + '-area'} role="alert">
        Confirm the supply condition to compare these plans.
      </p>
    {/if}
  {/if}
  <ActionButton
    label={busy ? 'Checking for plans…' : 'Compare plans'}
    disabled={busy}
    aria-busy={busy}
    type="submit"
    arrow={!busy}
  />
</form>

<style>
  .where {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.25rem;
    font-weight: 750;
    padding-bottom: 0.45rem;
    margin-bottom: 1.2rem;
    border-bottom: 1px solid var(--rule);
  }
  .where button {
    color: var(--green);
    font-size: 0.94rem;
    text-decoration: underline;
    text-underline-offset: 3px;
    min-height: 2.75rem;
    font-weight: 800;
  }
  h1 {
    font-size: 1.72rem;
    font-weight: 850;
    letter-spacing: -0.036em;
    line-height: 1.14;
    text-wrap: balance;
    margin-bottom: 0.65rem;
  }
  form > p:not(.entry-error) {
    color: var(--secondary);
    margin-bottom: 1.1rem;
    text-wrap: pretty;
  }
  fieldset {
    display: grid;
    min-width: 0;
    padding: 0;
    border: 0;
    gap: 0.6rem;
  }
  label {
    display: flex;
    align-items: center;
    gap: 0.78rem;
    padding: 0.78rem 1rem;
    min-height: 3.25rem;
    border: 1px solid var(--field-border);
    border-radius: var(--field-radius);
    font-weight: 750;
  }
  input {
    margin: 0;
    flex: none;
    accent-color: var(--green);
    width: 1.18rem;
    height: 1.18rem;
  }
  label:has(:checked) {
    background: var(--tint);
    border-color: var(--green);
  }
  label:has([data-invalid='true']),
  label:has([aria-invalid='true']) {
    border-color: var(--error);
  }
  .supply {
    font-size: 0.96rem;
    display: grid;
    gap: 0.18rem;
    border-left: 4px solid var(--sun);
    background: var(--page);
    padding: 0.68rem 1rem;
    margin-bottom: 1rem;
  }
  fieldset + .supply {
    margin-top: 1rem;
  }
  .supply b {
    font-weight: 850;
  }
  form :global(.primary) {
    width: 100%;
    margin-top: 1.3rem;
  }
  @container (max-width:52rem) {
    h1 {
      font-size: 1.55rem;
    }
    .where {
      margin-bottom: 1.1rem;
    }
  }
</style>
