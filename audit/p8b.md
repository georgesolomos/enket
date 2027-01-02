# P8b · Free 4 credit correction

26 December 2026 · Postcode 5000 · [Prototype journeys](../design/prototype.md#p8a3d-worked-journeys)

The [probe](p8b.mjs) tests an illustrative credit at one instant. No correction was authorised. For the implemented paths see [effective credits](../src/home/pilot.md#private-build), [review history](../review/collector.md#managed-decisions) and [refresh evidence](regional/refresh.md). The [national contract](../src/national/README.md) supersedes the draft page API.

## Start with the decision that changes

At 5000 with 10 kW solar and **no battery**, P8a suggests OVO 704475 because it is the only Free 4 version with an annual example. Give the same applicable retailer credit to all four exact revisions in a disposable copy of the example and **704473 becomes the suggestion**. It costs about $2,478 versus $2,760 a year, a $281 difference calculated before rounding. The credit unlocks the comparison. The difference comes from purchases. Both versions have the same supply, the same 4 kWh overnight demand and 8 kWh evening demand, and the same free midday use. Without storage the cheaper overnight price cannot compensate for the higher evening rate.

The source rates give an independent check using the guide’s purchase uplift and 365 repeated days.

```text
704475 minus 704473 = [4 × (0.2959 − 0.381) + 8 × (0.5111 − 0.381)] × 1.10 × 365
                    = $281.2106
```

For **battery only**, exports are zero. The same correction must leave the [winter reversal](../design/prototype.md#p8a3a-free-4-worked-case) intact. Balanced favours 704475 at $3.45/day over $5.13. Set and forget favours 704473 at $5.13 over $5.23. A correction test that checks only the rendered rate misses both consequences.

### Source conflict

Verified the [four exact ID/update pairs](../design/prototype.md#p8a3a-free-4-worked-case) against the private regional capture. In all four, `electricityContract.solarFeedInTariff` contains RETAILER/OTHER at AUD 0.01/kWh and GOVERNMENT/PREMIUM at 0.44. Both single tariffs say P1Y, 2023-07-01 through 2024-06-30. Offers begin 2026-10-01. The two separate controlled circuits also have stale dates. The four independent EME listing checks support the retailer amount. They supply no new end date.

The prototype hard-coded 1¢ for 704475 alone and styled the other revisions as missing. With the raw dates, the historical household engine has no supported solar-only pick. Check both [correction states](../test/integration/offers/free4.test.ts), including holds, explanations, exact pins and selection. A correction to a flat retailer credit cannot authorise a dispatch schedule or a government benefit.

### Proposed correction boundary

1. **Observe privately.** Verify the snapshot and bytes, reconcile listing and detail and select geography. Split structural extraction from interpretation. Keep original values, missing fields, source paths, payer, scheme, absolute dates and defects in immutable observations. Preserve contradictory prose privately. A missing field must be representable before validation of a complete rate block would discard it.
2. **Resolve a typed fact before any dependent derivation.** Use an append-only private register. Each decision records ID, author, recorded instant, evidence references and digests, rationale, typed value with units/tax, effective interval or revision applicability, explicit targets and any superseded decision. Record the source fingerprint at review and each subsequent match. For Free 4 enumerate the four exact `ovo-energy` IDs including suffix, each paired with its own lastUpdated, SA Power Networks and postcode 5000. Require the reviewed residential electricity product and a unique flat RETAILER/OTHER kWh slot. No family wildcard or array index. The atomic value is **AUD 0.01/kWh excluding GST, applicable to this offer revision**. This replaces the retailer amount and applicability together. It invents neither a calendar end nor yearly recurrence.
3. **Derive once.** Build a separate effective view with typed applicability, then derive features, date/overlap checks, access predicates, hypotheses, rate tables and reasons from it. Do not re-read the superseded field from Detail. Drop the stale retailer-date question and any duplicate-window inference based solely on the old dates. Retain the government evidence and independent combination, origin, entitlement, meter, network, fees, controlled circuit and 24 kWh fair-use questions. A direct-solar example using only the retailer credit must say so. It grants no charging or stored-energy rights. A positive amount alone cannot clear any of these checks.
4. **Publish only allowlisted results.** Emit the applicable credit as a fact with no warning about the superseded date. Keep original bytes, before/after values, notes, author and evidence bindings private. Include a new immutable catalogue version when effective content changes, even without a source refresh. Pin the private build to source manifest, register history position, build instant and extractor/rules versions. Invalidate derived caches and any dependent authorisations on changed inputs. Old builds remain reproducible.

| Change | Resolution for new builds |
| --- | --- |
| Refetch, reordered entries or contradiction within scope | Re-resolve from observations every build. A different fetch timestamp or byte hash alone cannot undo an authoritative fact. Log drift. Match the semantic slot and scope again. A conflicting price or date loses within scope. Digest-bound settlement decisions still require their own exact evidence. |
| Missing value or changed shape | A complete correction can supply an absent owned field. An absent entire slot needs an explicitly authorised addition with enough identifying fields. Never guess which of two retailer entries to replace. Ambiguous identity, incompatible units or a structural change stop that resolution and raise a review issue. Withhold the dependent value until resolved. |
| New ID, update, postcode or network | No inheritance for these four targets. Expose new observations on their merits and queue the changed revision for review. Keep a disappeared pinned revision identifiable and unavailable for new comparisons. A separate explicit product scope can survive revisions, as with [standard ZEROHERO membership](../src/interpret/vpp.ts). Bind it to that product and property only. |
| Overlap and replacement | Reject intersecting active writes to the same fact, even identical writes or broad versus narrow scopes. Check intervals as half-open and check again when new records match. Replace atomically by naming superseded decisions and preserving any residual scopes. On build conflict retain the last good release with visible age. Never select by file order or silently use raw data. |
| Withdrawal, expiry or delisting | Append a revocation with actor, reason and effective instant. On withdrawal or explicit expiry recompute from the **current** observations. For unchanged Free 4 this restores the stale evidence and withholds the dependent price absent a separate defensible hypothesis. The prototype handles 704475 separately as an illustrative assumption. Delisting needs complete listing evidence. Failed refreshes preserve last good data and age. A correction cannot resurrect a delisted offer. |

[Review IDs](../src/ingest/review.ts) intentionally erase ordinary positive prices and omit IDs and updates. Wording approval cannot key an override. [Component approvals](../src/components/decisions.ts) bind a particular calculation, service and evidence digest. Keep those narrower. Local manual references and imported studies cannot write either register.

### Reproduce the experiment

```sh
mise exec -- node audit/p8b.mjs
# Optional historical check with .enket/p8a3/capture.json and its objects
mise exec -- node audit/p8b.mjs --regional
```

The first command uses reduced facts and synthetic changes, including an unrelated ID, changed scope, conflicting refresh, duplicate decision, ambiguous slot, removal and replay. The second checks [extraction](../src/interpret/bands.ts) on archived bytes first. The probe models one active set at one instant. The historical browser experiment at `e4d50ff` is retired. [Pilot expectations](../test/integration/offers/free4.test.ts) retain the four exact corrections and winter decision. The [national winter case](../test/historical-comparisons.md#why-the-winter-choice-changes) uses a different overnight price.
