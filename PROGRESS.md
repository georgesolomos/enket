# Enket · current work

**2 January 2027 UTC · P13e.7 · Private comparison only**

## Checkpoint

From `16ffc67` through `8f869c5` and the guide in this checkpoint.
[Household replay](audit/market/experience.md#switching-and-missing-prices)
covers all four homes, both circuits, and both networks. With 10 kW solar
and 32 kWh usable storage in 5024, Flow leads on general supply and
Origin on a separate circuit. Check the meter and tariff. In 2113,
[GreenPower](audit/market/remaining.md#what-does-greenpower-add) adds
$52.12 a year for the solar-only home. Check how the bill is paid.

Matched offers have one tab each. Joining restrictions take precedence
over missing prices. [Private review](audit/market/counts.md#review-missing-prices-by-supply)
retains both reasons and reconciled the existing ledger. Catalogue scope
uses index and offer counts. Archived annotations are readable. New
snapshots omit the fixed label. Verified the two new fictional IDs.
The site now rejects a broken catalogue implementation.

Retailer exclusions preserve stars and bill references. The owner approved
[opt-in storage](DECISIONS.md#frontend-and-identity) for one home. Bookmarks
start fresh. Offline resume needs a loaded catalogue. Reload needs the server.
No eligibility, consent, or results saved. The guide explains the choices.

Local checks included focused Node and browser cases, check:coverage
(then corrected fictional pins, 13 operator tests, test:coverage with
2,311 passing, 99.42% lines and 95.32% branches, and four probes),
both Svelte checks and builds, release checks, worker parity, 292 site
tests, and 488 showcase tests with one desktop-only case skipped on phone.
Private Chromium checks used simulated phone and desktop widths.
The updated historical walkthrough passed 22 cases at each width,
unsupported 0872, bookmark retry, and all 64 pages of other listings.
The former midday slider and today's total-use slider answer different
questions. See the replay above.

After P13e.7, the owner requested a local preview update. Verified
`8dc38cc5` via `npm start` and stopped the server. The comparison baseline
stayed unchanged. Roadmap clarification only since then. Checked links
and diff. No code tests for this edit. Separate guide, site, Vite, and
test edits are pending in the working tree. Preserve them.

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
