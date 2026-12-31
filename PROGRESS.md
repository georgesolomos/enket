# Enket · current work

**[Parallel agent briefs](STREAMS.md) are ready.** The default assignment remains [P12c](ROADMAP.md#p12c-correct-the-frontend). The five production integration milestones reached local private preview. All nine follow-up milestones remain open. The [website](site/README.md#local-private-preview) and [approved Storybook experience](DECISIONS.md#frontend-and-identity) share the comparison view. Run `mise exec -- npm run preview:site` and open [the preview](http://127.0.0.1:4174/). The local harness serves synthetic files independently of the release. No private archives are needed for the frontend.

After household observation and [release checks](ROADMAP.md#p13-harden-and-run-a-public-beta), the [national beta](DECISIONS.md#regional-evidence-and-rollout) will be public from launch. Friends and coworkers will receive the link first.

The [reviewed sample](audit/national/editions.md#regional-measures) has no supported annual estimates. Preserve the [distribution hold](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates), and [remediation triggers](audit/findings.md#remediation-review-follow-ups). Recheck by 5 January 2027 UTC or earlier on change. Renew or remove reviewed examples before 1 February 2027 UTC.

## Website integration

1. **Open the website** (`0880874`). Based on clean `ea90ff5`, the 22 desktop and phone [entry cases](test/showcase/landing.spec.ts) plus setup passed before changes. Both systems favoured Export for the year and Reward by $101.15 in winter. Storage alone left 5.2 kWh after house use. With solar alone, zero export reversed $586.09 cheaper to $40.15 dearer. With neither system, Free covered 4 and 18.8 kWh. These are fictional Storybook baselines.

   [Vite](vite.config.ts) builds the entry form and separate module worker. Checked local images, fonts, live and built entry at 1434 and 390 px, and both development allowlists with a disposable private file. A button edit and reversal preserved all three answers in live Storybook. The live and static picks matched on both widths. Build and hot reload are integration checks because they require Vite, the browser, and real assets together. Node 26 `check`, `test:coverage` (2,000 tests), and 466 Playwright cases plus Storybook setup passed.

2. **Find plans for the right supply** (`d34f1b5`). On changes based on `0880874`, the [built site](site/README.md#local-private-preview) reached the correct offers and gaps on both widths in all 14 [supply cases](test/site/supply.spec.ts), including 0800 outside the story. The [session checks](test/site/session.test.ts) cover late replies, distinct IDs, retained choice, and worker failure. Browser checks exercise the file downloads, navigation, and focus together. Node 26 `check`, `test:coverage` (2,003 tests), and all 466 Storybook cases plus setup passed. No pricing or dispatch changes.

3. **Explain each offer** (`faf70ee`). Based on `d34f1b5`, [reviewed terms](site/README.md#main-offer-and-key-condition) select Reward’s stored sale at 10 and 1 kW, then its evening reward at zero. [Offer tests](test/site/offers.test.ts) separate limited, missing, and inactive terms. The [built cases](test/site/offers.spec.ts) check the exact version and the disputed June opening. At 3062, 13.3 kWh of physical room gives no price, charging instruction, or saving. Node 26 `check` and `test:coverage` (2,005 tests) passed. The full Storybook run caught an irrelevant battery check without storage. After filtering the equipment reminders, `check:static`, all 18 built cases, and all 466 Storybook cases plus setup passed.

4. **Compare and revise** (`4fcfe23`). On changes based on `faf70ee`, [both clients](site/ComparisonView.svelte) share the layout and the [four household assertions](test/helpers/households.ts). [Request checks](test/site/comparison.test.ts) protect the same home and vetoes across routines. [Built interactions](test/site/choices.spec.ts) exercise the controls, ordered worker replies, exact differences, and visible rows together. An early click could open the nine-row chooser for two stars. The action now waits for the matching worker result. Timed lost to Steady without a paid refill. With both systems, the winter pick still saved $110.68 under Maximise when it fell to third for the year. Node 26 `check`, `test:coverage` (2,007 tests), 46 built cases, and 466 Storybook cases plus setup passed.

5. **Recover offline** (`2a078f7`). On the final changes based on `4fcfe23`, [built recovery](test/site/recovery.spec.ts) preserved the submitted home after a failed first download and retried the exact missing Ausgrid file. A compatible comparison aged from 28 to 29 hours while offline. Changing export to zero preserved the $40.15 reversal through failed and successful retries. A local edit superseded a stalled update. Only a verified new edition removed Day saver from the choices, without transferring its pin or star. The [clock check](test/site/recovery.spec.ts) holds a future catalogue and warns at the review deadline.

## Local acceptance evidence

- At 1434 × 844 and 390 × 844 the [four homes](test/helpers/households.ts) started blank, entered only 5000 and both ownership answers, and kept the [independent expectations](test/plan-comparison.md#four-household-acceptance-cases) offline. Installed systems defaulted to 10 kW and 32 kWh usable. Export led the year with both systems. Reward’s $101.15 winter advantage still depends on eligibility, switching costs, and return rates. Storage alone left 5.2 kWh after 18.8 kWh of household use. Solar alone reversed from $586.09 cheaper than Base to $40.15 dearer. With neither system, Free covered 4 and 18.8 kWh on the example days.
- Compared the built page with the [archived layout](design/README.md#historical-prototype) and static stories. The annual and seasonal picks matched Storybook. The longer rates note overlapped Shortlist at 1434 px. The shorter note passed the new [geometry check](test/site/access.spec.ts) at 1434, 1217, 1200, and 390 px. Keyboard, touch, heading and dialog focus, live regions, selected 44 px targets, axe, and 320 px reflow with doubled text and fallback fonts passed. The [navigation state](site/App.svelte) keeps the open panel and expanded rows by supply.
- [Request inspection](test/site/privacy.spec.ts) found only the pointer, snapshot, and chosen regional object for the first comparison. Bill entry and edits added no requests. The URL stayed unchanged at `2a078f7`, before [home links](#home-links). No household data appeared in storage, console output, or page errors. The host can infer the region. Reloading loses the session. The [release check](test/site/release.mjs) verified both Vite graphs, identical release bytes, local assets, and no embedded catalogue, prototype code, Storybook, or private material. Graph checks and navigation stay integration-only because the bundled worker, origin, and page must interact.
- Node 26 `check` and `test:coverage` passed 2,008 tests. Coverage measured 99.57% of source lines and 96.66% of branches. [Worker parity](TESTING.md#national-comparison-and-validation), 48 [recovery checks](TESTING.md#worker-recovery), and 66 focused checks in each of the eight host zones with seed 47 passed. The full [Storybook suite](TESTING.md#playwright-component-checks) passed 466 cases plus setup. The final [built suite](TESTING.md#built-website) passed 68 cases. After shortening the website caption and tightening test interception, repeated `check` and `test:site`. The running preview also returned Export, Export, and Reward using the actual device clock.
- Local Chromium and emulated touch only. No physical phone, screen-reader listening session, observed households, hosted CI run, or private archive replay. The [browser job](.github/workflows/check.yml) now includes the site checks. No engine, pricing, dispatch, or real catalogue changes. No publication, push, or deployment.

## Editor diagnostics

On the [UI configuration](TESTING.md#typescript-and-svelte) changes based on `2a078f7`, the installed VS Code Svelte server with TypeScript 6.0.3 reproduced three TS1470 errors on asset and worker URLs and three TS7016 errors importing TimeAxis. Workspace TypeScript 7.1.2 initially reported neither. Both UI projects now use ES modules and Vite resolution. The site checks its JavaScript entry point. The showcase keeps JavaScript checking off for Storybook’s internal component. NodeNext and the strict presets remain in place.

The Svelte server cleared all 60 components and rejected a deliberate invalid TimeAxis prop in memory. The workspace language server cleared all 510 tracked TypeScript files, 60 Svelte files, and the site entry point. The 41 audit and test module scripts and two historical design scripts remain outside these projects. Node 26 `check` passed 2,008 tests, both Svelte workspaces reported zero warnings and errors, and all 68 site cases and 466 Storybook cases plus setup passed. The built scripts, CSS, and font matched the accepted assets byte for byte. This was a configuration change. No engine, test, or application source changes. Coverage, worker parity, and private replays were not repeated.

## Battery routines

On changes based on `4f966a0`, the [shared controls](site/ui/BatteryPreferences.svelte) show the charging choice and applicable sale limit directly below the presets, including on phones. **Adjust preferences** opens the editor there. Edits select Custom, and selecting Custom again reopens the draft. The optional current plan sits with household and system settings. The [fictional shortlist](design/eucalyptus.md#battery-preferences) switches the annual pick from Base to Reward to Discount as the household allows more flexibility. Export still leads the full list. A sale limit gives no permission or guarantee of earnings.

The [component checks](test/showcase/preferences.spec.ts) cover custom drafts, keyboard and touch reopening, and the open editor’s position. The [shared journey](test/helpers/households.ts) checks the visible settings and resulting picks together offline in Storybook and the built site. It needs the browser to exercise the controls and the matching comparison. Fixed a clipped fallback-font label, a missed Space activation on an already selected radio, and a first-row cost falling below the phone viewport in the filtered Storybook example. The site's catalogue notice can still move the first full row below the fold. Checked both live previews at 1434, 740, 390, and 320 px.

Node 26 `check` and `test:coverage` passed 2,008 tests (99.57% lines and 96.67% branches). Both editor servers reported zero diagnostics. After the final keyboard and reflow fixes, `check`, all 70 built-site cases, and 470 Storybook cases plus setup passed. Coverage measures the unchanged engine. No pricing, dispatch, or catalogue changes. No separate worker parity or private replay, physical device check, screen-reader listening session, or household trial.

## Home links

Based on `d7890bb`, the website now supports [bookmarks](site/README.md#bookmark-a-home) under the approved [privacy exception](DECISIONS.md#privacy-and-transparency). Only the submitted postcode, solar kW, and usable battery kWh enter the fragment. Anyone with the address can read them. Ordinary edits keep the draft in memory. Opening a new link starts from default settings and requires any supply confirmation again. The same home can give different results when plans change.

The [unit tests](test/site/home-link.test.ts) cover the allowlist, absent equipment, explicit example sizes, and invalid links. The [built cases](test/site/home-link.spec.ts) verify reloads, changes in the same tab, cancellation, offline fallback, and network and town questions. The [privacy check](test/site/privacy.spec.ts) inspects navigation, requests, referrers, browser storage, and diagnostics. Those interactions require a browser. Fixing an error message that moved the submit button during a click restored focus to an invalid battery size. Checked the running link and a change to 6.65 kW on desktop and emulated phone. Storybook keeps its own address.

Node 26 `check` and `test:coverage` passed 2,012 tests (99.57% lines and 96.64% branches). Both editor language servers reported zero diagnostics. All 80 built-site cases and 472 Storybook cases plus setup passed. No changes to pricing, dispatch, or the catalogue. No separate worker parity run, private replay, physical device test, or household trial.

## Entry privacy message

Based on `9b7aa1d`, the [entry header](site/ui/EnketHeader.svelte) says “Your details are never sent to us”. The [form](site/ui/HouseholdEntry.svelte) explains on-device comparison. The website separately names the regional file request and describes the bookmark fields and browser sync beside **Compare plans**. The [built privacy test](test/site/privacy.spec.ts) checks the wording alongside actual requests. No data handling changed.

Checked the website and Storybook in Chromium at 1434, 390, and 320 px. Node 26 `check` and `test:coverage` passed 2,012 tests, and Storybook passed 472 cases plus setup. After fixing a line-break-sensitive text assertion, `check:static` and all 80 built-site cases passed. No physical device or household trial.

## Usage rates and controlled load

On changes based on `06400ef`, the [rate menu](design/eucalyptus.md#usage-rates) starts on **All rates** beside the plan count in both clients. The former Time of use default assumed a common tariff for battery owners and hid three of nine fictional Adelaide offers before the household made a choice. The wider list keeps the same five estimates and annual pick. Time of use still narrows the list to six. Adding Evening boost leaves two, and Reward leads for the year. Clear restores all rates and quick filters without erasing stars or changing the home. The same menu remains available in a side-by-side comparison. Limited supply pages keep all rate types.

The home summary links to the current [Controlled load](design/eucalyptus.md#household-settings) answer. **No** remains the default. **Yes** withholds whole-home comparisons. The [request test](test/site/comparison.test.ts) checks all four equipment combinations. [Component checks](test/showcase/filters.spec.ts) cover the native menu and separate circuit answers. [Shared journeys](test/helpers/households.ts) exercise focus, filter combinations, and pricing holds offline. The [privacy check](test/site/privacy.spec.ts) includes both edits. Those interactions require a browser. The landing page and three-field bookmark are unchanged.

Compared the original and updated layouts at 1434, 390, and 320 px. Fixed overlapping Clear and rate targets and a second overlap at 688 px. The [geometry checks](test/site/access.spec.ts) cover both. Checked the refreshed local preview across 16 widths with standard and doubled fallback text. Node 26 `check` and `test:coverage` passed 2,012 tests (99.57% lines and 96.62% branches). Both editor language servers reported zero diagnostics. All 80 built-site cases and 476 Storybook cases plus setup passed. Local Chromium and emulated touch only. No physical device, household trial, worker parity rerun, or private replay. No pricing, dispatch, catalogue, or publication changes.

## Frontend review

The [31 December triage](audit/20261231-frontend-triage.md) in `6c0d14b` checked all 26 findings against `34b2185`. The highest priority in the current preview is to keep the submitted network unambiguous during a slow lookup, recover a shortlist after a failed edit, and explain when a paid timer changes the cost. Additional fictional editions exposed hidden offers and incomplete rate summaries.

At triage, all 2,012 Node tests, the release check, and 80 built-site cases passed. Temporary Chromium probes reproduced gaps outside those cases. See [verification and limits](audit/20261231-frontend-triage.md#verification-and-gaps). The roadmap update based on `6c0d14b` checked the handover against the implementation, test paths, and local links. No application changes, test reruns, or household observation in the planning pass.

## Parallel checkpoints

### Frontend

[Stream A](STREAMS.md#a-frontend) started clean at `3a3674f` on codex/frontend. Only fictional plans, local Chromium, and emulated touch. Each check below used Node 26.15.1. Browser cases cover interactions between controls, worker replies, navigation, and focus. No physical device, screen-reader listening, observation, hosted checks, or private replays.

1. Based on `3a3674f`, the delayed 2113 test accepted Endeavour while waiting for Ausgrid. Lock the submitted network or town answer, show progress, and allow Change home to cancel. Ausgrid retains its January hours. Passed `check`, coverage (2,012 tests), 84 built cases, and 476 Storybook cases plus setup, including axe on supply, gap, and limited views.

2. Based on `21f0b3b`, reverting a failed Single rate edit used to leave Reward and Export disabled. All rates now restores comparison locally. Both layouts identify unapplied edits in main content and focus a 44 px retry. Tested refresh online, offline, and after worker loss, plus axe on failure and withdrawal. Passed `check`, coverage (2,012 tests), 94 built cases, and 476 Storybook cases plus setup.

3. Based on `500d405`, Base’s $118.76 difference with winter solar at zero came with a misleading sales label. Show the paid timer in both directions, combine changed actions, isolate Custom sales, and withhold blocked advice. The timer browser case uses Space on the visually hidden radio after a direct click timed out. Passed `check`, coverage (2,015 tests), 96 built cases, and 476 Storybook cases plus setup.

4. Based on `e9ee99e`, a delayed pair had a blank panel, and restored columns started at 1 while the indicator said 2–3. Focus stays on Head to head during loading. Reopening or reselecting checks the ordered versions, viewport, and both arrows. Axe passed on the pair. Passed `check`, coverage (2,015 tests), 100 built cases, and 476 Storybook cases plus setup.

5. Based on `30d8c83`, Evening boost hid both remaining examples after the last recurring offer disappeared. Ignore all hidden display filters in limited requests. Keep the exact reference, stars, and vetoes. Tests cover mismatched replies, cancellation, and ordered pairs. Passed `check`, coverage (2,018 tests), and 102 built cases. No component changes or Storybook rerun.

6. Based on `71762ae`, a 1 kW limit hid a $4.80 day. Moving 3 kWh now has its own result beside the blocked evening. Zero import holds both. Missing units permit only a conditional comparison, and two unavailable dates give no timer advice. Mixed details close back to their heading. Replaced a deprecated class directive found by Svelte. Passed `check`, coverage (2,020 tests), 106 built cases, and 476 Storybook cases plus setup.

7. Based on `6ffe83f`, the 11:00–15:00 example hid both the allowance and the 12¢ direct credit behind the 4¢ default. At 25% winter solar, only the uncapped offer supports a yearly cost. Separate overlapping credits, date variable terms, and keep household-only limits beside their windows. Passed `check`, coverage (2,022 tests), and 108 built cases. Storybook passed 475 including setup. Two old clock expectations failed. Updated them for separate direct and stored rows and unlisted hours, then passed all 20 clock cases.

8. Based on `5f429b7`, Done and submit focused From for unrelated errors. Each error now identifies its field. Changing 0¢ to 15¢ clears No cap on save and reopen. Deliberate paid tiers survive. Passed `check`, coverage (2,024 tests), and 108 built cases. Storybook passed 481 including setup. After isolating invalid hours from a blank rate in two failing tests, all six focused cases passed.

9. Based on `1cbfbf4`, both clients now separate equipment limits from refusals and preserve unknown checks. Remove empty home sections and zero discount clauses, keep the on-time condition, and identify duplicate sources by version. Passed `check` and coverage (2,027 tests). The first runs passed 114 built cases and 482 Storybook cases including setup. After scoping Plan info to Reward when two plans were open, the affected journey passed on both widths in both clients.

**Next** Review the scheduled band mapping flagged by `review:readability`, compare before and after, and complete [P12c acceptance](ROADMAP.md#p12c-correct-the-frontend) with both full browser suites and separate site coverage. Stop before observation.

### Catalogue

Prepared on `6c5f9a8`. [B](STREAMS.md#b-catalogue) starts with the source deadline and private input inventory. Historical directories were present in the original checkout. Completeness and currency remain unverified.

### Release readiness

Prepared on `6c5f9a8`. [C](STREAMS.md#c-release-readiness) starts with R-17 in disposable stores. No hosting or release decision has been made.

## Next steps

For parallel work, use the [prompt for your assigned branch](STREAMS.md#start-the-agents) and update only its checkpoint above. The original checkout coordinates [integration](STREAMS.md#integration). The following assignment and prompt apply to the frontend agent.

**Complete [P12c](ROADMAP.md#p12c-correct-the-frontend) through local acceptance.** A household should see plans for the supply it confirmed and understand which action changes the comparison. Start from the current checkout and record the baseline. In [supply.spec.ts](test/site/supply.spec.ts), enter 2113 with both ownership answers set to Yes and leave sizes blank. Call [`site.holdPointer()`](test/site/server.ts#L32) before submitting Ausgrid. Await `requested`, attempt Endeavour, and release the delayed request in `finally`. Reproduce the ignored answer in [SupplyChoice](site/ui/SupplyChoice.svelte) and [App](site/App.svelte#L160) before fixing it.

Continue through edit recovery, timer guidance, phone shortlist navigation, catalogue transitions, limited routines, scheduled rates, bill validation, and offer explanations. Use the [triage examples](audit/20261231-frontend-triage.md) and fixed [browser clock](test/site/fixture.ts). Run the [affected checks](TESTING.md#running-the-checks) per milestone. For final acceptance, use Node 26 via `mise exec --` for `npm run check`, `npm run test:coverage`, `npm run test:site`, `npm run build:storybook`, and `npx playwright test`. Verify the roadmap criteria, including the [four journeys](test/plan-comparison.md#four-household-acceptance-cases), and hand over for [separately authorised observation](ROADMAP.md#household-observation).

### Fresh chat prompt

> Read AGENTS.md, PROGRESS.md, ROADMAP.md, and audit/20261231-frontend-triage.md. Complete all nine P12c frontend milestones through final local acceptance, starting with the delayed 2113 network choice. Use fictional catalogues and the existing worker. Reproduce each defect, verify the fix, update the handover, and commit each milestone locally. Continue through the remaining milestones in this session. Stop at verified private preview before household observation, optional enhancements, engine changes, real catalogue work, beta, publication, push, or deployment.
