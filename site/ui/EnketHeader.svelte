<script lang="ts">
  const logo = new URL('./enket.svg', import.meta.url).href

  let { location, onchangehome }: { location?: string; onchangehome?: (() => void) | undefined } =
    $props()
</script>

<header>
  <div>
    <img src={logo} alt="Enket" width="404" height="100" />
    {#if location}
      <span>{location}</span>
      {#if onchangehome}
        <button type="button" onclick={onchangehome}>Change home</button>
      {:else}
        <span class="example">Example home</span>
      {/if}
    {:else}
      <span class="privacy">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.9"
          aria-hidden="true"
        >
          <rect x="5" y="10" width="14" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
        </svg>Your details are never sent to us
      </span>
    {/if}
  </div>
</header>

<style>
  header {
    background: var(--ink);
    color: var(--surface);
  }
  div {
    max-width: 82rem;
    margin-inline: auto;
    padding-inline: var(--gutter);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.4rem;
    flex-wrap: wrap;
    min-height: 3.1rem;
    font-size: 0.875rem;
    font-weight: 650;
  }
  img {
    height: 1.6875rem;
    width: auto;
    margin-block: 0.25rem;
  }
  .privacy {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    text-wrap: balance;
  }
  .privacy svg {
    width: 1.1rem;
    flex: none;
  }
  button {
    min-height: 2.75rem;
    font-weight: 800;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  button:focus-visible {
    outline-color: var(--sun);
    outline-offset: -2px;
    box-shadow: none;
  }
  @container (max-width:35rem) {
    div {
      font-size: 0.75rem;
      min-height: 2.75rem;
    }
    img {
      height: 1.35rem;
    }
  }
  @container (max-width: 22rem) {
    div:has(.example) {
      display: grid;
      grid-template-columns: auto 1fr;
      text-align: right;
      row-gap: 0;
    }
    img {
      grid-row: span 2;
    }
  }
</style>
