# Enket · current work

**2 January 2027 UTC · P13e.7 guide · Private comparison only**

## Checkpoint

From `6c615cd`. [What makes Enket different?](site/ui/HowItWorks.svelte)
explains how the same dinner can draw on the grid, stored solar, or
cheaper earlier purchases. The free allowance may also cover the house.
Charging losses, reserve, and export limits can change which plan wins.
Try Custom and set Grid charging to Never to test that choice. Regional
patterns are estimates. No competitor ranking or actual savings claim.

Guide copy only. Verified on isolated copies to preserve concurrent work.
On `35b045b` with the expanded section, 23 dispatch tests, four focused
phone guide cases, check:coverage (2,314 tests, 99.42% lines, 95.33%
branches, and four probes), both Svelte checks and builds, release,
and 308 site cases passed. Inspected desktop and phone layouts.
The [private walkthrough](audit/market/experience.md#local-review)
passed 22 cases per width, unsupported 0872, and retry.

With the saved-settings commit and final Custom wording, repeated
static checks and the Storybook build. Stopped before another browser
run at the owner’s request. Keep future copy-only checks focused.
No shared UI or engine changes here. Skipped showcase journeys and
worker parity. No private data or preview changes. Preserve concurrent
offer, engine, documentation, and test edits.

## Next steps

> Start [P13e.8](ROADMAP.md#p13e8-catalogue-maintenance-and-final-acceptance).
> Help a household trust its shortlist after prices change. First read
> audit/market/refresh.md and review/editions.md. Present actual changes,
> scheduled ends, the multi-retailer rehearsal, and measured human review
> effort separately. Ask the owner whether this suffices. Keep the real
> reset requirement until decided. Preserve .enket/remaining/baseline.json,
> .enket/catalogues/8dc38cc5/ store and ledger, .enket/remaining/split/,
> .enket/market-jan01, .enket/owner-plans.json, .enket/nation/confirmed.json,
> selectors, and preview. Follow audit/market/processing.md on copies.
> First test the [operator workflow](ROADMAP.md#make-the-catalogue-manageable-first)
> with the stale 5024 Lumo Basic preview. Then rebuild and restore editions,
> verify quiet and substantial updates, and reconcile losses across
> all four homes on every supply. Check privacy,
> performance, rollback, and rights against every roadmap criterion.
> Verify and commit milestones locally. Report unresolved evidence and
> owner decisions. Stop before P13f, hosting, activation, or push.
