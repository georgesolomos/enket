<script lang="ts">
  import ActionButton from './ActionButton.svelte'
  import { catalogueTime } from './catalogue.ts'
  import { realPlans } from '../catalogue.ts'

  let { generatedAt, back }: { generatedAt?: string | undefined; back?: () => void } = $props()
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
  <h1>How Enket works</h1>

  {#if !realPlans}
    <p class="kicker">Fictional example plans only</p>
  {/if}
  <h2>Which electricity plan is right for me?</h2>
  <p>
    The cheapest electricity plan depends on more than the price you pay for power. It depends on
    when you use it, how much solar you generate, and what you’re willing to do with your battery.
  </p>
  <p>Enket helps you answer three questions.</p>
  <ul>
    <li>Which plan could cost me the least over a year?</li>
    <li>How much could I save compared with my current plan?</li>
    <li>Would I need to change my routine to get those savings?</li>
  </ul>

  <h2>How does Enket estimate my bill?</h2>
  <p>
    <strong>We start with your home.</strong> Where regional data is available, we use typical local patterns
    to estimate electricity use and solar generation hour by hour across the seasons. Every plan gets
    the same home, equipment, and energy needs.
  </p>
  <p>
    <strong>We apply each plan’s rates and rules.</strong> Say a plan offers free power at lunchtime.
    If your home and battery share a daily allowance, we count what your home uses first. Then we check
    how much your battery can charge during the free hours and how much energy it can deliver at dinner
    after losses.
  </p>
  <p>
    If a plan pays more for power you sell in the evening, we check whether you’d earn more by
    storing spare solar for later or selling it straight away. We account for your backup reserve
    and how much power you can send to the grid.
  </p>
  <p>
    <strong>We estimate your yearly bill.</strong> We add daily supply charges and the cost of power you
    buy at different times of day, then subtract discounts, rewards, and credits for power you sell. We
    assume the listed rates last a year. Prices can change, and extra fees may apply.
  </p>

  <h2>What makes Enket different?</h2>
  <p>
    <strong>We built Enket to find savings your last bill can’t show you.</strong>
    You can still cook dinner at six. On one plan, it might pay to run the kitchen on stored solar. On
    another, it might be cheaper to charge your battery from the grid at lunchtime.
  </p>
  <p>
    Enket shows you the routine behind each estimate. Would the same plan still come out ahead in
    winter if your panels generate less? What if you’d rather keep more power in reserve for a
    blackout? You can try both before you switch.
  </p>

  <h2>How do I read my results?</h2>
  <p>
    <strong>Start with Plan picks.</strong> Annual shows which plan could cost the least over a full year.
    Summer and Winter show the lowest estimated daily cost in each season. A plan that wins in summer
    can cost more over the year.
  </p>
  <p><strong>Explore the three tabs.</strong></p>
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
    <strong>Read the daily timeline.</strong> Buy shows what you pay for grid power throughout the day.
    Sell shows what you can earn for exports. Open a plan to check when to charge your battery and which
    limits apply.
  </p>
  <p>
    <strong>Compare your favourites.</strong> Star two or more matches, open
    <strong>Shortlist</strong>, then choose <strong>Compare shortlisted plans</strong>. Select your
    current plan to see potential savings. Try a different battery routine to see whether the same
    plan still wins.
  </p>

  <h2>How does Enket protect my privacy?</h2>
  <p>
    <strong>Your household data stays on your device.</strong> Enket compares plans in your browser. Our
    server can see which regional plan file you download, but it never receives your postcode, electricity
    usage, solar capacity, or battery settings. You don’t need an account, and we don’t use analytics
    to track your behaviour.
  </p>
  <p>
    <strong>Your browser remembers your last home.</strong> It automatically saves your settings,
    rates, and shortlist, including your answers about a Seniors Card and charging an EV at home.
    Anyone using this browser can see them. Choose <strong>Change home</strong> to edit your details
    or <strong>Forget this home</strong> to clear them.
  </p>
  <p>
    Sharing the page address won’t share your saved home. If you follow a link to Energy Made Easy,
    that site receives your postcode and the plan ID. Your usage and equipment details stay here.
  </p>
  <p>
    <strong>
      Enket is <a href="https://github.com/georgesolomos/enket" rel="noreferrer">open source</a>
      and has no commercial agenda.
    </strong> We built it to help Australian households make better electricity decisions. We have no
    plans to earn revenue from it.
  </p>

  <h2>Other questions</h2>
  <details>
    <summary>What to check before switching</summary>
    <p>Confirm the offer with the retailer before you switch.</p>
    <ul>
      <li>
        Can I get this exact offer at my address with my meter and any separate hot water circuit?
      </li>
      <li>What fees, discounts, time limits, and daily caps apply? When do the rates change?</li>
      <li>What will I earn for solar exports? Can I get a refund if my bill is in credit?</li>
      <li>Who can control my battery? Can I sell stored energy?</li>
    </ul>
    <p>
      Enket never signs you up or gives anyone control of your battery. In some areas, especially in
      WA and the NT, switching may be limited.
    </p>
  </details>
  <details>
    <summary>How accurate are the estimates?</summary>
    <p>
      Enket uses typical household electricity use, solar generation, and published plan rates to
      estimate your costs. Your actual bill will depend on your habits, the weather, and any changes
      to electricity prices.
    </p>
    <p>
      If two plans are only a few dollars apart, consider which one better suits your routine and
      how much effort the savings require.
    </p>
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
      Your routine could change too. Simply applying new prices to old readings would miss the
      chance to charge your battery at lunchtime and use that power at dinner.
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
      Open <strong>Catalogue details</strong> in your results to see when we last checked the offers.
      If you’re offline, Enket can’t tell you if a retailer has withdrawn a plan.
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
      Leave out your bill, address, and account details.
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
</style>
