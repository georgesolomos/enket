# Enket · current work

**The approved [comparison design](design/eucalyptus.md#comparison-layout) is implemented in [Storybook](site/README.md).** The original production page remains retired. No production integration or deployment. [P12](ROADMAP.md#p12-build-the-website) remains open.

After [setup](README.md#setup-and-checks), run `mise exec -- npm run storybook`. Start [without a current plan](http://127.0.0.1:6006/?path=/story/plan-comparison--without-current-plan) or [with Base](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters). These fictional Adelaide examples recalculate locally. The [original prototype](design/README.md#historical-prototype) remains the interaction reference.

## What changed

Households can compare three periods independently and open the exact plan behind each pick. The [settings row](site/ui/ComparisonSettings.svelte) keeps one panel open and retains drafts. The [table](site/ui/PlanTable.svelte) starts with the lowest annual cost, with savings underneath. The [worker](src/national/README.md#can-i-inspect-this-option-or-switch) supplies exact matching order separately from the reference. Pricing and dispatch rules are unchanged. [Saved files](site/README.md#what-stays-local) ignore retired search text.

Verification for the comparison change based on `0f15d09` used Node 26. `check` and `test:coverage` passed 1,969 tests with 99.57% line and 96.64% branch coverage under `src/`. `test:browser` matched Node in Chromium for 97 journeys and 81 annual estimates. `test:showcase` passed 386 desktop and phone checks. Checked [sorting, filters and settings](test/showcase/order.spec.ts), keyboard, emulated touch, enlarged text, axe, offline edits and local documentation links. Compared the layout with the Adelaide reference at 1280 and 390 px and checked 320 px. No physical phone, screen reader, hosted CI, private replay or production verification.

The [reviewed sample](audit/national/editions.md#regional-measures) has no supported annual estimates. Preserve the [distribution hold](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates) and [remediation triggers](audit/findings.md#remediation-review-follow-ups). Recheck by 5 January 2027 UTC or earlier on change. Renew or remove reviewed examples before 1 February 2027 UTC.

## Next steps

Review the running comparison with the owner before starting the production site. Use the [comparison checks](design/eucalyptus.md#comparison-review-checks) to see whether a household can tell why Export leads for summer and Reward for winter, verify an exact reference and find the right timer. Address requested component changes in Storybook. No private data is needed. Reserve the [four end-to-end journeys](test/plan-comparison.md#four-household-acceptance-cases) for the replacement site.

> Read AGENTS.md and PROGRESS.md. Review Enket’s implemented annual, summer and winter choices on desktop and phone. Show any proposed changes before implementation. Complete approved Storybook changes, verify and commit locally. Stop before production integration, tariff changes, publication, push or deployment.
