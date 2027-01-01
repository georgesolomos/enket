<script lang="ts">
  import { friendlyName, retailerName } from './names.ts'
  import { tick } from 'svelte'
  import type { Model } from '../model.ts'
  import HouseholdRateEditor from './HouseholdRateEditor.svelte'
  import HouseholdRateSummary from './HouseholdRateSummary.svelte'
  import { rateDraft, sameSupply, type Draft, type Reference, type Supply } from './household.ts'
  import { versionDates } from './lookup.ts'
  import ActionButton from './ActionButton.svelte'
  import PlanIdentity from './PlanIdentity.svelte'
  import PlanLookup from './PlanLookup.svelte'
  import PlanStatus from './PlanStatus.svelte'

  const id = $props.id()
  let {
    compact = false,
    versions,
    zone,
    current = null,
    onchange,
    supply,
  }: {
    compact?: boolean
    versions: Model['versions']
    zone: string | null
    current?: Reference
    onchange: (choice: Reference) => void
    supply: Supply
  } = $props()

  let rows = $derived(Object.values(versions))
  let dates = $derived(versionDates(rows, zone))
  let selected = $derived(typeof current === 'string' ? versions[current] : undefined)
  let selectedName = $derived(selected && friendlyName(selected.facts))
  let household = $derived(
    current && typeof current === 'object' && sameSupply(current, supply) ? current : undefined,
  )
  let lookup = $state<PlanLookup>()
  let draft = $state<Draft | null>(null)
  let dialog: HTMLDialogElement
  let searching = $state(false)

  async function open(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    // Give the native dialog a return target even when a tap doesn't focus the button.
    event.currentTarget.focus()
    draft = household ? rateDraft(supply, household) : null
    searching = true
    await tick()
    dialog.showModal()
    focusPanel()
  }

  function focusPanel() {
    // A scrollable result area can otherwise take initial focus.
    const selector = draft ? 'input[name="name"]' : 'select, button.manual'
    dialog.querySelector<HTMLElement>(selector)?.focus()
    dialog.scrollTop = 0
  }

  async function switchPanel() {
    const source = lookup?.canReuseCurrent() ? (household ?? selected) : undefined
    draft = draft ? null : rateDraft(supply, source)
    await tick()
    focusPanel()
  }
  // A queued close event can arrive after the household has already reopened the dialog.
  function close() {
    dialog.close()
    searching = false
  }
  function choose(choice: Reference) {
    close()
    onchange(choice)
  }
</script>

<div class="reference">
  {#if compact}
    <button class="selector" aria-haspopup="dialog" type="button" onclick={open}>
      {#if current}
        <span><span class="visually-hidden">Change{' '}</span>Current plan</span>
        {#if selected}
          <strong>
            {selectedName}
            {#if rows.some((row) => row !== selected && friendlyName(row.facts) === selectedName)}
              · {retailerName(selected.facts.endpoint)} · {selected.facts.planId} · {dates.get(
                selected.facts.key,
              )}
            {/if}
          </strong>
          {#if !selected.visible}<small>Outside filters</small>{/if}
        {:else if household}<strong>{household.name}</strong>
        {:else}<small>Unavailable here</small>{/if}
        <i aria-hidden="true"></i>
      {:else}
        <strong><span aria-hidden="true">+</span>{' '}Add my current plan</strong>
      {/if}
    </button>
  {:else}
    <div role="status">
      {#if household}
        <HouseholdRateSummary rates={household} solar={supply.solar} />
      {:else if selected}
        <PlanStatus
          saved={{ ...selected.saved, pin: true }}
          visible={selected.visible}
          switching={selected.switching}
          status={selected.status}
        />
        <PlanIdentity row={selected} date={dates.get(selected.facts.key)!} />
      {:else if current}
        {#if typeof current === 'string'}
          <p>Current plan unavailable here. We can’t estimate savings against this version.</p>
        {:else}
          <p>These household rates are for another home. Savings are unavailable here.</p>
        {/if}
      {/if}
    </div>
    <ActionButton
      label={current ? 'Change current plan' : 'Add my current plan'}
      aria-haspopup="dialog"
      onclick={open}
    />
  {/if}
</div>

<dialog
  class={{ editing: !!draft }}
  bind:this={dialog}
  aria-labelledby={id + (draft ? '-edit' : '-search')}
  oncancel={() => (searching = false)}
>
  {#if searching}
    <div class="search" hidden={!!draft}>
      <h2 id={id + '-search'}>My current plan</h2>
      <p>
        Only reviewed plans are listed here. Check the ID and rates on your bill. If your plan is
        missing, enter your rates.
      </p>
      <PlanLookup bind:this={lookup} versions={rows} {selected} {dates} onchoose={choose} />
    </div>
    {#if draft}
      <div class="editor">
        <div class="heading">
          <h2 id={id + '-edit'}>My household rates</h2>
          <button type="button" class="link" onclick={switchPanel}>Back to plan search</button>
        </div>
        <HouseholdRateEditor {id} {zone} initial={draft} {supply} onapply={choose} />
      </div>
    {/if}
    <div class="actions">
      {#if !draft}
        <button type="button" class="link manual" onclick={switchPanel}>Enter or edit rates</button>
      {/if}
      {#if current}
        <button class="link" type="button" onclick={() => choose(null)}>Clear current plan</button>
      {/if}
      <ActionButton label="Cancel" variant="secondary" onclick={close} />
      {#if draft}
        <ActionButton label="Use household rates" type="submit" form={id} />
      {/if}
    </div>
  {/if}
</dialog>

<style>
  .selector {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem 0.7rem;
    background: var(--surface);
    color: var(--secondary);
    font-size: 0.9rem;
    font-weight: 700;
    min-height: 2.8rem;
    padding: 0.3rem 0.8rem;
    border: 1px solid var(--rule);
    border-radius: 0.75rem;
    min-width: 0;
    max-width: 100%;
    text-align: left;
  }
  .selector:hover {
    border-color: var(--green);
  }
  .selector strong {
    color: var(--ink);
    font-size: 0.9rem;
    font-weight: 800;
  }
  .selector small {
    background: var(--check-bg);
    color: var(--check);
    padding: 0.1rem 0.35rem;
    border-radius: 0.3rem;
  }
  .selector i {
    margin: -0.22rem 0 0 auto;
    width: 0.48rem;
    height: 0.48rem;
    transform: rotate(45deg);
    border: solid currentColor;
    border-width: 0 2px 2px 0;
  }
  @container (max-width:43rem) {
    .reference .selector {
      width: 100%;
      height: 100%;
      min-height: 2.75rem;
      justify-content: center;
      padding: 0.25rem;
      gap: 0 0.25rem;
      font-size: 0.8125rem;
      text-align: center;
      line-height: 1.25;
    }
    .selector strong {
      font-size: inherit;
    }
    .selector i {
      display: none;
    }
  }
  @container (max-width:22rem) {
    .reference .selector {
      font-size: 0.75rem;
    }
  }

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
    /* Keep room for the full plan ID and day menus when text doubles. */
    padding: clamp(0.875rem, 4vw, 1.4rem) clamp(max(14px, 0.5rem), 4vw, 1.4rem);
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
    .search,
    .editor {
      overflow: auto;
      margin: -0.5rem;
      padding: 0.5rem;
      scroll-padding: 0.5rem;
    }
    .actions {
      flex: none;
    }
  }
  @container (width < 16rem) {
    .editor {
      flex: none;
      overflow: visible;
    }
  }
  dialog.editing {
    width: min(64rem, 94vw);
  }
  .heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0 1rem;
  }
  @media (min-height: 40rem) {
    @container (16rem <= width < 48rem) {
      .editor {
        scroll-padding-top: 16rem;
      }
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
  .manual,
  .editor + .actions .link {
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
