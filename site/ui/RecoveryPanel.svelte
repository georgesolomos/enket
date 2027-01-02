<script lang="ts">
  import { catalogueLabel } from '../catalogue.ts'
  import ActionButton from './ActionButton.svelte'
  import type { SupplyAnswer } from './supply.ts'

  let {
    postcode,
    choice,
    problem,
    busy,
    onretry,
    onchangehome,
  }: {
    postcode: string
    choice?: SupplyAnswer | undefined
    problem: 'input' | 'download' | 'comparison' | 'clock'
    busy: boolean
    onretry: () => void
    onchangehome: () => void
  } = $props()
  let heading: HTMLHeadingElement
  export function focusHeading() {
    heading.focus({ preventScroll: true })
  }
  const messages = {
    download: [
      'We couldn’t load the plans',
      'We’ve kept your answers on this page. Check your connection and try again.',
    ],
    clock: [
      'Check your device clock',
      'The catalogue is dated later than your device clock. Check the date and time, then try again.',
    ],
    input: [
      'Check your answers',
      'We couldn’t use these details. Check the postcode and equipment sizes.',
    ],
    comparison: [
      'We couldn’t compare the plans',
      'We’ve kept your answers on this page. Try comparing again.',
    ],
  }
  let message = $derived(messages[problem])
</script>

<div class="where">
  <span>Postcode {postcode}</span>
  <span>{catalogueLabel}</span>
</div>
{#if choice}
  <p class="supply">
    {typeof choice === 'string' ? choice : choice.distributor + ' · ' + choice.confirmArea}
  </p>
{/if}
<h1 bind:this={heading} tabindex="-1">{message[0]}</h1>
<p>{message[1]}</p>
<div class="actions">
  {#if problem !== 'input'}
    <ActionButton label={busy ? 'Trying again…' : 'Try again'} onclick={onretry} disabled={busy} />
  {/if}
  <button type="button" onclick={onchangehome}>Change home</button>
</div>

<style>
  .where {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.4rem;
    font-weight: 750;
    padding-bottom: 0.8rem;
    border-bottom: 1px solid var(--rule);
    margin-bottom: 1.35rem;
  }
  .where span:last-child {
    font-size: 0.82rem;
    color: var(--secondary);
  }
  .supply {
    font-weight: 750;
    margin-bottom: 0.5rem;
  }
  h1 {
    font-size: clamp(1.55rem, 3cqi, 1.72rem);
    letter-spacing: -0.036em;
    line-height: 1.14;
    font-weight: 850;
    text-wrap: balance;
    margin-bottom: 0.72rem;
  }
  p {
    color: var(--secondary);
    text-wrap: pretty;
  }
  .actions {
    display: grid;
    gap: 0.4rem;
    margin-top: 1.4rem;
  }
  .actions button {
    min-height: 2.75rem;
    color: var(--green);
    font-weight: 750;
    text-decoration: underline;
    text-underline-offset: 0.2rem;
  }
</style>
