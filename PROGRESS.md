# Enket · current work

**2 January 2027 UTC · P13e.7 return visits · Private comparison only**

## Checkpoint

From `0f9058e`. The owner replaced footer opt-in and home fragments with
[automatic local resume](DECISIONS.md#frontend-and-identity). A household
can return to its chosen routine, bill, limits, and starred versions.
Recalculate with the available catalogue. A changed export limit can
reverse a choice. In the fictional solar-only home at 5000, Export saves
$586.09 a year against Base, but costs $40.15 more at zero export.
The reversal survives reload. Verify limits and current rates before switching.

Keep one home per browser. Anyone sharing it can see the comparison.
**Change home** edits the details. **Forget this home** clears the record
and opens a blank form. [Old links](DECISIONS.md#bookmark-a-home) open
separately and lose their fragment. A reload returns to the saved home.
Confirm supply when asked. No eligibility, consent, or results saved.
Offline resume needs a loaded catalogue. Reload still needs the server.

Verified in isolation from concurrent guide and unpriced-offer edits.
Focused Node and phone tests passed. check:coverage stopped at lint.
After fixes, check:static, test:coverage (2,313 passed, 99.42% lines,
95.31% branches), and four probes passed. Both Svelte checks and builds
passed. Inspected desktop and phone headers. Release and 302 site tests
passed. Shared component suite passed 488 with one desktop-only skip
on phone. No shared engine change, so skipped worker parity.

[Private walkthrough](audit/market/experience.md#local-review) adapted
for the clean address and restored settings. Passed 22 cases per width,
unsupported 0872, and retry. At 2311 the saved refusal to sell spare
solar kept the $839.27 estimate and star after supply confirmation.
No private store, baseline, selector, or hosting changes. Separate guide
and offer edits remain in the checkout. Preserve them.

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
