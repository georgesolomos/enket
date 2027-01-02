# Enket · current work

**2 January 2027 UTC · P13e.7 favicon · Private comparison only**

## Checkpoint

From `ae9f53c`. A household can recognise Enket in a tab when moving
between its shortlist and the guide. Both pages embed the same gold
[Day shift sun](design/eucalyptus.md#day-shift) on ink. No extra request,
household data, or change to plan choices. Missing offer terms can still
prevent a yearly estimate.

Isolated from concurrent guide and offer work on `7ce5ff6`. Passed
check:coverage (2,313 tests and four probes), both Svelte checks and
builds, three focused guide cases, release checks, and 302 site cases.
Checked final inline formatting and compared Chromium renders at 16 and
32 px on light and dark backgrounds. Both pages matched. No shared
component or engine changes, so skipped showcase tests and worker parity.

On `ae9f53c` with the favicon, repeated build and release checks.
Both embedded icons matched the inspected versions and the sun paths
matched the header logo.
The [private walkthrough](audit/market/experience.md#local-review)
passed 22 cases per width, unsupported 0872, and retry. No changes to
private inputs or preview. Preserve concurrent guide and settings edits.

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
