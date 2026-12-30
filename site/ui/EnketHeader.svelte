<script lang="ts">
  let { location, onchangehome }: { location?: string; onchangehome?: (() => void) | undefined } =
    $props()
</script>

<header>
  <div>
    <strong>
      <svg viewBox="0 0 30 30" aria-hidden="true">
        <circle cx="15" cy="14" r="12" fill="var(--sun)" />
        <path d="M1 19h12l4-5h12M3 24h14l4-5h8" fill="none" stroke="var(--ink)" stroke-width="3" />
      </svg>enket
    </strong>
    {#if location}
      <span>{location}</span>
      {#if onchangehome}
        <button type="button" onclick={onchangehome}>Change home</button>
      {:else}
        <span>Example home</span>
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
        </svg>Your answers stay on this device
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
  strong {
    font-size: 1.6rem;
    font-weight: 900;
    letter-spacing: -0.055em;
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }
  strong svg {
    width: 1.875rem;
  }
  .privacy {
    display: flex;
    align-items: center;
    gap: 0.45rem;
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
    strong {
      font-size: 1.25rem;
    }
    strong svg {
      width: 1.5rem;
    }
  }
</style>
