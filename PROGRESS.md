# Enket · current work

**2 January 2027 UTC · P13e.8 private catalogue maintenance**

## Checkpoint

From `e6a11bc`. The owner wants automatic switching after successful
checks, separate test runs, a short terminal report, and a check-in
on major decisions. See the [procedure](audit/market/processing.md#how-enket-picks-up-new-plans)
and [5024 evidence](audit/market/refresh.md#can-a-5024-household-see-the-reviewed-estimate).
The private site still serves fit-jan02. No real selectors changed.
Preserve the unrelated HowItWorks.svelte edit.

The TypeScript assessment records inputs, generation, rules, results,
and lost prices. The terminal report distinguishes the running preview,
the intended one, the latest assessment, and the starting comparison.
Two private rebuilds matched fit-jan02. A later quiet collection
switched successfully on a copy. No real reset or timed human review.
Focused tests, check:coverage (2,323 tests), and test:browser passed.
The new leader comparison ran separately on retained ledgers.

## Next steps

> Continue [P13e.8](ROADMAP.md#p13e8-catalogue-maintenance-and-final-acceptance).
> Help households trust the same shortlist after a price change. First
> check the website circuit replay in .enket/scratch/p13e8/split against
> .enket/remaining/split. Preserve .enket/remaining/baseline.json,
> .enket/catalogues/8dc38cc5/ store and ledger, fit-jan02, both selectors,
> .enket/market-jan01, .enket/market-automatic-1798777839727,
> .enket/owner-plans.json, and .enket/nation/confirmed.json.
> Follow audit/market/processing.md on copies. Verify routine recovery,
> retention, price checks, all four homes on every supply, privacy,
> performance, and rights. Report unmet criteria, including human
> minutes and the substantial real price change. Check major decisions
> with the owner in plain language. Verify and commit milestones locally.
> Stop before P13f, hosting, activation, or push.
