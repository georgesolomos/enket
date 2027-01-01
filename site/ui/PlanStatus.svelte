<script lang="ts">
  import type { Row } from '../model.ts'

  let {
    restricted = false,
    saved,
    visible,
    switching,
    status,
  }: { restricted?: boolean } & Pick<Row, 'saved' | 'visible' | 'switching' | 'status'> = $props()
</script>

<div class="labels">
  {#if saved.pin}<span class="current">Current plan</span>{/if}
  {#if saved.starred}
    <span class="shortlist">Shortlisted</span>
  {/if}
  {#if saved.kept}<span class="kept">Kept version</span>{/if}
  {#if !visible}<span class="filtered">Outside filters</span>{/if}
  {#if status === 'review-inactive'}
    <span>Review newer than comparison</span>
  {:else if !restricted && !saved.pin && switching === 'inspect-only'}
    <span>For review only</span>
  {/if}
</div>

<style>
  .labels {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.25rem 0.45rem;
    font-size: 0.8125rem;
    line-height: 1.3;
    font-weight: 700;
    color: var(--check);
  }
  .labels:empty {
    display: none;
  }
  .current,
  .filtered,
  .kept {
    border-radius: 0.375rem;
    padding: 0.15rem 0.4rem;
  }
  .current {
    background: var(--green);
    color: var(--surface);
  }
  .kept {
    color: var(--green);
    background: var(--tint);
  }
  .filtered {
    background: var(--check-bg);
  }
  .shortlist {
    color: var(--ink);
  }
</style>
