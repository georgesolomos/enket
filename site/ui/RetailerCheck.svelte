<script lang="ts">
  let { message }: { message: string } = $props()
</script>

<p role="note" aria-label="Retailer check">
  <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
    <circle cx="10" cy="10" r="8.5" /><path stroke-linecap="round" d="M10 9v5M10 5.8v.3" />
  </svg>
  <span><strong>Check first</strong> · {message}</span>
</p>

<style>
  p {
    background: var(--check-bg);
    color: var(--check);
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    padding: 0.75rem 1.5rem;
    border-radius: var(--routine-radius, var(--radius));
  }
  svg {
    width: 1.15rem;
    flex: none;
    margin-top: 0.16rem;
  }
  @container (max-width:55rem) {
    p {
      padding: 0.65rem 0.85rem;
      font-size: 0.875rem;
    }
  }
  @container (max-width:35rem) {
    p {
      font-size: 0.825rem;
      line-height: 1.35;
      padding: 0.55rem 0.85rem;
    }
  }
</style>
