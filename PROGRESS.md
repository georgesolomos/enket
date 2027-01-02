# Enket · current work

**2 January 2027 UTC · P13e.8 private catalogue maintenance**

## Checkpoint

From `ef768eb`. The owner chose automatic switching after successful
checks, separate research runs, a short terminal report, and
[agent investigation](review/README.md#ask-an-agent-to-investigate).
Check major decisions with the owner in plain language. The owner
[accepted the practice test](DECISIONS.md#catalogue-maintenance) for
now. Revisit at the next real price change.

[Operator checks](audit/market/refresh.md#can-a-5024-household-see-the-reviewed-estimate)
restored both Lumo Basic estimates and the meter warning on a copy.
The later quiet download reproduced `033e5413` with no lost prices.
The older comparison starting point explains 2,710 different strict
winners. No change against fit-jan02. All 23,872 website cases retained
prior prices and picks. See [results](audit/market/refresh.md#does-the-later-download-change-a-pick).
Preserved the real preview, selectors, and unrelated HowItWorks.svelte edit.

Passed focused checks, check:coverage (2,323 tests), worker parity,
316 site tests, private browser checks, seven bill references, 808
full-calendar checks, and replay hashes after scratch cleanup.
No new live collection, human timing, public permissions, or deployment.
No showcase suite or physical device run. Sampling parity alone cannot
certify every retailer price. P13e.8 remains open.

## Next steps

> Continue [P13e.8](ROADMAP.md#p13e8-catalogue-maintenance-and-final-acceptance).
> Help a household trust its shortlist after the next update. First
> run `mise exec -- node audit/market/operator.ts status`. Reconcile
> the report with audit/market/refresh.md and .enket/p13e8/quiet/,
> split/, network-counts.csv, and holds.ndjson. Follow
> audit/market/processing.md on copies. Preserve .enket/remaining/baseline.json,
> .enket/remaining/split/, .enket/catalogues/8dc38cc5/ and fit-jan02/,
> both selectors, .enket/market-jan01, .enket/market-automatic-1798777839727,
> .enket/owner-plans.json, and .enket/nation/confirmed.json.
> Audit remaining independent price, offer lifecycle, supplementary
> source, and reuse evidence against each exit criterion. Investigate
> exceptions before escalating a decision. Record human effort only
> when observed and confirm collection cover. Revisit the practice
> test at the next actual price change. Verify and commit milestones
> locally. Report blockers. Stop before P13f, hosting, activation, or push.
