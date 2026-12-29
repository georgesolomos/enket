<script lang="ts">
  import { tick } from 'svelte'
  import type { Model } from '../html.ts'
  import { versionDates } from './lookup.ts'
  import ActionButton from './ActionButton.svelte'
  import PlanIdentity from './PlanIdentity.svelte'
  import PlanLookup from './PlanLookup.svelte'
  import PlanStatus from './PlanStatus.svelte'

  const id = $props.id()
  let {
    versions,
    zone,
    current = null,
    onchange,
    onmanual,
  }: {
    versions: Model['versions']
    zone: string | null
    current?: string | null
    onchange: (key: string | null) => void
    onmanual: () => void
  } = $props()

  let rows = $derived(Object.values(versions))
  let dates = $derived(versionDates(rows, zone))
  let selected = $derived(current ? versions[current] : undefined)
  let dialog: HTMLDialogElement
  let searching = $state(false)

  async function open(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    // Give the native dialog a return target even when a tap doesn't focus the button.
    event.currentTarget.focus()
    searching = true
    await tick()
    dialog.showModal()
    // A scrollable result area can otherwise take initial focus.
    dialog.querySelector('select')?.focus()
    dialog.scrollTop = 0
  }
  // A queued close event can arrive after the household has already reopened the dialog.
  function close() {
    dialog.close()
    searching = false
  }
  function choose(key: string | null) {
    close()
    onchange(key)
  }
  function manual() {
    close()
    onmanual()
  }
</script>

<div class="reference">
  <div role="status">
    {#if selected}
      <PlanStatus
        saved={{ ...selected.saved, pin: true }}
        visible={selected.visible}
        switching={selected.switching}
        status={selected.status}
      />
      <PlanIdentity row={selected} date={dates.get(selected.facts.key)!} />
    {:else if current}
      <p>Current plan unavailable here. We can’t estimate savings against this version.</p>
    {/if}
  </div>
  <ActionButton
    label={current ? 'Change current plan' : 'Add my current plan'}
    aria-haspopup="dialog"
    onclick={open}
  />
</div>

<dialog bind:this={dialog} aria-labelledby={id} oncancel={() => (searching = false)}>
  {#if searching}
    <div class="search">
      <h2 {id}>My current plan</h2>
      <p>Choose your plan to use its known rates and time windows.</p>
      <PlanLookup versions={rows} {selected} {dates} onchoose={choose} />
    </div>
  {/if}
  <div class="actions">
    <button type="button" class="link manual" onclick={manual}>Enter or edit rates</button>
    {#if current}
      <button class="link" type="button" onclick={() => choose(null)}>Clear current plan</button>
    {/if}
    <ActionButton label="Cancel" variant="secondary" onclick={close} />
  </div>
</dialog>

<style>
  .reference {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem 1rem;
  }
  [role='status'] {
    display: grid;
    gap: 0.35rem;
    min-width: 0;
  }
  [role='status']:empty {
    position: absolute;
  }
  dialog {
    width: min(32rem, 94vw);
    max-width: 94vw;
    max-height: 92dvh;
    padding: clamp(0.875rem, 4vw, 1.4rem);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    color: var(--ink);
    background: var(--surface);
    container-type: inline-size;
    overscroll-behavior: contain;
    scroll-padding: 0.625rem;
  }
  /* Keep Cancel reachable in a long list. Let the entire dialog scroll when
     the keyboard or enlarged text leaves too little room for two areas. */
  @media (min-height: 32rem) {
    dialog[open] {
      display: flex;
      flex-direction: column;
    }
    .search {
      overflow: auto;
      margin: -0.5rem;
      padding: 0.5rem;
      scroll-padding: 0.5rem;
    }
    .actions {
      flex: none;
    }
  }
  dialog::backdrop {
    background: rgb(18 61 56 / 60%);
  }
  h2 {
    font-size: 1.275rem;
    font-weight: 850;
    line-height: 1.3;
  }
  p {
    font-size: 0.9rem;
    color: var(--secondary);
  }
  dialog p {
    margin: 0.25rem 0 1rem;
  }
  .actions {
    display: flex;
    align-items: center;
    justify-content: end;
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
    border-top: 1px solid var(--rule);
    margin-top: 0.5rem;
    padding-top: 0.875rem;
  }
  .manual {
    margin-right: auto;
  }
  .link {
    min-height: 2.75rem;
    text-align: left;
    font-weight: 800;
    font-size: 0.9rem;
    color: var(--green);
  }
  .link:hover {
    text-decoration: underline;
  }
</style>
