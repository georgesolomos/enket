# Enket · current work

**2 January 2027 UTC · P13e.7 comparison filters · Private comparison only**

## Checkpoint

From `9a967d4`. A household hiding a retailer can still reach Shortlist
beside the other filters on desktop. The search field now shares space
with the filters independently of the price legend. Narrow screens still
wrap. No change to prices, plan eligibility, stored choices, or preview.

The [retailer test](test/site/retailers.spec.ts) reproduced two rows at
1,100 px before the fix and verified one afterwards. Repeated both
desktop cases, build, and release checks on the latest checkout.

Isolated on `6b610ce` during concurrent guide and engine work, static
and Svelte checks passed. Replaced linked dependencies with a local copy
for bundle checks. Coverage passed 2,315 tests and four probes. Both
builds, 314 site cases, and 488 showcase cases passed with one phone
skip. The [private walkthrough](audit/market/experience.md#local-review)
passed 22 cases per width, unsupported 0872, and retry. Inspected one
hidden retailer at 1,280 and 390 px. No engine edits, so skipped parity.

## Next steps

> Start [P13e.8](ROADMAP.md#p13e8-catalogue-maintenance-and-final-acceptance).
> Help a household trust its shortlist after prices change. First read
> audit/market/refresh.md and review/editions.md. Present actual changes,
> scheduled ends, the multi-retailer rehearsal, and measured human review
> effort separately. Ask the owner whether this suffices. Keep the real
> reset requirement until decided. Preserve .enket/remaining/baseline.json,
> .enket/catalogues/8dc38cc5/ store and ledger, .enket/remaining/split/,
> .enket/market-jan01, .enket/owner-plans.json, .enket/nation/confirmed.json,
> selectors, and the .enket/catalogues/fit-jan02/ preview.
> Follow audit/market/processing.md on copies.
> First test the [operator workflow](ROADMAP.md#make-the-catalogue-manageable-first)
> with the stale 5024 Lumo Basic preview. Then rebuild and restore editions,
> verify quiet and substantial updates, and reconcile losses across
> all four homes on every supply. Check privacy,
> performance, rollback, and rights against every roadmap criterion.
> Verify and commit milestones locally. Report unresolved evidence and
> owner decisions. Stop before P13f, hosting, activation, or push.
