<script lang="ts">
  import ActionButton from './ActionButton.svelte'
  import { catalogueTime } from './catalogue.ts'
  import { catalogueLabel } from '../catalogue.ts'

  let { generatedAt, back }: { generatedAt?: string | undefined; back?: () => void } = $props()
  const title = $props.id()
  let label = $derived(generatedAt ? 'Back to comparison' : 'Back to your home')
</script>

{#snippet returnLink()}
  {#if back}
    <button type="button" class="guide" onclick={back}>
      <span aria-hidden="true">← </span>{label}
    </button>
  {:else}
    <a class="guide" href="./">Compare plans</a>
  {/if}
{/snippet}

<main class="reading">
  {@render returnLink()}
  <h1 id={title}>How Enket works</h1>
  <p class="lead">
    Enket estimates what the same home would pay on different electricity plans. Start with your
    postcode and whether you have solar and a battery. Then check what you’d have to do each day to
    get the lowest price.
  </p>
  <p>
    <strong>{catalogueLabel}.</strong> A plan can be missing, unavailable at your address, or too uncertain
    to price. Use the results to make a shortlist and confirm the offer with the retailer.
  </p>

  <h2>What goes into the estimate?</h2>
  <p>
    Enket adds daily supply charges and the cost of electricity bought from the grid, then subtracts
    applicable discounts, export credits, and rewards. If credits exceed costs, check whether the
    retailer will pay out the balance.
  </p>
  <p>
    A yearly estimate uses listed rates for a year, even if the offer ends sooner. Read the warnings
    beside the price. An unquoted meter fee may still apply. A small lead can disappear if rates
    change.
  </p>
  <p>
    Every plan gets the same household demand, equipment limits, and choices about charging and
    selling. The hours when it pays to charge, buy, or sell can differ. Your old meter readings show
    what you bought and sold under your old routine. They can miss electricity used straight from
    the roof and won’t show what you could save by charging earlier. You can start without a NEM12
    file of meter readings.
  </p>

  <h2>Which assumptions should I check first?</h2>
  <ul>
    <li>
      <strong>On your bill</strong> look for your distributor, which runs the wires and may differ
      from your retailer. Confirm the network or town supply if asked. If hot water or another
      appliance has a separate controlled load circuit, change
      <strong>Controlled load</strong> from No to Yes.
    </li>
    <li>
      <strong>For discounts</strong> Enket assumes you pay on time by direct debit. Change those settings
      if you pay another way.
    </li>
    <li>
      <strong>For solar</strong> a blank size means 10 kW of panels if installed. Check your export limit.
      A high feed-in rate may be worth very little if you can’t send much power to the grid.
    </li>
    <li>
      <strong>For a battery</strong> a blank size means 32 kWh of usable storage if installed. Balanced
      considers grid charging when worthwhile and offers up to half the eligible spare stored solar for
      sale. A bigger backup reserve leaves less energy to use or sell. Your inverter limits how quickly
      energy can move.
    </li>
  </ul>

  <section aria-labelledby={title + '-example'}>
    <p class="kicker">Worked example · Invented plans</p>
    <h2 id={title + '-example'}>Would you set a charging timer?</h2>
    <p>
      Imagine a household in 2113 that confirms Ausgrid on its bill. The home has a 32 kWh battery,
      no solar, and a 3.2 kWh backup reserve. For this example it uses 16 kWh a day in summer (182
      days) and 30.8 kWh in winter (183 days). Each day, 12 kWh falls outside 11 am to 3 pm.
    </p>
    <p>
      <strong>Flat</strong> costs $1 a day plus 20¢ per kWh. <strong>Free hours</strong> costs $1.30 a
      day, with the first 30 kWh free from 11 am to 3 pm and 42¢ per kWh outside those hours. Prices include
      GST. Assume the home can draw 7.5 kW for four hours, spread its midday use evenly, and charge at
      up to 5 kW. It never exceeds the cap or sells energy.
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
      In summer, the house uses 4 kWh during free hours. Charging takes about 13.3 kWh to deliver
      the other 12 kWh after a 5% loss going in and another 5% coming out. On Flat, charging would
      just add losses, so the home buys power as it needs it.
    </p>
    <p>
      In winter, the house uses 18.8 kWh during free hours. Charging with the remaining 11.2 kWh
      delivers about 10.1 kWh after losses. That leaves only 1.9 kWh to buy at 42¢. Without grid
      charging, all 12 kWh cost 42¢ each.
    </p>
    <p>
      Check that both your retailer and battery allow grid charging. You’d need to set the hours and
      limit the top-up so the house and battery stay under the cap together. If you might exceed it,
      check the excess rate. To test life without a timer, choose <strong>Custom</strong> and set
      <strong>Grid charging</strong> to <strong>Never</strong>. Set and forget still allows free
      charging.
    </p>
  </section>

  <h2>Replace the averages with your own</h2>
  <p>
    Where available, Enket starts with regional usage patterns and sunlight for a representative
    city. In your energy app, look for <strong>home consumption</strong> and
    <strong>solar generation</strong>. Include energy used directly from your panels. Grid imports
    and exports alone leave that out. Divide each total in kWh by the number of days covered. Try
    October to March for summer and April to September for winter.
  </p>
  <p>
    Where daily estimates are available, enter those averages in Household settings. Try one change
    at a time. Raising winter use scales the whole day, so it can miss a heater that runs only at
    dinner. Average sunlight can hide cloudy weeks and roof shade.
  </p>
  <h2>How do I read the shortlist?</h2>
  <p>
    Check the circuit first. Where yearly comparisons are available, look across all three tabs.
  </p>
  <ul>
    <li>
      <strong>Matches</strong> have yearly estimates. Confirm you qualify before relying on a saving.
    </li>
    <li>
      <strong>Restricted</strong> explains what could prevent you from joining. A restricted plan can
      also have missing prices.
    </li>
    <li>
      <strong>Unpriced</strong> includes offers with missing terms or charges Enket can’t calculate, such
      as wholesale prices. Don’t compare a partial cost with a full bill. The missing charges or credits
      could change the winner.
    </li>
  </ul>
  <p>
    Open the exact versions you’re considering and star them. Choose your current plan as a
    reference to compare savings. Hiding a retailer can change the picks while keeping your
    reference. Try changing just one setting. If the winner changes, check that assumption before
    switching.
  </p>
  <h2>Before you switch</h2>
  <ul>
    <li>Check the exact offer ID, address, meter, network tariff, and any separate circuit.</li>
    <li>Confirm the local hours, daily caps, discounts, feed-in rates, and end dates.</li>
    <li>
      Ask who can control your battery and whether you may sell stored energy. Choosing a routine
      here never signs you up or gives anyone control.
    </li>
    <li>Look for fees, changing wholesale prices, and rewards that depend on performance.</li>
  </ul>
  <p>
    Some areas have missing offers or only a daily comparison. In WA and the NT especially, check
    the local supplier and whether switching is possible. A cheaper routine on an existing tariff
    may be the useful choice.
  </p>

  <h2>Sources and updates</h2>
  <p>
    {#if generatedAt}
      Catalogue generated {catalogueTime(generatedAt)}.
    {/if}
    Open Catalogue details in your results for the edition and age of the plan sources. Rates are checked
    separately from your visit. An offline comparison can’t discover a withdrawal. Confirm the latest
    offer with the retailer.
  </p>
  <p>
    Real-plan comparisons draw on Energy Made Easy, Victorian Energy Compare, and selected retailer
    and government schedules. Regional use adapts EnergyConsult’s 2021 Residential Baseline Study
    projections for 2027. Solar estimates combine Energy.gov.au city averages with 2016–2025
    sunlight from NASA Langley Research Center’s POWER project, funded by NASA’s Earth Science
    Division (Hourly API v2.10.6, local files dated 26 December 2026).
  </p>

  <h2>Privacy and corrections</h2>
  <p>
    You can share the guide link without sharing your home. The comparison runs on your device. The
    server can see the regional file you request. After you submit, your comparison link includes
    your postcode and system sizes. Anyone with the link can read them, and your browser may save or
    sync it. A comparison bookmark starts fresh.
  </p>
  <p>
    Choose Remember on this device to keep one home, its circuit, limits, custom rates, hidden
    retailers, and exact stars in this browser. Other users of this browser can see them. Open Enket
    without a bookmark and choose Resume saved home. Check your supply and eligibility again.
    Results are recalculated. Forget this home stops saving and erases the record.
  </p>
  <p>
    Opening an Energy Made Easy link sends your postcode and the plan ID to that site. Your system
    sizes and usage stay here.
  </p>
  <p>
    Spotted an error? Email George Solomos at
    <a href="mailto:enket@georgesolomos.com">enket@georgesolomos.com</a>
    with the public offer ID, rate, and effective date. Include the public fact sheet if available. Leave
    out your bill, home link, address, and account details.
  </p>
  {#if back}
    <ActionButton {label} onclick={back} />
  {:else}
    {@render returnLink()}
  {/if}
</main>

<style>
  .guide {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    font-size: 0.9375rem;
    color: var(--green);
    font-weight: 800;
    text-decoration: underline;
    text-underline-offset: 0.2em;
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
