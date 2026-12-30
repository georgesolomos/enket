<script lang="ts">
  import { defaultPlan, type PlanPreferences } from './preferences.ts'

  const id = $props.id()
  let {
    battery,
    discounts,
    open = $bindable(false),
    value = $bindable(defaultPlan),
  }: {
    battery: boolean
    discounts: boolean
    open?: boolean
    value?: PlanPreferences
  } = $props()

  const participation = {
    ask: 'Compare all plans and decide later.',
    decline:
      'We won’t recommend plans requiring control or VPP membership. Optional VPPs can still appear.',
    allow: 'We’ll compare plans with and without remote control. This doesn’t sign you up.',
  }
  const controlSummary = {
    ask: 'Remote control undecided',
    decline: 'No remote control',
    allow: 'Open to remote control',
  }
  let { control, payment } = $derived(value)

  function changePayment(choice: Partial<PlanPreferences['payment']>) {
    value = { ...value, payment: { ...payment, ...choice } }
  }
  function reset() {
    value = {
      control: battery ? defaultPlan.control : control,
      payment: discounts ? defaultPlan.payment : payment,
    }
  }
</script>

{#if battery || discounts}
  <div class="plan-preferences">
    <div class="header">
      <button type="button" aria-expanded={open} aria-controls={id} onclick={() => (open = !open)}>
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
          stroke-linecap="round"
        >
          <path d="M4 3h16v18H4zM8 8h8M8 14l3 3 5-6" />
        </svg>
        Plan preferences
      </button>
      {#if open}
        <button type="button" class="reset" aria-label="Reset plan preferences" onclick={reset}>
          Reset
        </button>
      {:else}
        <div class="summary">
          {#if battery}<span>{controlSummary[control]}</span>{/if}
          {#if discounts}
            {#if payment.payOnTime}
              <span>Pay on time</span><span>
                {payment.directDebit ? 'Direct debit' : 'No direct debit'}
              </span>
            {:else}
              <span>No payment discount</span>
            {/if}
          {/if}
        </div>
      {/if}
    </div>
    <div {id} hidden={!open}>
      <div class="panel">
        {#if battery}
          <div class="control">
            <label for={id + '-control'}>Remote battery control, including VPPs</label>
            <select
              id={id + '-control'}
              aria-describedby={id + '-hint'}
              bind:value={() => control, (control) => (value = { ...value, control })}
            >
              <option value="ask">Unsure</option>
              <option value="allow">Willing</option>
              <option value="decline">No</option>
            </select>
            <p id={id + '-hint'}>
              A provider could charge or discharge your battery remotely, including through a
              virtual power plant (VPP).
            </p>
            <p role="status">{participation[control]}</p>
          </div>
        {/if}
        {#if discounts}
          <fieldset aria-describedby={id + '-payment'}>
            <legend>Payment discounts</legend>
            <div class="choices">
              <label>
                <input
                  type="checkbox"
                  bind:checked={
                    () => payment.payOnTime, (payOnTime) => changePayment({ payOnTime })
                  }
                />Pay on time
              </label>
              <label>
                <input
                  type="checkbox"
                  bind:checked={
                    () => payment.directDebit, (directDebit) => changePayment({ directDebit })
                  }
                />Use direct debit
              </label>
            </div>
            <p id={id + '-payment'}>
              For all plans that list a discount. These choices don’t authorise payments or confirm
              eligibility.
            </p>
            {#if !payment.payOnTime && payment.directDebit}
              <p aria-live="polite">These discounts also require on-time payment.</p>
            {/if}
          </fieldset>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .plan-preferences {
    container-type: inline-size;
    font-size: 0.9rem;
    margin-bottom: 0.5rem;
  }
  .header,
  .summary,
  .choices,
  button,
  .choices label {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 1rem;
  }
  .summary,
  p {
    color: var(--secondary);
    font-size: 0.85rem;
    text-wrap: pretty;
  }
  .summary {
    padding-block: 0.25rem;
  }
  button {
    gap: 0.45rem;
    min-height: 2.75rem;
    color: var(--green);
    font-weight: 800;
    text-align: left;
  }
  button:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  button[aria-expanded]::after {
    content: '';
    width: 0.4rem;
    height: 0.4rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
    margin: -0.2rem 0.25rem 0 0.15rem;
  }
  button[aria-expanded='true']::after {
    transform: rotate(225deg);
    margin-top: 0.25rem;
  }
  .reset {
    margin-left: auto;
    font-size: 0.85rem;
    min-width: 2.75rem;
  }
  .panel {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 27rem), 1fr));
    gap: 1rem 2rem;
    padding: 0.9rem 1.15rem;
    background: var(--tint);
    border-radius: var(--radius);
  }
  .control {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 0.25rem 0.75rem;
  }
  .control label,
  legend {
    font-weight: 800;
  }
  .control p {
    grid-column: 1/-1;
  }
  select {
    font: inherit;
    font-size: 1rem;
    font-weight: 700;
    min-height: 2.75rem;
    color: var(--green);
    border: 1px solid var(--field-border);
    background: var(--surface);
    padding: 0 0.45rem;
    border-radius: var(--field-radius);
    cursor: pointer;
  }
  [role='status'],
  [aria-live] {
    font-weight: 750;
  }
  fieldset,
  legend {
    min-width: 0;
    padding: 0;
    border: 0;
  }
  .choices label {
    gap: 0.55rem;
    flex-wrap: nowrap;
    min-height: 2.75rem;
    font-weight: 700;
  }
  input {
    width: 1.15rem;
    height: 1.15rem;
    flex: none;
    accent-color: var(--green);
    margin: 0;
    cursor: pointer;
  }
  @container (max-width: 30rem) {
    .panel {
      padding: 0.8rem;
    }
    .control {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.45rem;
    }
    select {
      width: 100%;
    }
    .control + fieldset {
      border-top: 1px solid var(--rule);
    }
    .control + fieldset legend {
      float: left;
      width: 100%;
      padding-top: 0.8rem;
    }
    .choices {
      clear: both;
    }
  }
</style>
