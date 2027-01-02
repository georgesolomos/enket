<script lang="ts">
  import ActionButton from './ActionButton.svelte'
  import { catalogueTime } from './catalogue.ts'
  import { realPlans } from '../catalogue.ts'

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

  {#if !realPlans}
    <p class="kicker">Fictional example plans only</p>
  {/if}
  <h2>What does Enket do?</h2>
  <p>
    Enket helps you compare electricity plans for your home. Enter your postcode and tell us whether
    you have solar and a battery. You can start without a bill or meter readings.
  </p>

  <h2>What makes Enket different?</h2>
  <p>
    <strong>We built Enket to find savings your last bill can’t show you.</strong>
    We model the same home on every plan. Dinner can stay at six. What changes is whether you cook with
    power from the grid, your own stored solar, or electricity you bought earlier when it was cheap.
  </p>
  <p>
    Where regional data is available, Enket models electricity use and solar generation hour by hour
    across the seasons. It checks each plan’s exact hours, rates, and caps against that pattern.
  </p>
  <p>
    <strong>Free power at lunchtime?</strong> If the house and battery share a daily allowance, Enket
    counts the house first. It checks how fast your battery can charge and how much energy is left for
    dinner after charging and discharging losses.
  </p>
  <p>
    <strong>Higher rates for selling power in the evening?</strong> Enket checks whether it pays to store
    spare solar for later or sell it straight away, taking your backup reserve and export limit into account.
  </p>
  <p>
    Try it in Enket. Choose <strong>Custom</strong>, set <strong>Grid charging</strong> to
    <strong>Never</strong>, and see whether the same plan still wins.
  </p>

  <h2>How does Enket estimate my bill?</h2>
  <p>
    For each plan, Enket adds the daily fee and the cost of power you buy, then takes off discounts,
    rewards, and credits for power you send to the grid.
  </p>
  <p>
    The estimate assumes the listed rates last a year. Prices can change, and extra fees may apply.
  </p>

  <h2>What do the tabs mean?</h2>
  <ul class="tabs">
    <li>
      <strong>Matches</strong> — You can compare yearly costs. Check with the retailer that you qualify.
    </li>
    <li>
      <strong>Restricted</strong> — A condition may stop you joining. Open the plan to see why.
    </li>
    <li>
      <strong>Unpriced</strong> — Enket can’t work out a full yearly cost. The plan could still be cheaper.
    </li>
  </ul>
  <p>
    Star the plans you like. Try changing one setting, such as when you charge your battery. Does
    the same plan still come out ahead?
  </p>

  <h2>Do you store any of my data?</h2>
  <p>
    <strong>Yes, in your browser.</strong> Enket automatically saves your last home, settings,
    rates, and shortlist. This includes your answers about a Seniors Card and charging an EV at
    home. Anyone using this browser can see them. Choose <strong>Change home</strong> to edit your
    details or
    <strong>Forget this home</strong> to clear them.
  </p>
  <p>
    Enket recalculates prices on your device when you return. Our server can see which regional plan
    file you download. It doesn’t receive your postcode, equipment details, or electricity use.
    Sharing the page address won’t share your saved home.
  </p>
  <p>
    If you follow a link to Energy Made Easy, that site receives your postcode and the plan ID. Your
    usage and equipment details stay here.
  </p>
  <p>
    Enket is <a href="https://github.com/georgesolomos/enket" rel="noreferrer">open source</a>. We
    have no plans to earn revenue from it.
  </p>

  <details>
    <summary>How a charging timer can change the winner</summary>
    <p class="kicker">Worked example · Invented plans</p>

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
  </details>
  <details>
    <summary>Check the settings for your home</summary>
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
        <strong>For solar</strong> a blank size means 10 kW of panels if installed. Check your export
        limit. A high feed-in rate may be worth very little if you can’t send much power to the grid.
      </li>
      <li>
        <strong>For a battery</strong> a blank size means 32 kWh of usable storage if installed. Balanced
        considers grid charging when worthwhile and offers up to half the eligible spare stored solar
        for sale. A bigger backup reserve leaves less energy to use or sell. Your inverter limits how
        quickly energy can move.
      </li>
    </ul>
  </details>
  <details>
    <summary>Why doesn’t Enket import NEM12 files?</summary>
    <p>
      A NEM12 file is a history of your meter readings. It can tell you when you bought power from
      the grid or sent power back. That’s useful for checking an old bill.
    </p>
    <p>
      But what if your panels made 5 kWh at lunchtime and your home used 3 kWh straight away? The
      meter could show just 2 kWh going to the grid. From that reading alone, Enket can’t tell how
      much you generated or how much you used.
    </p>
    <p>
      Your routine could change too. If you used to buy power at dinner, applying new prices to
      those readings would still charge you for that power. It would miss the chance to charge your
      battery for free at lunchtime and use it at dinner.
    </p>
    <p>
      Enket estimates what each plan could cost for the same household needs, allowing for the
      charging and selling choices you make. You can use your own averages to improve the estimate.
    </p>
  </details>
  <details>
    <summary>Use your own electricity and solar figures</summary>
    <p>
      In your energy app, look for <strong>home consumption</strong> and
      <strong>solar generation</strong>. Include energy used directly from your panels. Grid imports
      and exports alone leave that out. Divide each total in kWh by the number of days covered. Try
      October to March for summer and April to September for winter.
    </p>
    <p>
      Where daily estimates are available, enter those averages in Household settings. Try one
      change at a time. Raising winter use scales the whole day, so it can miss a heater that runs
      only at dinner. Average sunlight can hide cloudy weeks and roof shade.
    </p>
  </details>
  <details>
    <summary>What to check before switching</summary>
    <p>
      Choose your current plan to compare savings. Hiding a retailer changes which plans you see,
      but keeps your current plan as the reference.
    </p>
    <p>
      Read the warnings beside each price. An unquoted meter fee may still apply. If credits exceed
      costs, ask whether the retailer will pay out the balance. A restricted plan can also have
      missing prices. Don’t compare a partial cost with a full bill.
    </p>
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
  </details>
  <details>
    <summary>Where the figures come from</summary>
    {#if realPlans}
      <p>
        Enket uses real electricity offers. Some plans may be missing or unavailable at your
        address.
      </p>
    {/if}
    <p>
      {#if generatedAt}
        Catalogue generated {catalogueTime(generatedAt)}.
      {/if}
      Open Catalogue details in your results for the edition and age of the plan sources. Rates are checked
      separately from your visit. An offline comparison can’t discover a withdrawal. Confirm the latest
      offer with the retailer.
    </p>
    <p>
      Real-plan comparisons draw on Energy Made Easy, Victorian Energy Compare, and selected
      retailer and government schedules. Regional use adapts EnergyConsult’s 2021 Residential
      Baseline Study projections for 2027. Solar estimates combine Energy.gov.au city averages with
      2016–2025 sunlight from NASA Langley Research Center’s POWER project, funded by NASA’s Earth
      Science Division (Hourly API v2.10.6, local files dated 26 December 2026).
    </p>
  </details>
  <details>
    <summary>How to report an error</summary>
    <p>
      Spotted an error? Email George Solomos at
      <a href="mailto:enket@georgesolomos.com">enket@georgesolomos.com</a>
      with the public offer ID, rate, and effective date. Include the public fact sheet if available.
      Leave out your bill, home link, address, and account details.
    </p>
  </details>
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

  h2 {
    margin-block: 1.5rem 0.5rem;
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
  .tabs {
    list-style: none;
    padding: 0;
  }
  details {
    border-top: 1px solid var(--rule);
  }
  details:last-of-type {
    border-bottom: 1px solid var(--rule);
    margin-bottom: 1.5rem;
  }
  summary {
    color: var(--green);
    font-weight: 800;
    padding-block: 0.85rem;
  }
  .kicker {
    font-weight: 800;
    font-size: 0.9rem;
    color: var(--secondary);
    margin-bottom: 0.45rem;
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
</style>
