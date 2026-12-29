<script lang="ts">
  const id = $props.id()
  let { value = $bindable('') }: { value?: string } = $props()
  let touched = $state(false)
  const pattern = /^[0-9]{4}$/
  let invalid = $derived(touched && !pattern.test(value))
</script>

<div class="entry-row">
  <label for={id}>Postcode</label>
  <input
    class="entry-input"
    {id}
    name="postcode"
    type="text"
    inputmode="numeric"
    autocomplete="off"
    required
    pattern={pattern.source}
    placeholder="4 digits"
    bind:value
    aria-invalid={invalid}
    aria-describedby={invalid ? id + '-error' : undefined}
    onblur={() => (touched = true)}
    oninvalid={() => (touched = true)}
  />
  {#if invalid}
    <p class="entry-error" id={id + '-error'} role="alert">
      Enter four digits, including any leading zero.
    </p>
  {/if}
</div>

<style>
  input {
    letter-spacing: 0.08em;
  }
</style>
