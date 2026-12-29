<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    label,
    pressed = $bindable(false),
    button = $bindable(),
    icon,
  }: {
    label: string
    pressed?: boolean
    button?: HTMLButtonElement | undefined
    icon?: Snippet
  } = $props()
</script>

<button
  class="toggle"
  type="button"
  bind:this={button}
  aria-pressed={pressed}
  onclick={() => (pressed = !pressed)}
>
  {#if pressed}<span aria-hidden="true">✓</span>{/if}
  {@render icon?.()}
  {label}
</button>

<style>
  .toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.25em;
    border: 1px solid var(--field-border);
    border-radius: 2rem;
    min-height: 2.75rem;
    max-width: 100%;
    --choice-pad: 0.7rem;
    /* Reserve half the tick and gap on each side so selection keeps the same width. */
    padding: 0.4rem calc(var(--choice-pad) + 0.625em);
    font-size: 0.875rem;
    line-height: 1.25;
    font-weight: 700;
    background: var(--surface);
    color: var(--secondary);
    overflow-wrap: anywhere;
  }
  .toggle:hover {
    border-color: var(--green);
    color: var(--green);
  }
  .toggle[aria-pressed='true'] {
    padding-inline: var(--choice-pad);
    color: var(--green);
    background: var(--tint);
    border-color: var(--green);
    box-shadow: inset 0 0 0 1px var(--green);
  }
  span {
    font-weight: 900;
    width: 1em;
    flex: none;
  }
  @container (max-width: 27rem) {
    .toggle {
      --choice-pad: 0.375rem;
      font-size: 0.8125rem;
    }
  }
</style>
