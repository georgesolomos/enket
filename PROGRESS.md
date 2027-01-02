# Enket · current work

**2 January 2027 UTC · P13e.7 retailer dialog · Private comparison only**

## Checkpoint

From `a6c3925`. A household can search [Retailers](site/ui/Retailers.svelte)
without losing its place when no names match. One focus outline marks
the field. Plan counts align separately from the names. Show all retailers
restores excluded brands. A hidden retailer can change the shortlist.
No change to prices, eligibility, storage, or preview.

Verified in isolation on `07ff38b` alongside separate guide edits.
Both Svelte checks, builds, release checks, check:coverage (2,320 tests
and four probes), 316 site cases, and 488 showcase cases passed with
one phone skip. The [retailer test](test/site/retailers.spec.ts) covers
focus on opening and stable search position through an empty result.
Checked 27 fictional retailers at 1,280, 390, and 320 px, including
keyboard scrolling, focus return, and accessibility. The
[private walkthrough](audit/market/experience.md#local-review) passed
22 cases per width, unsupported 0872, and retry. No engine changes,
so skipped worker parity. Preserve concurrent guide edits.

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
