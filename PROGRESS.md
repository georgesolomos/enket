# Enket · current work

**2 January 2027 UTC · P13e.7 missing feed-in tariffs · Private comparison only**

## Checkpoint

From `79f3c84`. For 5024 with 10 kW solar and 32 kWh usable storage,
OVO934259SRE4 now estimates $657.19 a year on general supply.
[The website assumes no export income](DECISIONS.md#which-charges-count)
when the feed-in tariff is omitted. Check the retailer’s actual rate.
A positive rate could lower the bill. The plan details explain the
assumption and omit advice to sell. No stored sale permission added.
Older files lack the evidence needed to distinguish unresolved rates.

[January comparison](audit/market/remaining.md#what-if-no-feed-in-tariff-is-listed)
covered all four homes and both circuits in 5024 and 2113. No annual or
seasonal pick changed in the targeted wider comparison. Rebuilt on a
copy, matched all 18 strict ledgers, archived both local selectors,
and selected .enket/catalogues/fit-jan02/ for the private preview only.
Restarted the existing npm start server and verified `1ce9cdc0` on 4177.
Left it running. No loss baseline change, activation, or publication.

Verified separately from concurrent edits. On `35b045b` with this rule,
fixed a missing fixture import after check:coverage stopped. Focused
tests, check:static, test:coverage (2,318 passed), four probes, eight
zones (419 each), worker parity, release, and 310 site tests passed.
On `6c615cd` with the rule, the historical walkthrough passed 22 cases
per width, unsupported 0872, and retry. After removing sale advice,
passed the focused advice case, static checks, both Svelte checks,
test:coverage (2,320 passed), build, release, and 12 schedule cases.
Verified the actual OVO price and note offline at desktop and phone
widths. Skipped showcase journeys as no shared component changed.
Preserve separate comparison and test edits.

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
