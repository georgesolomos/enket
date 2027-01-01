<script lang="ts">
  let { items, label }: { items: string[]; label: string } = $props()
</script>

<ul aria-label={label}>
  {#each items as item (item)}<li>{item}</li>{/each}
</ul>

<style>
  ul {
    padding: 0 0 0.4rem 1.15rem;
    margin: 0.3rem 0;
    list-style: disc;
  }
  li {
    margin-bottom: 0.28rem;
    font-weight: 650;
    line-height: 1.4;
  }
  li::marker {
    color: var(--green);
  }
</style>
