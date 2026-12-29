<script lang="ts">
  import StarIcon from './StarIcon.svelte'
  let { plan, starred = $bindable(false) }: { plan: string; starred?: boolean } = $props()
</script>

<button
  class="star"
  type="button"
  aria-label={'Shortlist ' + plan}
  aria-pressed={starred}
  onclick={() => (starred = !starred)}
>
  <StarIcon filled={starred} />
</button>

<style>
  .star {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 2.75rem;
    min-height: 2.75rem;
    font-size: 1.35rem;
    color: var(--secondary);
    border-radius: 0.4rem;
  }
  .star:hover {
    background: var(--tint);
  }
</style>
