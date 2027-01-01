# Reviewing a changed offer

A retailer changes the price for stored solar. Can a household still
earn that credit? Check the exact revision and the conditions on the
sale before changing the estimate. A separate decision controls what
can reach households.

**Keep all responses, queues, proposals, decisions, and reports private.**
Start from the repository root after [setup](../README.md#setup-and-checks).
No scheduled job or AI call runs here.

## Which decision do you need?

1. **What changed?** Check the
   [collector snapshot](collector.md#cache-and-replay)
   and compare complete listing sets. A failed collection can leave
   older evidence available. It cannot prove a withdrawal.
2. **Does this wording need investigation?** A
   [reviewer proposal](collector.md#handoff-to-a-local-reviewer)
   is advisory. Even an approved note cannot set a price or confer consent.
3. **Can a correction replace a listed field?** Follow the
   [decision journal](collector.md#managed-decisions) and keep the receipt.
   A change of revision can end the correction while the wording stays valid.
4. **Can a household see the new version?** Check the
   [national candidate](editions.md#review-a-national-candidate) and
   [source and attribution checks](release-readiness.md#independence-and-reuse).
   A successful build leaves the active edition unchanged.

The historical [flat charge](components.md), [timed import](timed.md),
and [export credit](exports.md) exercises use separate test decisions.
None authorises a real tariff.

## Rehearse without network access

On a fresh checkout run
`mise exec -- node --test "test/integration/ingest/*.test.ts"`. The
[review test](../test/integration/ingest/review.test.ts) keeps matching notes
on a capture of any age. A neighbouring success cannot renew it. Failed
collection still needs attention. A complete empty listing removes the job. The
[managed test](../test/integration/ingest/managed.test.ts) preserves the old
receipt. Use the [national example](editions.md#national-edition-pass) for a
synthetic price reset.

## Catalogue checks

The [owner chooses when to refresh](../DECISIONS.md#catalogue-maintenance).
A monthly review is one option.

**The current comparison is private.** Follow the
[independent comparison decision](../DECISIONS.md#independent-plan-comparisons).
Review factual API fields together. Check exceptions, supplementary
sources, assets, and credits separately. Use Enket’s own wording and
avoid retailer branding or implied endorsement.

The two operators use separate stores relative to the working directory.
`ENKET_HOME` affects the collector CLI only. In either store `verify` reopens
the active snapshot and files. Expect JSON null before first activation.

- [National `regional-8`](editions.md#national-edition-pass) —
  use `national/` and `national-authority/` under `.enket/`. Check the
  active pointer with `mise exec -- node src/ingest/update.ts verify`.

- [Historical `regional-5`](#historical-release) —
  use `publication/` and `release-authority/` under `.enket/`. Check the
  active pointer with `mise exec -- node src/ingest/publish.ts verify`.

1. Record the active pointer. Look for source changes, actual offer ends, and
   regulatory changes since the last pass. During a reset, measure human work
   on completeness, new structures, variants, documents, individual findings,
   outstanding queries, permissions, and release separately. Exclude pauses,
   machine time, and engineering.
2. Follow [collection](collector.md#cache-and-replay) once. Compare complete
   listing sets, including exclusions, network labels, and deferred details
   needed for selected offers. Check
   [manual sources](../audit/regional/tariffs.md#wa-review) separately.
3. Reconcile exact evidence, clocks, and coverage before changing projections
   or pins. Run [source checks](../TESTING.md#private-replays), build twice,
   validate, and test the
   [national](../audit/national/editions.md#recovery-and-household-outcomes) or
   [historical](../audit/regional/browser.md) results. Replaying historical
   inputs cannot renew evidence.
4. Check the actual output and obtain a signed owner decision. If no
   replacement is safe, retain the verified release with its age, respect the
   scope of any permissions, and address known withdrawals. Recheck the pointer
   and household result after changes. Rehearse signed transitions only in
   temporary storage with test authority.

### Historical release

Use [publish.ts](../src/ingest/publish.ts) for the
[pinned historical builds](../audit/regional/publication.md#build-and-validate),
including its `build national` sample.
[Candidate digests](../src/ingest/candidate.ts) restrict membership. Follow the
[historical rights and rollback procedure](../audit/regional/publication.md#manual-release-procedure)
and [operator tests](../src/ingest/publication.test.ts). Never reuse a
signature for a reversal.

For an offer missing from the feed, see [adding an owner quote](owner-plans.md).
