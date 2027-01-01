<script lang="ts">
  import ConditionList from './ConditionList.svelte'
  let { items }: { items: string[] } = $props()
</script>

{#if items.length}
  <details>
    <summary>Estimate assumptions</summary>
    <ConditionList {items} label="Estimate assumptions" />
  </details>
{/if}

<style>
  details {
    margin-top: 0.7rem;
    border-top: 1px solid var(--rule);
  }
  summary {
    font-weight: 800;
    cursor: pointer;
    line-height: 1.4;
    padding: 0.75rem 0;
    color: var(--green);
    min-height: 44px;
  }
  summary:focus-visible {
    outline: 2px solid var(--green);
    outline-offset: 2px;
  }
</style>
