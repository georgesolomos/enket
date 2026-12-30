<script lang="ts" generics="Value extends string">
  const id = $props.id()
  let {
    name,
    label,
    options,
    value = $bindable(),
    hint,
    compact = false,
    stacked = false,
  }: {
    name: string
    label: string
    options: readonly (readonly [Value, string])[]
    value: Value
    hint?: string
    compact?: boolean
    stacked?: boolean
  } = $props()
</script>

<fieldset class={{ compact, stacked }} aria-describedby={hint ? id : undefined}>
  <legend class={{ 'visually-hidden': compact }}>{label}</legend>
  <div class="segments">
    {#each options as [key, text] (key)}
      <label>
        <input type="radio" {name} value={key} bind:group={value} />
        {#if key === value}<span aria-hidden="true">✓</span>{/if}
        {text}
      </label>
    {/each}
  </div>
  {#if hint}<p {id}>{hint}</p>{/if}
</fieldset>

<style>
  fieldset {
    padding: 0;
    border: 0;
    min-width: 0;
  }
  legend {
    font-weight: 800;
    font-size: 0.9rem;
    margin-bottom: 0.35rem;
    padding: 0;
  }
  .segments {
    display: flex;
    padding: 0.1875rem;
    gap: 0.125rem;
    background: var(--tint);
    border-radius: 0.75rem;
  }
  label {
    position: relative;
    flex: auto;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0.25em;
    min-height: 2.75rem;
    --choice-pad: 0.55rem;
    /* Reserve half the tick and gap on each side so selection keeps the same width. */
    padding: 0.4rem calc(var(--choice-pad) + 0.625em);
    font-size: 0.875rem;
    font-weight: 700;
    line-height: 1.25;
    text-align: center;
    border: 1px solid transparent;
    border-radius: var(--field-radius);
  }
  input {
    position: absolute;
    /* Include the label border in the native radio target. */
    inset: -1px;
    margin: 0;
    width: calc(100% + 2px);
    height: calc(100% + 2px);
    cursor: pointer;
    opacity: 0;
  }
  label:hover {
    background: var(--surface);
  }
  label:has(:checked) {
    padding-inline: var(--choice-pad);
    background: var(--surface);
    color: var(--green);
    border-color: var(--green);
  }
  label:has(:focus-visible) {
    z-index: 1;
  }
  span {
    flex: none;
    width: 1em;
    font-weight: 900;
  }
  p {
    margin-top: 0.35rem;
    color: var(--secondary);
    font-size: 0.8125rem;
  }
  @container (max-width: 27rem) {
    label {
      --choice-pad: 0.1875rem;
      font-size: 0.8125rem;
    }
  }
  @container (21rem <= width <= 27rem) {
    fieldset:not(.compact, .stacked) {
      display: grid;
      grid-template-columns: 25% minmax(0, 1fr);
      align-items: center;
    }
    fieldset:not(.stacked) legend {
      float: left;
      font-size: 0.8125rem;
      line-height: 1.25;
      margin: 0;
      padding-right: 0.25rem;
    }
    p {
      grid-column: 1/-1;
    }
  }
  @container (max-width: 20rem) {
    .stacked .segments {
      flex-direction: column;
    }
  }
  @container (max-width: 17rem) {
    fieldset:not(.compact) .segments {
      flex-direction: column;
    }
  }
  @container (max-width: 14rem) {
    .compact .segments {
      flex-direction: column;
    }
  }
</style>
