# Enket · current work

**2 January 2027 UTC · P13e.7 guide · Private comparison only**

## Checkpoint

From `7ce5ff6`. [How Enket works](site/ui/HowItWorks.svelte) answers
four questions before any optional detail. A home that can charge free
at lunch may prefer a plan with expensive evenings. The worked example
shows when that choice reverses. Check the timer, eligibility, and fees.
The NEM12 FAQ explains why 2 kWh exported cannot reveal 5 kWh generated
and 3 kWh used directly, or what a new routine might save.

The private guide explains offer coverage with the sources. Fictional
builds retain a visible warning. Other preview labels are unchanged.
[Saved homes](DECISIONS.md#frontend-and-identity) still resume in the
same browser. Shared addresses omit household details. Reload needs the
server. No pricing, storage, selector, baseline, or hosting changes here.

Verified in scratch copies to preserve concurrent edits. On `0f9058e`
with the shorter guide, focused Node and phone cases, check:coverage
(2,312 passed and four probes), both builds, release, and 298 site tests
passed. Inspected desktop and phone layouts. The historical private
walkthrough passed 22 cases per width, unsupported 0872, and retry.
Those runs preceded the final FAQ, label, and automatic resume changes.

On `7ce5ff6` with final wording, check:static, both Svelte checks,
both builds, release, and all 24 guide cases passed across three browsers
at two widths. Skipped showcase journeys and worker parity for this
site-only change. No household usability study. Unrelated offer and
favicon edits remain in the checkout. Preserve them.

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
