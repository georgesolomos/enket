# Enket checkpoint · Eucalyptus design

**[P12b](ROADMAP.md#p12b-production-frontend) passed locally. [Eucalyptus](ROADMAP.md#eucalyptus-before-private-preview) is the current focus.** Can I spot a useful timer and understand the conditions before I act?

## Design direction

The owner chose [Svelte and Eucalyptus](DECISIONS.md#frontend-and-identity) for a friendly household tool. Green and gold represent Australia, trees and sunlight. Keep the action and its conditions visible together. Let households expand the detail. A local component showcase is agreed. Storybook is proposed. The [design system](design/eucalyptus.md) distinguishes the direction from provisional values. The active choice is [typography](design/typography.md).

This documentation pass from `680a6b8` changes no site code or dependencies. Verified the candidate licences, rendered actual Latin variable files in Chromium, checked digit widths at three weights, calculated contrast pairs and replayed the synthetic winter reversal. No font files added. P12b runs below are historical. No repeat of the full suites, private replays or participant testing for this documentation change.

## Current implementation

- `5fe2f99` added [correlated worker replies](src/national/README.md#what-happens-if-an-update-stalls), safe error stages, the leader without a crossing, editable shares, exact reward frequency and [simple household rates](src/national/README.md#local-edits-and-household-prices). A local reference cannot become a catalogue offer.
- `e4d50ff` built the [site](site/README.md) and isolated desktop and phone checks. The four first visits use only postcode and ownership. Start on Any to retain uncertain imports and local timers. Stars, kept keys and the pin are independent. Missing credits, disputed hours and withdrawals stay visible. File imports validate version and units and recalculate against the worker’s catalogue.
- The acceptance change on `e4d50ff` retires the runnable page, its embedded offers, pricing, curation and ordered script. [CI](.github/workflows/check.yml) builds the site and runs the new projects. The [journey inventory](test/plan-comparison.md) explains the winter price difference and other intentional changes. Preserve frozen pilot tests, private provenance and the separate historical release store.

Run `mise exec -- npm run preview` and open [the loopback site](http://127.0.0.1:4173). The synthetic 5000 solar-only example saves $637.82 on EXPORT compared with BASE. A zero export limit changes that to $40.15 more. At 3062 on AusNet a battery-only winter example has 3.9 kWh of room with a disputed price. These examples establish neither a bill nor eligibility.

## Verification and limits

- Baseline `5ae082b` passed 1,865 tests with the esbuild approval subsequently committed separately as `079a366`. Before retirement, the local P8a.3 verify (681 details, zero requests), report diff and expanded checks, old journeys, correction and browser parity passed. Worker milestone passed eight host zones with seed 47, including recovery and annual answers.
- The final code and CI changes on `e4d50ff` passed a clean tracked-file copy, offline locked install and Node 26.15.1 check and coverage. **1,877 passed**, 99.55% lines and 96.83% branches for `src/`. Readability clean. Chromium worker parity includes 97 national journeys and 81 annual cases. The [four-asset build](site/build.ts) passed dependency and leakage checks. The actual loopback server reproduced the $637.82 saving.
- **52 Playwright checks passed** in four workers with CI mode, including the [four households](test/site/journeys.spec.ts), offline imports, redirected and interrupted refresh, keyboard focus, accessibility tree, axe, 320–1280 px layout and full tied interval. Inspected desktop and phone renders. Battery only passed alone on phone. In a disposable copy only that journey failed with 99.2 substituted for 5.2 kWh, three others passed. See [reproduction](TESTING.md#how-the-plan-comparison-check-works). No hosted CI run, physical phone, human screen reader session, participant timing, deployment or push.
- Private [historical checks](TESTING.md#private-replays) passed, including empty report and count diffs, pinned join validation, static replay, 41 details and 82 component outcomes. The historical disputed suggestion remains historical. National validation matched all twelve revisions offline. Both private builds and [18 network measures](audit/national/editions.md#regional-measures) matched. Twelve actions in nine files, no complete seasonal pairs or yearly estimates. No new live evidence or human review.
- Keep [distribution holds](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates), [proposed coverage targets](audit/national/editions.md#proposed-minimum-for-owner-agreement) and [remediation triggers](audit/findings.md#remediation-review-follow-ups). Recheck before 5 January 2027 UTC or earlier on change. Renew or remove strategy reviews before 1 February. Measure human review separately. Preserve ignored discovery and `.enket/` archives. They are unnecessary for synthetic preview.

## Next steps

**[Eucalyptus · typography first](design/typography.md).** Start with the owner’s response to the three specimens. If no choice has been recorded, keep it open. Ask for one design decision at a time.

1. Record the selected typeface, why it suits households and how its licence travels with the site. Keep the selection separate from installing or migrating the frontend. Check the style guide against the decision, verify links and commit the documentation locally.
2. For the subsequent implementation assignment, start with the [showcase cases](design/eucalyptus.md#component-showcase). Show the useful winter timer and the disputed price using the same Svelte components. Review remaining design choices in context. Preserve static delivery, [worker boundaries](ARCHITECTURE.md#national-household-contract), [four household journeys](test/plan-comparison.md#four-household-acceptance-cases) and [verification](TESTING.md#how-the-plan-comparison-check-works).
3. Keep [P12c](ROADMAP.md#p12c-private-preview-and-usability) separate. Household observation, the 15-second shortlist measure and retesting misunderstandings remain outstanding. No tariff changes, new real selections, distribution, deployment or push.

> Continue Enket’s Eucalyptus typography review. Use the owner’s feedback on design/typography.md to settle the font for a friendly household tool. Keep Svelte and the green and gold direction. Verify and commit the design decision locally with its handover. Stop before the showcase build, frontend migration or P12c.
