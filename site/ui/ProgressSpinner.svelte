<span class="spinner" aria-hidden="true"></span>

<style>
  .spinner {
    display: inline-block;
    width: var(--spinner-size, 2.75rem);
    height: var(--spinner-size, 2.75rem);
    border: var(--spinner-border, 0.35rem) solid var(--green);
    border-top-color: var(--sun);
    border-radius: 50%;
    animation: spin 900ms linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
</style>
