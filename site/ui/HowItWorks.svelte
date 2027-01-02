<script lang="ts">
  import ActionButton from './ActionButton.svelte'
  import { catalogueTime } from './catalogue.ts'
  import { catalogueLabel } from '../catalogue.ts'

  let { generatedAt }: { generatedAt?: string } = $props()
  const title = $props.id()
  let reading = $state(false)
  let back = $derived(generatedAt ? 'Back to comparison' : 'Back to your home')

  function open(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    // Some browsers don't focus a tapped button. Give Escape a return target.
    event.currentTarget.focus({ preventScroll: true })
    reading = true
  }
</script>

<svelte:window onhashchange={() => (reading = false)} />

<button class="guide" type="button" aria-haspopup="dialog" onclick={open}>How Enket works</button>
{#if reading}
  <dialog
    aria-labelledby={title}
    {@attach (page) => page.showModal()}
    onclose={() => (reading = false)}
  >
    <form class="reading" method="dialog">
      <button type="submit" class="guide">
        <span aria-hidden="true">← </span>{back}
      </button>
      <h1 id={title}>How Enket works</h1>
      <p class="lead">
        A cheaper plan can depend on a timer. If you can charge at midday and run the house from
        your battery at dinner, a high evening rate might cost you very little.
      </p>
      <p>
        Your old meter readings show what you bought and sold under the old routine. Replaying those
        readings at new prices misses the chance to charge earlier or sell later. They can also hide
        electricity used straight from the roof. That’s why you can start without a NEM12 file of
        meter readings.
      </p>

      <h2>Start with the same home</h2>
      <p>
        Enter a postcode and say whether you have solar and a battery. If more than one distributor
        serves the area, check your bill for the network that runs the wires. Your retailer can be a
        different company. Confirm town supply if asked.
      </p>
      <p>
        Where available, Enket starts with regional patterns of home use and sunlight for a
        representative city. If you own the equipment and leave sizes blank, we use 10 kW of panels
        and 32 kWh of usable storage. Every plan gets the same home, equipment limits, and choices
        about charging and selling. Its prices and rules determine which hours are worth using.
      </p>

      <section aria-labelledby={title + '-example'}>
        <p class="kicker">Worked example · Invented plans</p>
        <h2 id={title + '-example'}>Would you set a charging timer?</h2>
        <p>
          Imagine a household in 2113 that confirms Ausgrid on its bill. The home has a 32 kWh
          battery, no solar, and a 3.2 kWh backup reserve. For this example it uses 16 kWh a day in
          summer and 30.8 kWh in winter. Each day, 12 kWh falls outside 11 am to 3 pm.
        </p>
        <p>
          <strong>Flat</strong> costs $1 a day plus 20¢ per kWh. <strong>Free hours</strong> costs $1.30
          a day, with the first 30 kWh free from 11 am to 3 pm and 42¢ per kWh outside those hours. Prices
          include GST.
        </p>
        <dl>
          <div>
            <dt>With a midday timer</dt>
            <dd><strong>Free hours</strong> costs about $619.92 a year. Flat costs $2,074.68.</dd>
          </div>
          <div>
            <dt>Without grid charging</dt>
            <dd><strong>Flat</strong> stays at $2,074.68. Free hours rises to $2,314.10.</dd>
          </div>
        </dl>
        <p>
          In summer, the house uses 4 kWh during free hours. That leaves enough of the allowance to
          cover the other 12 kWh through the battery, even with a 5% loss going in and another 5%
          coming out.
        </p>
        <p>
          In winter, the house uses 18.8 kWh during free hours. Charging with the remaining 11.2 kWh
          delivers about 10.1 kWh after losses. That leaves only 1.9 kWh to buy at 42¢. Without grid
          charging, all 12 kWh cost 42¢ each.
        </p>
        <p>
          Check that both your retailer and battery allow grid charging. You’d need to set the hours
          and limit the top-up so the house and battery stay under the cap together. If you exceed
          it, you need the excess rate to compare costs.
        </p>
      </section>

      <h2>Replace the averages with your own</h2>
      <p>
        In your energy app, look for <strong>home consumption</strong> and
        <strong>solar generation</strong>. Include energy used directly from your panels. Grid
        imports and exports alone leave that out. Divide each total in kWh by the number of days
        covered. Try October to March for summer and April to September for winter.
      </p>
      <p>
        Where daily estimates are available, enter those averages in Household settings. Try one
        change at a time. Raising winter use scales the whole day, so it can miss a heater that runs
        only at dinner. Average sunlight can hide cloudy weeks and roof shade.
      </p>
      <p>
        With solar, keeping spare energy can avoid evening purchases. Selling it instead may pay
        more on a plan with an evening credit. Test a lower export limit or keep the energy at home
        and compare again. A bigger backup reserve leaves less to use or sell. Your inverter limits
        how quickly energy can move.
      </p>

      <h2>Read the comparison</h2>
      <p>
        Check the separate circuit on your bill first. Matches have yearly estimates, subject to
        eligibility. Restricted explains what prevents switching. Unpriced shows which terms are
        missing or which charges Enket can’t calculate, including wholesale prices. A partial cost
        leaves out those charges. Open a plan for its exact version before starring it. Hiding a
        retailer can change the picks but keeps your current plan as the reference.
      </p>
      <h2>Before you switch</h2>
      <ul>
        <li>Check the exact offer ID, address, meter, network tariff, and any separate circuit.</li>
        <li>Confirm the local hours, daily caps, discounts, feed-in rates, and end dates.</li>
        <li>
          Ask who can control your battery and whether you may sell stored energy. Choosing a
          routine here never signs you up or gives anyone control.
        </li>
        <li>
          Look for fees, changing wholesale prices, and rewards that depend on performance. A
          missing estimate means we can’t price the plan reliably. It could still be cheaper.
        </li>
      </ul>
      <p>
        Annual estimates use listed rates for a year. Rates can change and a small lead can
        disappear. Some areas have missing offers or only a daily comparison. In WA and the NT
        especially, check the local supplier and whether switching is possible. A cheaper routine on
        an existing tariff may be the useful choice.
      </p>

      <h2>Sources and updates</h2>
      <p>
        <strong>{catalogueLabel}</strong>
        {#if generatedAt}
          · Catalogue generated {catalogueTime(generatedAt)}.
        {/if}
        Open Catalogue details in your results for the edition and age of the plan sources. Rates are
        checked separately from your visit. An offline comparison can’t discover a withdrawal. Confirm
        the latest offer with the retailer.
      </p>
      <p>
        Real-plan comparisons draw on Energy Made Easy, Victorian Energy Compare, and selected
        retailer and government schedules. Regional use adapts EnergyConsult’s 2021 Residential
        Baseline Study projections for 2027. Solar estimates combine Energy.gov.au city averages
        with 2016–2025 sunlight from NASA Langley Research Center’s POWER project, funded by NASA’s
        Earth Science Division (Hourly API v2.10.6, accessed 26 December 2026).
      </p>

      <h2>Privacy and corrections</h2>
      <p>
        The comparison runs on your device. The server can see the regional file you request. Your
        link includes your postcode and system sizes. Anyone with the link can read them, and your
        browser may save or sync it. A bookmark starts fresh. Choose Remember on this device to keep
        one home, its circuit, limits, custom rates, hidden retailers, and exact stars in this
        browser. Other users of this browser can see them. Open Enket without a bookmark and choose
        Resume saved home. Check your supply and eligibility again. Results are recalculated. Forget
        this home stops saving and erases the record.
      </p>
      <p>
        Opening an Energy Made Easy link sends your postcode and the plan ID to that site. Your
        system sizes and usage stay here.
      </p>
      <p>
        Spotted an error? Email George Solomos at
        <a href="mailto:enket@georgesolomos.com">enket@georgesolomos.com</a>
        with the public offer ID, rate, and effective date. Include the public fact sheet if available.
        Leave out your bill, home link, address, and account details.
      </p>
      <ActionButton label={back} type="submit" />
    </form>
  </dialog>
{/if}

<style>
  .guide {
    min-height: 2.75rem;
    font-size: 0.9375rem;
    color: var(--green);
    font-weight: 800;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  dialog {
    border: 0;
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    overscroll-behavior: contain;
    text-align: left;
    background: var(--page);
    color: var(--ink);
  }
  a {
    color: var(--green);
    font-weight: 750;
  }
  .reading {
    max-width: 45rem;
    margin-inline: auto;
    padding: 1rem var(--gutter) 4rem;
    font-size: 1.0625rem;
    line-height: 1.6;
  }
  h1,
  h2 {
    line-height: 1.16;
    letter-spacing: -0.035em;
    text-wrap: balance;
  }
  h1 {
    margin-block: 1.15rem;
    font-size: clamp(2rem, 6vw, 3.2rem);
  }
  .lead {
    font-size: 1.2em;
    font-weight: 650;
  }
  h2 {
    margin-block: 2rem 0.7rem;
    font-size: 1.5rem;
  }
  p,
  ul {
    margin-bottom: 1rem;
  }
  ul {
    padding-left: 1.3em;
  }
  li + li {
    margin-top: 0.45rem;
  }
  section {
    margin-block: 2rem;
    background: var(--surface);
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    padding: clamp(0.85rem, 4vw, 1.65rem);
  }
  .kicker {
    font-weight: 800;
    font-size: 0.9rem;
    color: var(--secondary);
    margin-bottom: 0.45rem;
  }
  section h2 {
    margin-top: 0;
  }
  dl {
    margin-bottom: 1rem;
  }
  dl div {
    padding: 0.85rem 1rem;
    border-radius: var(--field-radius);
    background: var(--tint);
  }
  dl div + div {
    margin-top: 0.45rem;
  }
  dt {
    font-weight: 850;
  }
  section p:last-child {
    margin-bottom: 0;
  }
</style>
