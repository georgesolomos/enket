<script lang="ts">
  import { pageSize } from './paging.ts'
  let {
    total,
    limit,
    resize,
    seasonal = false,
  }: { total: number; limit: number; resize: (size: number) => void; seasonal?: boolean } = $props()
</script>

{#if total > pageSize}
  <div class="pager">
    <span aria-live="polite">{Math.min(limit, total)} of {total} plans</span>
    {#if limit < total}
      <button type="button" onclick={() => resize(limit + pageSize)}>
        Show {Math.min(pageSize, total - limit)} more{seasonal ? ' seasonal costs' : ''}
        <i aria-hidden="true">↓</i>
      </button>
    {/if}
    {#if limit > pageSize}
      <button type="button" onclick={() => resize(pageSize)}>
        Back to {pageSize}{seasonal ? ' seasonal costs' : ''} <i aria-hidden="true">↑</i>
      </button>
    {/if}
  </div>
{/if}

<style>
  .pager {
    display: flex;
    flex-wrap: wrap;
    grid-column: 1/-1;
    align-items: center;
    justify-content: center;
    gap: 0 1.4rem;
    background: var(--tint);
    padding: 0.25rem 0.6rem;
  }
  .pager span {
    color: var(--secondary);
    font-weight: 650;
    font-size: 0.875rem;
  }
  button {
    min-height: 44px;
    font-weight: 850;
    color: var(--green);
    padding: 0.5rem;
    font-size: 0.95rem;
  }
  i {
    font-style: normal;
  }
  button:hover {
    text-decoration: underline;
  }
  @container (max-width:30rem) {
    .pager span {
      width: 100%;
      text-align: center;
      padding-top: 0.35rem;
    }
  }
</style>
