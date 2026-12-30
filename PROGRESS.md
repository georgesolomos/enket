# Enket · current work

**The approved [landing page](design/eucalyptus.md#first-visit) leads into the [comparison](design/eucalyptus.md#comparison-layout) in Storybook.** [P12](ROADMAP.md#p12-build-the-website) remains open. The original production page is retired. Keep production integration on hold until the remaining designs and overall experience are agreed.

After [setup](README.md#setup-and-checks), run `mise exec -- npm run storybook` and open [First visit](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Enter **5000** and answer both ownership questions. The [story](showcase/LandingPage.svelte) has fictional Adelaide plans only. Other postcodes get a preview coverage message.

## Shortlist comparison

[Compare shortlisted plans](design/eucalyptus.md#compare-shortlisted-plans) is implemented in Storybook. Star Export and Reward, then turn on **Shortlist**. Export costs $343.13 less for the year, while Reward costs $101.15 less over winter. With grid export at zero, Reward costs $259.84 less for the year. Adding Managed as the current plan withholds switch savings without losing the head-to-head comparison.

The [owner’s decision](DECISIONS.md#comparison-layout-and-sorting) keeps the main results compact. Compare two to four matching stars. A longer shortlist opens a picker. Sorting, narrowing, or cancelling leaves the stars and reference intact. The [selection](showcase/Comparison.svelte) uses the existing national calculations. No changes to pricing, consent, or catalogue data.

On the changes based on `6edeb8b`, Node 26 `check`, `test:coverage` (1,977 tests), all 420 Playwright cases, and Storybook setup passed. [Label tests](test/showcase/shortlist.test.ts) cover ties, close results, and held amounts. The [browser checks](test/showcase/shortlist.spec.ts) exercise the picker, focus, scrolling, filters, and open rows together because they depend on the mounted controls. [All four homes](test/showcase/landing.spec.ts) enter from a blank form and compare offline. Reviewed the actual desktop and phone layouts against the [historical prototype](design/README.md#historical-prototype). No physical phone, worker parity, private replay, or production checks for this Storybook change.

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

Review **seasonal trade-offs** with the owner for [P12](ROADMAP.md#p12-build-the-website). Can a household explain why one plan leads for the year and another in winter, and what would make it change its routine? Start with [Export and Reward](design/eucalyptus.md#compare-shortlisted-plans), the [winter reversal](design/eucalyptus.md#review-the-winter-choice), and the [Adelaide prototype](design/README.md#historical-prototype). Vary one assumption at a time and distinguish a full-season difference from the cost or feasibility of switching twice. Use existing controls and fictional data. No private files are needed.

Show desktop and phone proposals before implementation. Preserve the [comparison checks](design/eucalyptus.md#comparison-review-checks), the [shortlist](test/showcase/shortlist.spec.ts), and the [four journeys](test/plan-comparison.md#four-household-acceptance-cases). Run the [required checks](TESTING.md#running-the-checks). Network selection, unavailable plans, recovery, and household files remain separate reviews.

> Read AGENTS.md and PROGRESS.md. Complete the P12 seasonal trade-off review with the owner. Show desktop and phone proposals, implement only approved Storybook changes, verify the affected journeys, and commit each milestone locally. Stop before the other design reviews, production integration, calculation changes, publication, push, or deployment.
