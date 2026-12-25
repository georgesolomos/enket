# Design for reviewed tariff components

P7b permits physical questions and hypothetical volume splits. A later priced component needs a separate, independently checked decision. This document describes that boundary. There is no active approval or executable override.

## First decision to test

Start with [Future X supply and single-rate imports](../audit/sapn/README.md#first-flat-component-check) on the pinned SA Power Networks revision. Verify the missing single-rate unit against the specified data standard version. Check an existing Type 4 customer, no controlled load, electronic bills, direct debit, no optional services and zero exports. These conditions are example inputs to establish. Unknown values must stay unknown. Reproduce the one-day, 4 kWh subtotal and keep the fee hold on the total. Separate supply and import decisions let one survive if the other fails.

## Proposed record

| Field group | Required evidence and rule |
| --- | --- |
| Identity | Version, decision ID, one component kind, endpoint, opaque ID, lastUpdated, SHA-256 of the raw response, adapter version and distributor. Reject any mismatch. |
| Evidence | Exact field pointers, supporting document identity and digest, retrieval date, relevant sections and scope of each claim. Record conflicting evidence, the precedence decision and rationale. |
| Validity | Reviewer identity, human approval time, explicit expiry, effective interval and separate sign-up bounds. Recheck freshness at use. Require the decision instant inside approval validity and the entire priced range inside the applicable component dates. Never carry a decision forward to a different revision. |
| Preconditions | Enumerated checks with expected values and evidence for network tariff, location, meter and circuit scope, existing or new customer, payment, delivery, optional services, benefit enrolment and any required operating permissions. Missing evidence cannot satisfy a check. Keep household answers local. |
| Interpretation | Only supported typed rules for source units, clock, boundary convention, effective seasons, reset period, included flows, tier order and interactions. Record per-component GST basis, treatment and precision. Require separate export scheme and origin checks, including any battery or grid-sourced share. |
| Effect | Name only the specific blocker codes and paths the decision can resolve. No free-form expressions or replacement prices. A decision cannot remove unrelated holds or grant other actions. Preserve the originals and record exactly what changed. |

## Verification boundary

A reviewer can use the [advisory queue](README.md) to gather evidence. A separate human decision and trusted adapter must validate the record against freshly verified inputs. Check for revocation, conflicting decisions, stale sources and missing prerequisites before every evaluation. Imported reports and model outputs cannot supply decisions. Preserve valid independent components when one fails. Expose a total only after every applicable component, fee and interaction is resolved and reconciled.

Start with negative tests for changed bytes under the same ID, another distributor or tariff, provisional or expired approval, a partial day, changed GST basis, unanswered conditions and conflicting decisions. Then test the pinned subtotal. Keep incentive authorisation, battery control and whole-plan settlement outside the first adapter.
