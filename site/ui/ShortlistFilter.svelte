<script lang="ts">
  import FilterToggle from './FilterToggle.svelte'
  import StarIcon from './StarIcon.svelte'

  let {
    count,
    pressed = $bindable(false),
    button = $bindable(),
  }: {
    count: number
    pressed?: boolean
    button?: HTMLButtonElement | undefined
  } = $props()
</script>

<FilterToggle label={'Shortlist · ' + count} bind:pressed bind:button>
  {#snippet icon()}
    <StarIcon filled={count > 0} />
  {/snippet}
</FilterToggle>
