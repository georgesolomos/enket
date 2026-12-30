# Enket · current work

**The approved [landing page](design/eucalyptus.md#first-visit) leads into the [comparison](design/eucalyptus.md#comparison-layout) in Storybook.** [P12](ROADMAP.md#p12-build-the-website) remains open. The original production page is retired. Keep production integration on hold until the remaining designs and overall experience are agreed.

After [setup](README.md#setup-and-checks), run `mise exec -- npm run storybook` and open [First visit](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Enter **5000** and answer both ownership questions. The [story](showcase/LandingPage.svelte) also covers **2113**, **6725**, **0872**, and **2648**. All plans are fictional. Other postcodes get a preview message.

## Day shift · Storybook

The owner chose [Balanced](design/eucalyptus.md#day-shift) for the [shared header](site/ui/EnketHeader.svelte). The [artwork](site/ui/enket.svg) keeps the same lettering with fallback fonts. [Entry journeys](test/showcase/landing.spec.ts) check the accessible name and image decoding before and after comparing offline. This needs the built asset and both views. The phone check failed against the previous header.

On the logo changes based on `9a8d143`, Node 26 `check`, `test:coverage` (1,993 tests), and all 450 Playwright cases plus Storybook setup passed. Compared with the historical header on desktop and phone. Live and static header captures matched at 1200, 390, and 320 px. As before, **Change home** wraps at 320 px. The Adelaide picks were unchanged. No physical phone or production verification. The engine, dates, and catalogue were untouched, so worker parity, host zones, and private replays were not repeated.

## Coverage gaps · Storybook

The owner approved the [coverage panel](design/eucalyptus.md#coverage-panel). Open [Unsupported postcode](http://127.0.0.1:6006/?path=/story/examples-landing-page--unsupported-postcode) to check the supply address or [No reviewed plans](http://127.0.0.1:6006/?path=/story/examples-landing-page--no-reviewed-plans) to check the distributor. In 2648, **Change home** followed by **Compare plans** reopens all three choices. Far West keeps Ordinary supply visible with a missing price unit. No changes to the engine or catalogue.

The [route checks](test/showcase/supply.test.ts) separate follow-ups from available and mismatched routes. The [browser journeys](test/showcase/supply.spec.ts) exercise the heading, equipment draft, and restored Adelaide comparison together because they depend on navigation between views. Both new journeys failed on the old preview warning.

On the coverage changes based on `5e41269`, Node 26 `check`, `test:coverage` (1,993 tests), `test:browser`, and all 450 Playwright cases plus Storybook setup passed. Compared live and static Storybook with the approved designs at 1200 and 390 px. Replayed 0872, 2648, and 5000 against the historical prototype at both widths. Checked both panels offline with axe, doubled text, and fallback fonts at 320 px. No physical phone, private replay, or production verification. Date rules were unchanged, so the eight host zones were not repeated.

## Network and town confirmation · Storybook

The owner approved [one follow-up](DECISIONS.md#first-comparison) when the postcode leaves the supply uncertain. Open [Choose network](http://127.0.0.1:6006/?path=/story/examples-landing-page--choose-network) or [Confirm town](http://127.0.0.1:6006/?path=/story/examples-landing-page--confirm-town). Neither starts with an answer. In **2113**, Ausgrid gives dated hours while Endeavour lacks a price unit. In **6725**, the household must confirm town supply before seeing Horizon Power’s example day. Neither postcode supports yearly estimates. See the [worked examples](design/eucalyptus.md#network-and-town-confirmation).

The [supply checks](test/showcase/supply.test.ts) cover the exact answer, including an area with multiple networks. The [browser journeys](test/showcase/supply.spec.ts) check focus, matching offers, and changed postcodes together because the draft, prompt, and catalogue result interact. Returning to **5000** restores its own stars, current plan, and $101.15 winter comparison. No engine changes.

On the supply changes based on `e4c443d`, Node 26 `check`, `test:coverage` (1,991 tests), `test:browser`, and all 442 Playwright cases plus Storybook setup passed. Compared live and static Storybook against the proposals and replayed 5000 and 2113 against the Adelaide prototype at 1200 and 390 px. Checked both prompts at 320 px with doubled text and fallback fonts. No physical phone, private replay, or production verification. Date rules were unchanged, so the eight host zones were not repeated.

## Seasonal trade-offs · Storybook

The owner approved the [shortlist](design/eucalyptus.md#compare-shortlisted-plans) at `45d9a28` and chose [one seasonal chart](DECISIONS.md#comparison-layout-and-sorting) below the plan table. Open [Cost by season](http://127.0.0.1:6006/?path=/story/plan-comparison--cost-by-season). The [daily bars](site/ui/SeasonalCosts.svelte) follow the table order. The [note](site/ui/seasonal.ts) uses exact full-period differences. In the [Adelaide example](design/eucalyptus.md#cost-by-season), Reward’s $101.15 winter advantage over Export is the amount to weigh against two changes. Availability, fees, and returning at the same rates remain uncertain. Try a 1 kW grid export limit, then zero.

The [shortlist stories](showcase/Comparison.stories.ts) still cover [Head to head](http://127.0.0.1:6006/?path=/story/plan-comparison--head-to-head) and [Four plans](http://127.0.0.1:6006/?path=/story/plan-comparison--four-plans). No export chart, extra sale control, or calculation change. The [chart checks](test/showcase/seasonal.spec.ts) cover a winter pick ranked third for the year and verify that sorting preserves the exact difference. The [entry journeys](test/showcase/landing.spec.ts) include a home without solar or storage. Discount and Base both show $5.50 per winter day, yet Base costs 81¢ less for the season.

On the seasonal changes based on `45d9a28`, Node 26 `check`, `test:coverage` (1,988 tests), and all 430 Playwright cases plus Storybook setup passed. Compared the Adelaide prototype and live Storybook on desktop and phone. Also checked the chart at 320 px with doubled text. No physical phone, private replay, or production verification. Worker parity and time-zone replays were not repeated because the engine and date rules are unchanged.

## Current implementation

The [entry form](site/ui/HouseholdEntry.svelte) preserves unanswered choices, optional sizes, and validation. Blank or cleared sizes use 10 kW solar and 32 kWh usable storage where owned. **Change home** restores the draft. Try solar alone with Base as the reference. [Setting export to zero](design/eucalyptus.md#first-visit) reverses the choice. Only applicable filters and controls affect the comparison. No changes to pricing, dispatch, or consent.

The [combined checks](test/showcase/landing.spec.ts) exercise the four households against the actual Storybook components. Entry, focus, and return are tested together because the draft, submitted home, and comparison all interact. [Isolated field checks](test/showcase/entry.spec.ts) cover precision and restored invalid values.

[Timeline](site/ui/Timeline.svelte) labels now account for font width. The CI failure reported after `4154289` reproduced locally on `7af5812` with Verdana at 900 px and doubled text. Reward’s 24 kWh label needed 96 px in a 92 px band. The band now shows **Free** at that width and keeps the cap in the title, accessible description, and expanded rates. The [clock](test/showcase/clock.spec.ts) and [comparison](test/showcase/comparison.spec.ts) checks exercise wider fallback fonts without relaxing the overflow tolerance.

The [hosted run for the font fix](https://github.com/georgesolomos/enket/actions/runs/52709718921) passed on `c5a35f9`. The [CI changes](test/ci.md) based on that revision keep all four journeys and split the checks across standard Ubuntu runners. The [seven checks](TESTING.md#github-actions) replace `portable`. Three hosted runs of the workflow in `78aa6fa` passed in 92–95 seconds, down from 282 seconds.

Use [live Storybook](README.md#working-on-the-interface) for design work and `mise exec -- npm run preview:storybook` for a fresh static preview. In Chromium, a temporary button edit and its reversal kept the postcode and both ownership choices. Both modes picked Export for the year and summer, and Reward for winter. The development server refused a synthetic file in `.enket/`. [Playwright](TESTING.md#playwright-component-checks) still builds the offline examples independently. The [shared Vite configuration](ROADMAP.md#p12-build-the-website) awaits production integration.

The [browser checks](TESTING.md#chromium-sandbox) now use Playwright defaults on GitHub-hosted runners without any custom browser variables. Local and self-hosted runs keep the sandbox. The [shared options](test/chromium.ts) apply to both worker parity and component checks. Both use the locked Playwright shell. The [hosted verification](https://github.com/georgesolomos/enket/actions/runs/52718942179) of the code and workflow in `db36fe7` passed all seven jobs in 3m52s. The [fourth shard](https://github.com/georgesolomos/enket/actions/runs/52718942179/job/163159538872) spent 2m55s installing Chromium and Linux dependencies.

The [site project](site/tsconfig.json) gives editors a Svelte config above the components. The showcase inherits it. [TypeScript checks](TESTING.md#typescript-and-svelte) cover both workspaces separately. With the mapper enabled, the TypeScript 7.1.2 language server missed a deliberate numeric label on the **Compare plans** button at `2768595` and caught it with the new config. All 522 tracked TypeScript and Svelte files passed without the deliberate error.

The [national benchmark](TESTING.md#local-benchmarks) now runs with `npm run bench`. It verifies the switch from saving $586.09 a year to spending $40.15 more when the solar-only home cannot export. The previous benchmark is `bench:scenarios`. The [type-aware trial](DECISIONS.md#static-checks) led to an optional `review:types` check for unhandled promises. The normal checks now reject exclusive Node tests, load the Svelte formatter from the shared configuration, and check WCAG 2.2 target sizes.

Local Node 26 verification based on `87852c3` passed a clean offline install, `check`, `test:coverage` (1,971 tests), [worker parity](TESTING.md#national-comparison-and-validation), all 402 component cases plus Storybook setup, and both benchmarks. Controlled examples confirmed detection of a missing `await`, `test.only()`, and crowded 14 px buttons. No application changes, physical phone checks, private replays, or production verification.

The [reviewed sample](audit/national/editions.md#regional-measures) has no supported annual estimates. Preserve the [distribution hold](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates), and [remediation triggers](audit/findings.md#remediation-review-follow-ups). Recheck by 5 January 2027 UTC or earlier on change. Renew or remove reviewed examples before 1 February 2027 UTC.

## Next steps

Review **recovery after a failed update** with the owner for [P12](ROADMAP.md#p12-build-the-website). Can the household still compare plans with the last verified catalogue, and how old is it? Start with the [worker contract](src/national/README.md#what-happens-if-an-update-stalls), [recovery checks](TESTING.md#worker-recovery), and [landing story](showcase/LandingPage.svelte). Use fictional examples. No private files are needed.

Show desktop and phone proposals before implementation. Contrast a first load failure with a failed refresh that leaves a compatible comparison usable offline. Keep the catalogue age visible, distinguish [coverage gaps](design/eucalyptus.md#coverage-panel), and avoid showing a previous supply’s results after a postcode change. Verify retry, the [four households](test/plan-comparison.md#four-household-acceptance-cases), [supply journeys](test/showcase/supply.spec.ts), [shortlist](test/showcase/shortlist.spec.ts), seasonal comparison, accessibility, privacy, and the [required checks](TESTING.md#running-the-checks).

> Read AGENTS.md and PROGRESS.md. Review P12 update recovery with the owner. Show desktop and phone proposals, implement only approved Storybook changes, verify each milestone, update the handover, and commit locally. Stop before household files, production integration, calculation changes, publication, push, or deployment.
