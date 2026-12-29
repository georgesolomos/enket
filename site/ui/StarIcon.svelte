<script lang="ts">
  let { filled }: { filled: boolean } = $props()
</script>

<svg
  viewBox="0 0 24 24"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linejoin="round"
  aria-hidden="true"
  class={{ filled }}
>
  <path d="m12 2 3.1 6.4 7 1-5 5 1.1 7-6.2-3.3L5.8 21.4l1.1-7-5-5 7-1z" />
</svg>

<style>
  svg {
    width: 1em;
    flex: none;
    fill: none;
  }
  .filled {
    fill: var(--sun);
    color: var(--check);
  }
  @media (forced-colors: active) {
    .filled {
      fill: ButtonText;
    }
  }
</style>
