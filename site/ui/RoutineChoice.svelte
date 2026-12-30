<script lang="ts">
  import type { Routine } from './preferences.ts'
  const id = $props.id()
  let { value = $bindable(), onedit }: { value: Routine; onedit?: () => void } = $props()
  const choices = [
    ['set-and-forget', 'Set and forget'],
    ['balanced', 'Balanced'],
    ['maximise-earnings', 'Maximise earnings'],
    ['custom', 'Custom'],
  ] as const
</script>

<fieldset class="choices">
  <legend class="visually-hidden">Battery routine</legend>
  {#each choices as [key, label]}
    {let editing = $derived(key === 'custom' && value === key)}
    <label>
      <!-- Space on a checked radio can skip both click and change. Reopen without restoring an older draft. -->
      <input
        type="radio"
        class="visually-hidden"
        name={id}
        value={key}
        bind:group={value}
        onclick={editing ? onedit : undefined}
        onkeydown={(event) => {
          if (editing && event.key === ' ') onedit?.()
        }}
      />
      {#if key === value}<svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="m2 8 4 4 8-9"
            fill="none"
            stroke="currentColor"
            stroke-width="2.25"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>{/if}
      {label}
    </label>
  {/each}
</fieldset>

<style>
  fieldset {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    min-width: 0;
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: 0.75rem;
    padding: 0.2rem;
    gap: 0.125rem;
  }
  label {
    display: flex;
    justify-content: center;
    align-items: center;
    text-align: center;
    overflow-wrap: normal;
    gap: 0.35rem;
    min-height: 2.75rem;
    font-size: 0.9375rem;
    line-height: 1.2;
    font-weight: 700;
    border-radius: 0.55rem;
    padding: 0.35rem 0.85rem;
  }
  label:hover {
    background: var(--tint);
  }
  label:has(:checked) {
    background: var(--green);
    color: var(--surface);
  }
  svg {
    width: 0.85rem;
    flex: none;
    color: var(--sun);
  }
  @container (max-width: 44rem) {
    fieldset {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      width: 100%;
    }
    label {
      font-size: 0.875rem;
      padding: 0.375rem 0.25rem;
      min-height: 2.75rem;
      gap: 0.15rem;
    }
  }
  @container (max-width: 16rem) {
    fieldset {
      grid-template-columns: 1fr;
    }
  }
</style>
