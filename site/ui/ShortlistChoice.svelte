<script lang="ts">
  import { planIdLabel } from './plan-link.ts'
  import { friendlyName, retailerName } from './names.ts'
  import type { Row } from '../model.ts'
  import { versionDates } from './lookup.ts'
  import ActionButton from './ActionButton.svelte'

  let {
    rows,
    zone,
    onchoose,
  }: { rows: Row[]; zone: string | null; onchoose: (keys: string[]) => void } = $props()
  const id = $props.id()
  let dialog: HTMLDialogElement
  let dates = $derived(versionDates(rows, zone))
  let draft = $state<string[]>([])

  export function open(button: HTMLButtonElement, keys: string[]) {
    button.focus()
    draft = keys.filter((key) => rows.some((row) => row.facts.key === key))
    dialog.showModal()
    dialog.scrollTop = 0
  }
  function choose() {
    dialog.close()
    onchoose(draft)
  }
</script>

<dialog bind:this={dialog} aria-labelledby={id}>
  <h2 {id}>Choose plans to compare</h2>
  <p>Choose two to four. Your shortlist stays the same.</p>
  <div class="options">
    {#each rows as row (row.facts.key)}
      <label>
        <input
          type="checkbox"
          value={row.facts.key}
          bind:group={draft}
          disabled={draft.length >= 4 && !draft.includes(row.facts.key)}
        />
        <span>
          <strong>{friendlyName(row.facts)}</strong>
          {retailerName(row.facts.endpoint)} · {planIdLabel(row.facts.planId)} · {dates.get(
            row.facts.key,
          )}
        </span>
      </label>
    {/each}
  </div>
  <div class="actions">
    <span role="status">{draft.length} selected</span>
    <button type="button" onclick={() => dialog.close()}>Cancel</button>
    <ActionButton
      label="Compare"
      disabled={draft.length < 2 || draft.length > 4}
      onclick={choose}
    />
  </div>
</dialog>

<style>
  dialog {
    width: min(32rem, 94vw);
    max-width: 94vw;
    max-height: 92dvh;
    padding: clamp(14px, 4vw, 1.4rem);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--ink);
    overscroll-behavior: contain;
  }
  dialog::backdrop {
    background: rgb(18 61 56 / 60%);
  }
  h2 {
    font-size: 1.25rem;
    font-weight: 850;
  }
  .options {
    margin: 0.7rem -0.4rem;
    padding: 0.4rem;
    scroll-padding: 0.4rem;
  }
  @media (min-height: 40rem) {
    dialog[open] {
      display: flex;
      flex-direction: column;
    }
    .options {
      overflow: auto;
    }
  }
  label {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    padding: 0.55rem;
    min-height: 2.75rem;
    border-bottom: 1px solid var(--rule);
    color: var(--secondary);
    font-size: 0.85rem;
  }
  input {
    accent-color: var(--green);
    width: 1.2rem;
    height: 1.2rem;
    flex: none;
  }
  label:has(:checked) {
    background: var(--tint);
  }
  label:has(:disabled) {
    cursor: default;
  }
  strong {
    display: block;
    font-size: 1rem;
    color: var(--green);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 0.5rem 1rem;
  }
  .actions span {
    margin-right: auto;
    font-size: 0.9rem;
  }
  button {
    min-height: 2.75rem;
    font-weight: 800;
    color: var(--green);
  }
</style>
