<script lang="ts">
  const id = $props.id()
  let {
    question,
    name,
    value = $bindable(),
  }: { question: string; name: string; value?: boolean | undefined } = $props()
  let attempted = $state(false)
  let invalid = $derived(attempted && value === undefined)
</script>

<fieldset
  class="entry-row"
  data-invalid={invalid}
  aria-describedby={invalid ? id + '-error' : undefined}
>
  <legend>{question}</legend>
  <div class="options">
    {#each [true, false] as answer}
      <label>
        <input
          type="radio"
          {name}
          value={answer}
          bind:group={value}
          required
          oninvalid={() => (attempted = true)}
        />
        {#if value === answer}<span aria-hidden="true">✓</span>{/if}
        {answer ? 'Yes' : 'No'}
      </label>
    {/each}
  </div>
  {#if invalid}
    <p class="entry-error" id={id + '-error'} role="alert">Choose Yes or No.</p>
  {/if}
</fieldset>

<style>
  fieldset {
    border: 0;
    min-width: 0;
  }
  legend {
    float: left;
    padding: 0;
  }
  .options {
    display: flex;
    gap: 0.375rem;
  }
  label {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    flex: 1;
    min-height: 2.75rem;
    border: 1px solid var(--field-border);
    border-radius: var(--field-radius);
    background: var(--surface);
    font-weight: 700;
  }
  input {
    position: absolute;
    inset: 0;
    margin: 0;
    width: 100%;
    height: 100%;
    cursor: pointer;
    opacity: 0;
  }
  label:hover {
    border-color: var(--green);
  }
  label:has(:checked) {
    color: var(--green);
    background: var(--tint);
    border-color: var(--green);
    box-shadow: inset 0 0 0 1px var(--green);
  }
  fieldset[data-invalid='true'] label {
    border-color: var(--error);
  }
  @media (forced-colors: active) {
    label:has(:checked) {
      border: 2px solid Highlight;
    }
  }
</style>
