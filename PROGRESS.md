# Enket · current work

**2 January 2027 UTC · P13e.7 guide follow-up · Private comparison only**

## Checkpoint

From `c9d911c`. [How Enket works](design/comparison.md#how-enket-works)
has a shareable static address without household details. Direct visits
need JavaScript and no catalogue. From a loaded home, use Back or Escape
offline to keep the draft, routine, and stars. Reload needs the server.

The fictional timer example favours Free hours with midday charging and
Flat without it. Set and forget still allows free charging. Use Custom
and Never to test refusal. Check controlled load, payment, export limits,
and unquoted fees before switching. No pricing or consent changes.
[Source rights and capture dates](review/release-readiness.md) still need
confirmation before publication. No household usability study this turn.

[Previous household checks](audit/market/experience.md#switching-and-missing-prices)
cover both circuits and all four homes. The previous local preview check
verified `8dc38cc5`. The server was stopped and the baseline preserved.
No selector, preview edition, or private store changes here.

Local checks included focused bookmark and guide tests. check:coverage
stopped at a browser global in shared TypeScript. Passed the pathname
in, then passed check:static, test:coverage (2,312 tests, 99.42% lines,
95.32% branches), four probes, and both builds. Repeated static checks
and Storybook after final copy and fixture edits. Site run passed 296
of 298. Fixed the one-page replacement fixture at both widths. All 36
guide, catalogue, and listing checks passed on rerun with release checks.
Inspected desktop and phone layouts. No shared UI or engine changes,
so skipped showcase journeys and worker parity.

The obsolete private driver expected old names and controls. The
[updated replay](audit/market/experience.md#local-review) passed all
22 cases per width, unsupported 0872, and bookmark retry. No pending
guide edits or blockers.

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
