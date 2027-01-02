# Enket · current work

**2 January 2027 UTC · P13e.7 settings · Private comparison only**

## Checkpoint

The owner approved [saving both household answers](DECISIONS.md#frontend-and-identity).
A fictional offer requiring both a Seniors Card and home EV charging now
remains a match on return. Uncheck either answer to restore the barrier.
Confirm eligibility with the retailer. Older homes start with missing
answers unchecked. Forget this home clears them. No consent or results saved.

All three panels restore together. A preset keeps the previous Custom
routine available. A second edit during calculation previously lost a
13% stored solar sale limit on reload, restoring 50%. Saving validated
inputs independently of prices fixed that. Recheck the household’s
limits before relying on a shortlist. Shared browsers expose these
settings to other users. Old links still open separately.

From `35b045b`. Verified in isolation from concurrent guide and engine
work. Reproduced the three failures on phone. Passed four focused Node
cases and 15 phone cases. On `ae9f53c` with these settings, check:coverage
passed (2,315 tests, 99.42% lines, 95.31% branches, and four probes).
Passed both Svelte checks and builds, release checks, 314 site tests,
and 488 showcase tests with one desktop-only skip on phone. No shared
engine change here, so skipped worker parity.

With the newer guide and favicon, explained both stored answers and
repeated static, build, and release checks. All 54 guide and storage cases passed.
The [private walkthrough](audit/market/experience.md#local-review)
passed 22 cases per width, unsupported 0872, and retry. No changes to
private inputs, selectors, or preview. Preserve separate guide, engine,
and test edits in the checkout.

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
