<div class="axis" role="img" aria-label="Local time from midnight to midnight">
  {#each ['00:00', '03:00', '06:00', '09:00', 'Noon', '15:00', '18:00', '21:00', '24:00'] as label, i}
    <span style:left={i * 12.5 + '%'}>{label}</span>
  {/each}
</div>

<style>
  .axis {
    position: relative;
    color: var(--secondary);
    font-size: 0.8125rem;
    font-weight: 700;
    margin-left: var(--track-label);
    height: 1.5em;
    container-type: inline-size;
  }
  .axis span {
    position: absolute;
    white-space: nowrap;
    transform: translateX(-50%);
  }
  .axis span:first-child {
    transform: none;
  }
  .axis span:last-child {
    transform: translateX(-100%);
  }
  @container (max-width: 30rem) {
    .axis span:nth-child(even) {
      display: none;
    }
  }
  @container (max-width: 15rem) {
    .axis span:nth-child(3),
    .axis span:nth-child(7) {
      display: none;
    }
  }
  @container (max-width: 7.5rem) {
    .axis span:nth-child(5) {
      display: none;
    }
  }
  @container (max-width: 6rem) {
    .axis span {
      font-size: 0.6875rem;
    }
  }
  @container (max-width: 4.5rem) {
    .axis span {
      display: none;
    }
  }
</style>
