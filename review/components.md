# P7c · Reviewed supply and flat imports

[Check the adapter](../src/components/flat.ts) against the [portable tests](../test/integration/components/flat.test.ts) or replay the pinned [Future X example](../audit/sapn/README.md#first-flat-component-check) with the private archive.

```sh
mise exec -- node --test test/integration/components/flat.test.ts
mise exec -- node audit/sapn/report.mjs --components
```

The historical result uses **test decisions** and an invented network tariff. For 26 December 2026 in Adelaide, 4 kWh of metered imports and zero exports give $1.63682909 in daily supply and $1.52401092 for imports. The subtotal is $3.16084001 ex GST and $3.48 with the illustrative 10% conversion. The fee and feed-in holds survive. No actual retailer approval has been created.

The [timed import rehearsal](timed.md) shares verification code and uses its own test-only register. The flat adapter accepts no timed decision.

## Household inputs

The Node API accepts one local request. Use the [v1 profile](../src/profile.ts) for postcode, distributor, network tariff, site clock and metering. Supply the extra service answers beside it, as in the [historical exercise](../audit/sapn/components.ts). The v1 profile and report formats are unchanged.

```ts
const result = await checkCachedFlat(root, endpoint, planId, {
  profile,
  conditions: {
    customer: 'existing',
    controlledLoad: false,
    payment: 'direct-debit',
    delivery: 'electronic',
    optionalServices: false,
    benefitEnrolment: false,
  },
  start: '2026-12-25T13:30:00Z',
  end: '2026-12-26T13:30:00Z',
  trace: { intervalMinutes: 1440, importWh: [4000], exportWh: [0] },
})
```

Those answers describe the only configuration this first adapter supports. Ask for them explicitly. Do not preselect them. Unknown or incompatible answers withhold both components and return the field names in `serviceChecks`. The site must have a Type 4 smart meter and a confirmed network tariff matching the decision. The ordinary plan eligibility screen must pass. The offer must support direct debit and one local single-rate tariff period. Supply complete contract days and a fixed meter trace with no exports. No battery action is requested or authorised.

## Two entry points

- `rehearseFlat` takes archived bytes, their listing and archive date, a test instant, the request, a test register and a supporting document reader. The archive date is measured from UTC midnight for the seven-day test. The discovery archive lacks per-response fetch times. The exercise hashes a local test note and labels all results `mode: 'test'`. That note cannot verify the actual tariff or customer terms.
- `checkCachedFlat` uses the current system clock and the trusted local archive. It [verifies](../src/ingest/snapshot.ts) the latest snapshot, checks for a changed snapshot during verification and rereads the referenced detail by digest. A retailer error, a future timestamp, or a last successful refresh or detail capture at least seven days old holds both amounts. This age limit follows the collector's refresh interval. Full snapshot verification on every call is deliberately conservative for the private pilot and needs measurement before wider use. A missing capture, corrupt archive, malformed JSON or invalid request raises an error.

The local reviewer controls the archive and decision files. The [advisory review queue](README.md), household request, imported report and model output cannot supply a live approval. File access is the trust boundary. Hashes detect changes against the trusted record. They cannot authenticate a reviewer or prove that a cited document supports the interpretation. Keep the register private and separate from any automated writer.

## Decision register

The trusted path is `<root>/components/<raw-detail-sha256>.json`. Read it afresh for each evaluation. The [schemas and verifier](../src/components/decisions.ts) implement the following contract.

| Field group | Rule |
| --- | --- |
| Envelope | `format: 'enket.components'`, version 1, separate arrays `supply` and `imports` of pairs `{ decision, approval }`. An absent component has no authority. A malformed component holds only that side. |
| Decision identity | Unique ID within the component, purpose, component kind, adapter 1, endpoint, opaque ID, last update, requested detail version 3 and SHA-256 of actual response bytes. A revision change needs fresh review. |
| Scope | Match distributor, postcode, time zone, tariff, meter and smart meter status against the local site. Both the decision and the household must satisfy the six explicit service checks above. |
| Evidence | Identify each supporting document, its byte digest, retrieval instant and sections. Store the original bytes in the [local object store](../src/ingest/store.ts). Each document must exist, match its digest and predate or coincide with approval. Record conflicting claims, the rule taking precedence and the rationale. A human checks meaning and currency before approval. |
| Approval | Live decisions require both `purpose` and approval `kind` to be `human`. The approval names a reviewer and binds the validated decision using `hash(canonical(decision))`. Only state `approved` qualifies. Replace the state with `revoked` to withdraw a decision. Duplicate IDs or simultaneous current approvals for the same component hold that side. This first register supports one active scope per component per response. |
| Dates | Use UTC instants for approval, expiry, sign-up and component bounds. Approval and sign-up windows include their start and exclude their end. The full priced range must fit inside the component interval and source revision. Approval must be current at evaluation. |
| Interpretation | The only clock is LOCAL. Each component requires `exclusive-assume-10-percent`. Paths and actions are fixed by the schema. No replacement price, free-form expression, alternative source unit, fee waiver or benefit permission is accepted. |

The [test register builder](../audit/sapn/components.ts) illustrates the structure. Its service evidence, document, reviewer and dates are synthetic. Live authoring and revocation currently require trusted local file management. There is no approval UI or connection to an AI reviewer.

## Effect and audit trail

Supply uses the source's single daily charge. For imports the only supported decision supplies the missing KWH unit for a single unbounded P1D rate on a private copy. The [CDR EnergyPlanTariffPeriodV2 schema](https://consumerdatastandardsaustralia.github.io/standards/index.html#energy-apis) specifies this default and the GST-exclusive basis for these fields. The adapter checks that re-normalisation removes only the exact missing-unit hold. Explicit units, other period shapes and quota or tier pricing need separate support.

Each component is `checked` with a decision reference and amount or `held` with a reason. Preserve `originalHolds`, the resolved subset and `remainingHolds`. Unknown imports leave supply visible and vice versa. Both amounts are required for a subtotal. The [settlement engine](../src/billing/bill.ts) exposes exact internal numerators so the illustrative conversion rounds once. The result cannot clear fees, apply export credits, simulate dispatch or produce a bill. `totalAUD` is always null.
