# Enket · current work

**2 January 2027 UTC · P13e.7 bill guide · Private comparison only**

## Checkpoint

From `b797b95`. [How Enket works](site/ui/HowItWorks.svelte) now
explains the bill immediately after the introduction. It follows the
same home through hourly usage, offer rules, and yearly costs. Free
charging can change the pick, but the home may share the allowance
and prices can change. A short takeaway explains the difference.

Guide copy and heading order only. Focused verification per owner
preference. Formatting, diff review, site build, release checks, and
four phone guide tests passed. Skipped broader suites and private replays.
Preserve concurrent comparison and retailer test edits.

The [previous preview](audit/market/remaining.md#what-if-no-feed-in-tariff-is-listed)
used `1ce9cdc0` on 4177 with no assumed export income for an omitted
feed-in tariff. Check the retailer’s actual rate. No pricing, selector,
preview, or baseline changes in this guide update.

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
