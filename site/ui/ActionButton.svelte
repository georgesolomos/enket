<script lang="ts">
  import ProgressSpinner from './ProgressSpinner.svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'

  let {
    label,
    variant = 'primary',
    arrow = false,
    type = 'button',
    ...attributes
  }: HTMLButtonAttributes & {
    label: string
    variant?: 'primary' | 'secondary'
    arrow?: boolean
  } = $props()
</script>

<button {...attributes} {type} class={['action', variant, attributes.class]}>
  {#if attributes['aria-busy'] === true}<ProgressSpinner
      --spinner-size="1em"
      --spinner-border="0.18em"
    />{/if}
  {label}
  {#if arrow}
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M3 10h14m-6-6 6 6-6 6"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
        stroke-linecap="round"
        fill="none"
      />
    </svg>
  {/if}
</button>

<style>
  .action {
    display: inline-flex;
    gap: 0.45rem;
    justify-content: center;
    align-items: center;
    max-width: 100%;
    min-height: 2.75rem;
    padding: 0.65rem 1.2rem;
    border: 1px solid var(--green);
    border-radius: var(--field-radius);
    font-weight: 800;
    line-height: 1.3;
    overflow-wrap: anywhere;
    color: var(--surface);
    background: var(--green);
  }
  svg {
    width: 1.1em;
    flex: none;
  }
  .secondary {
    background: var(--surface);
    color: var(--green);
  }
  .action:enabled:hover {
    background: var(--ink);
    color: var(--surface);
  }
  .action:disabled {
    background: var(--tint);
    color: var(--secondary);
    border-color: var(--rule);
    cursor: default;
  }
</style>
