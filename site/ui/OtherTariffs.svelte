<script lang="ts">
  let { gaps }: { gaps: string[] } = $props()
</script>

<aside aria-label="Other tariffs">
  <h2>Other tariffs to check</h2>
  <p>These options are outside the cost comparison.</p>
  <ul>
    {#each gaps as gap, index (index)}<li>{gap}</li>{/each}
  </ul>
</aside>

<style>
  aside {
    padding: 1rem;
    background: var(--tint);
    border-radius: var(--radius);
    margin-block: 1rem;
  }
  h2 {
    font-size: 1.05rem;
    line-height: 1.15;
    letter-spacing: -0.035em;
    margin-bottom: 0.45rem;
  }
  p {
    color: var(--secondary);
  }
  ul {
    padding-left: 1.1rem;
  }
  li {
    margin-top: 0.5rem;
  }
</style>
