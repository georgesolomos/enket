# Enket · current work

**The approved [landing page](design/eucalyptus.md#first-visit) leads into the [comparison](design/eucalyptus.md#comparison-layout) in Storybook.** [P12](ROADMAP.md#p12-build-the-website) remains open. The original production page is retired. Keep production integration on hold until the remaining designs and overall experience are agreed.

After [setup](README.md#setup-and-checks), run `mise exec -- npm run storybook` and open [First visit](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Enter **5000** and answer both ownership questions. The [story](showcase/LandingPage.svelte) has fictional Adelaide plans only. Other postcodes get a preview coverage message.

## Side-by-side review

The [Compare two proposal](design/eucalyptus.md#compare-two--proposal-for-review) awaits owner feedback. It would let a household choose two exact versions without changing its current plan. Export leads Reward by $343.13 a year in the fictional Adelaide example. Setting only grid export to zero puts Reward $259.84 ahead. Managed has no supported yearly cost.

At `26790ed`, [Storybook](showcase/Comparison.svelte) can expand two rows but cannot choose a pair. The [national engine](src/national/README.md#is-it-worth-switching) already supplies the differences. Local Node 26 checks with the fictional catalogue confirmed the reversal, swapped order, a tie, duplicate rejection, and unavailable differences. A held Managed reference left the Export and Reward comparison intact.

All 402 existing Playwright cases and Storybook setup passed. Compared the [original interaction](design/README.md#historical-prototype) and First visit at 1434 × 844 and 390 × 844. Static proposals use the actual settings and routine controls. On this checkout, see `.enket/pair-review/` for `list`, `pair`, `zero`, and `held` followed by `1434.png` or `390.png`. These local pictures show proposed layouts only. No interface changes, physical phone checks, private replays, or production verification.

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

Resolve the owner’s feedback on [Compare two](design/eucalyptus.md#compare-two--proposal-for-review) before implementation, as required by [P12](ROADMAP.md#p12-build-the-website). After approval, start in [Comparison.svelte](showcase/Comparison.svelte) and [savings.ts](showcase/savings.ts). Pass two distinct version keys as `exportPair` and use `comparison.selectedPair`. Keep the current reference independent. Verify selection, actions, held amounts, the zero-export reversal, and returning to the list. Cover keyboard, touch, focus, enlarged text, and offline edits alongside the [comparison checks](design/eucalyptus.md#comparison-review-checks) and [four journeys](test/plan-comparison.md#four-household-acceptance-cases). Run the [required checks](TESTING.md#running-the-checks). No private data is needed.

> Read AGENTS.md and PROGRESS.md. Complete the P12 side-by-side review with the owner. Implement only the approved Storybook design, verify the exact pairs and all four journeys on desktop and phone, and commit each milestone locally. Stop before the other design reviews, production integration, calculation changes, publication, push, or deployment.
