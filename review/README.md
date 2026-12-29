# Local ingestion and review

Run from the repository root after [Node setup and installation](../README.md#setup-and-checks). The only runtime dependency is Zod. Set ENKET_HOME to isolate a different archive. The default .enket directory is local and ignored by Git. Nothing runs on a schedule or calls an AI service.

The [P7c component register](components.md) is separate. Approving an advisory proposal here grants no pricing authority.

## Cache and replay

For a live collection, run `node src/ingest/cli.ts refresh globird`. This contacts the retailer endpoint and updates the local archive. With an existing snapshot these commands work offline.

```sh
node src/ingest/cli.ts verify
node src/ingest/cli.ts snapshot
node src/ingest/cli.ts queue > "${ENKET_HOME:-.enket}/queue.json"
```

Pass multiple [directory slugs](../audit/discovery/endpoints.txt) to refresh a subset. Use `refresh --all` for the entire directory, which can require thousands of requests on the first pass. Add `--force` to recheck details regardless of age. For a duplicate across pages, retry the affected endpoint separately with `--smaller-pages` (950 instead of 1,000). The rejected pass stays in history. Never splice the two page sets. Regenerate queue.json after refreshes and approvals. It is an export, not the source of truth.

* Each pass reads every electricity listing page for each selected retailer. A changed list record, new ID, or seven-day-old detail triggers a detail fetch. Three workers share each retailer's queue. Transport and body read failures, timeouts, HTTP 408, 429 and server errors share three attempts per request. Each attempt has a 20 second timeout. Backoff starts at one second and doubles. Honour Retry-After or defer if the combined waits would exceed 60 seconds. Accept only HTTP 200 with no conflicting API version. A failed retailer exits nonzero while successful retailers can still advance.
* The archive stores response bytes and manifests under objects/ by SHA-256. The manifest records request URL, version, capture time and hash. New HTTP attempts also record status (null before a response), x-v, content type, Date, ETag, Last-Modified and Retry-After where supplied. Missing headers stay null. Only complete bodies enter the object store. A rejected retailer pass records attempt references separately from usable pages and plans. Verify checks their bytes without interpreting rejected content. Each manifest links to its parent. A single rename publishes latest.json. The writer.lock directory excludes another writer. See [interrupted writers](#interrupted-writers) for recovery and retention.
* A page count mismatch, repeated ID, transport error or invalid identity keeps the last good retailer and records an error. New captures also require valid UTF-8, residential or business electricity listings, and nonempty rate arrays for the declared single or time-of-use import blocks. Unrecognised blocks need investigation. This check cannot establish a price or permission. Review jobs for a failed retailer are stale. Only a complete refresh produces withdrawals. A residential ID that remains listed as business is `reclassified` and the private preview reports `outside-residential`. Either change removes it from household choices. A retailer outside the requested subset keeps its prior lastSuccess. The queue lists all known retailers, even those without jobs. Check `observedAt` (last success), `ageMs`, `failed`, `staleDetails`, `stalePages`, `stale` and `withdrawn`. Missing, future or seven-day-old evidence or a failed refresh marks the retailer stale. Renew the collection before using advisory notes. This threshold follows the detail cache. It does not expire a contractual fact or extend an approval. Deferred candidates retain list records only. The first selection policy deferred variable-price estimates. The second keeps those details for independent export inspection, while deferring Amber and explicit wholesale candidates. Each refreshed retailer records its own selection version. Earlier snapshots retain the first policy for replay.
* Both snapshot and verify optionally accept a previous snapshot hash. Verify checks referenced response bytes, page membership and detail identity offline. It does not certify tariff meaning. The manifest is a private source archive, separate from the browser catalogue.

### Monthly catalogue pass

Use the operator for the [catalogue format](../ARCHITECTURE.md#national-edition-transitions) you are checking. Each has a separate active pointer and authority directory.

| Catalogue | Verify the active pointer | Release procedure |
| --- | --- | --- |
| National `regional-6` | `mise exec -- node src/ingest/update.ts verify` | [National edition pass](#national-edition-pass) |
| Historical `regional-5` | `mise exec -- node src/ingest/publish.ts verify` | [Regional rehearsal](../audit/regional/publication.md#manual-release-procedure) |

1. Record the active pointer. Check the last successful observations, review deadlines, known ends and regulatory dates before waiting for the next monthly pass. See [cadence and workload](../audit/regional/browser.md#workload-and-cadence). Record actual operator minutes separately for completeness, new structures, variants, manual documents, rights and release. Track machine and engineering work separately.
2. Use [collection and replay](#cache-and-replay) to refresh the chosen sources. Save the private queue after each attempt. Compare complete listing sets including excluded postcodes and changed network labels. Resolve duplicates from page one and retain the failed attempt. Keep the earlier observation on failure. Review offer changes against the original bytes, including deferred details needed for a selected example. Recheck the [supplementary sources](../audit/regional/tariffs.md#wa-review) separately.
3. Reconcile exact evidence, clocks and coverage before editing projections or review pins. Run the [source checks](../TESTING.md#private-replays), build twice, validate the candidate and test the [national](../audit/national/editions.md#recovery-and-household-outcomes) or [historical](../audit/regional/browser.md) household outcomes for that format. Historical replays stay fixed. A new edition needs its own current evidence checks. Neither a clean queue nor replaying December renews a date.
4. Use the matching release procedure above only with clearance and a new owner decision. If there is no safe replacement keep the last verified release with its age, respect expiries and escalate any known withdrawal. Recheck the pointer and household result after any change. Rehearse [national](../src/ingest/update.test.ts) and [historical](../src/ingest/publication.test.ts) transitions only with test authority in temporary storage.

### Interrupted writers

Use a private, single-host filesystem. A writer flushes the staged file before renaming it. If a process dies, the previous or the new complete pointer should remain readable. Run `mise exec -- node src/ingest/cli.ts verify` before resuming. This guards against interrupted processes. Keep separate backups for disk and power failures.

- Run `mise exec -- node src/ingest/cli.ts recover-writer` only after interruption. It checks the host and probes the recorded PID without sending a signal. It removes only a confirmed dead local writer’s unique marker and empty directory. Elapsed time alone proves nothing. An unknown, empty, legacy or foreign lock, permissions error or reused PID needs manual inspection with all writers stopped.
- Run `mise exec -- node src/ingest/cli.ts retention` to count objects, bytes and abandoned staging files. Add `--clean` to remove only collector, journal and advisory approval temporary files aged at least seven days, under the same lock. Unrelated files and all digest objects stay, including unpublished captures. Receipts and citations may have no link from the latest snapshot. Disk usage can grow indefinitely. Monitor it and retain the whole private archive for replay.

### Rehearse without network access

Run `mise exec -- node --test "test/integration/ingest/*.test.ts"`. The [review workflow](../test/integration/ingest/review.test.ts) uses a temporary archive and fixed clock. A five-day listing refresh reuses the original detail. Two days later a neighbouring retailer succeeds but the first detail needs a new capture. Repeating the queue reproduces the hold. Recovery restores still-valid notes. A complete empty list removes the job. The [managed checks](../test/integration/ingest/managed.test.ts) preserve the old receipt. For a real pass save the queue privately after each collection, including failed attempts. Changes are relative to the immediately preceding snapshot.

## Handoff to a local reviewer

1. Read the queue's jobs. Select pending or expired entries. Batch similar reading by wordingGroup, a hash of the terms, variation, incentives, eligibility and discounts. Always evaluate each reviewId against its own evidence.
2. Export one job using its reviewId. Give the reviewer only [instructions](prompt.md), [output schema](proposal.schema.json) and the exported task. Use an isolated read-only session with no tools or access to the archive. Collect its JSON response as a proposal.
3. Validate the proposal locally. The checker accepts a file or stdin, rejects extra keys, requires a current context and verifies that quotes are substrings of the cited evidence fields. It cannot establish that a conclusion follows from the quotes.
4. Show the human the proposal, sources and outstanding questions. Check contract-specific evidence before approving. Unclear findings and open questions block approval. Leave unsupported claims pending. The command line is a local trust boundary. Do not give the reviewer permission to run approve or write approved files.

```sh
archive="${ENKET_HOME:-.enket}"
node src/ingest/cli.ts task "$REVIEW_ID" > "$archive/task.json"
# Save the reviewer’s response privately as "$archive/proposal.json".
node src/ingest/cli.ts check "$archive/proposal.json"
# Only after human review and a decision to approve
node src/ingest/cli.ts approve "$archive/proposal.json" "$EXPIRY_UTC"
```

Set `EXPIRY_UTC` to an explicit future UTC instant within the evidence validity period. The last command records a human decision in approved/ and replaces a previous decision for that scope. No approvals are bundled. Regenerate the checked-in JSON Schema with `node src/ingest/cli.ts schema > review/proposal.schema.json` after a schema change.

### What survives a rate change?

The review is about conditions, not numerical ranking or calculated costs. Each reviewId hashes the endpoint and canonical detail evidence. It omits plan ID, last update and effective start. It replaces positive scheduled unit prices and supply charges above $0.000001 with a placeholder. This permits a time-limited approval to follow a new ID or price revision with identical remaining evidence. The source retains exact decimals. Negative, zero and near-zero prices stay visible. Any change to the projected evidence, including windows, allowances, network, product title or wording, creates a different reviewId. Reused approvals cover only the evidence presented. Never use them to infer that an export rate is still profitable.

Each member lists the detail capture time, source URL, digest and changes from the immediate parent snapshot. A new ID is marked new even if its interpretation is reusable. A listing-only change is marked `listing`. For a continuing ID, prices, wording, schedule, context and metadata are triage labels. Review state depends on the entire projected evidence and expiry. A proposal is advisory text. No finding becomes an executable tariff or a customer recommendation in this phase.

## Managed decisions

[Private history](../src/ingest/history.ts) uses the same writer lock and object store as collection. Each successful append writes a complete, content-addressed journal and atomically replaces the local `decisions.json` pointer. Keep the object store with it. Losing a citation or modifying its bytes stops replay. This protects against mistakes and interrupted writes. It assumes a trusted local operator with private filesystem access.

Record one decision per exact offer, postcode, network and field. Preserve the reviewed listing and detail, cited document digest, HTTPS source, locator and verbatim excerpt. Quote matching checks presence in the archived UTF-8 text. A human still checks the document, context, dates and support for the value. Preserve a proposal as text even when correcting it. Rejection keeps the suggestion and reason without granting authority. An advisory wording approval cannot write the register.

An approval runs from its recorded instant to exclusive expiry. To replace a live approval name its ID in `supersedes`. Other scopes survive untouched. Revocation names the live decision and records who withdrew it, when and why. Neither expiry nor revocation revives a predecessor. Rebuild from the current source. The [hypothetical Free 4 example](../audit/p8b.md#proposed-correction-boundary) owns only the single flat RETAILER/OTHER amount in AUD per kWh excluding GST and applicability to that revision. Neither battery rights nor government benefits follow.

### Inspecting a refresh

The private `managed` command accepts a JSON array of [Free 4 selections](../test/fixtures/pilot.ts) against the latest verified collector snapshot. For example, the following selects one historical reference. Confirm the exact ID, update and circuit before selecting it. The optional 24 kWh fair-use example conveys no contractual right.

```json
[{
  "scope": {
    "endpoint": "ovo-energy", "planId": "OVO704473MRE26@EME",
    "lastUpdated": "2026-09-30T14:07:51.065Z",
    "distributor": "SA Power Networks", "postcode": "5000"
  },
  "family": "free4", "controlledLoad": false, "fairUseExampleKWh": 24
}]
```

With an existing successful collection, run locally under Node 26. Store files in the private archive. Keep the entire report private.

```sh
archive="${ENKET_HOME:-.enket}"
mise exec -- node src/ingest/cli.ts managed "$archive/selection.json"
mise exec -- node src/ingest/cli.ts decision-schema
mise exec -- node src/ingest/cli.ts cite "$archive/terms.txt"
# After human review only
mise exec -- node src/ingest/cli.ts decide "$archive/decision.json"
mise exec -- node src/ingest/cli.ts history
mise exec -- node src/ingest/cli.ts managed "$archive/selection.json"
mise exec -- node src/ingest/cli.ts receipt "$EARLIER_RECEIPT"
```

Copy the exact `current` binding from the report. Use the generated schema and the [test proposal and correction](../test/fixtures/decision.ts) for the decision shape. Cite the digest returned by `cite` alongside the actual source URL, location and excerpt. Choose the decision instant and exclusive expiry explicitly. Only the human runs `decide`. Re-run `managed` after each collection or decision. Keep its receipt ID for replay.

Inspect `approval.original`, the proposal, cited evidence and approved value alongside the latest `listed` slots and `effective` result. A conflict retains authority pending investigation. A hold withholds the affected credit. A new update needs fresh selection and approval. Check `error`, `lastSuccess` and `fetchedAt` even for retained rows. Failed collection can leave older data in use. Withdrawal removes the offer and an empty result gives a null catalogue. Only the nested catalogue uses the consumer schema. This workflow never publishes it.

### Regional findings

Run `mise exec -- node src/ingest/cli.ts regional "$archive/region.json"` after collection. Supply an object with `scope` in the same format as above and a local example `date` such as `2027-01-12`. Use the [exact pins](../src/ingest/regional-reviews.ts) and check the [underlying primary evidence](../audit/discovery/regional.md). The journal accepts only these three findings against their independently pinned original detail. The private preview runs the existing battery-only example. The [dated release](../src/home/README.md#static-regional-sample) packages independently reviewed projections. Journal entries and preview results cannot change its membership.

| Finding | What can be used | What remains open |
| --- | --- | --- |
| CovaU Ausgrid clock | Start at 11 am local. In January a noon timer fits 2.6 instead of 3.9 kWh. | Confirm the AEST discrepancy and opt-in. |
| ENGIE AusNet allowance | One 24 kWh allowance per connection for the regulated three hours. | No reliance on the fourth listed hour, excess price or missing units. |
| GloBird AusNet claim | Display the dispute. Calculate only room in the listed window. | No free price, daily split, export value or standing protection. |

All require separate eligibility and battery checks. Check the dated outcome even on retained findings. Review expiry and the regulatory period are independent. The [isolated replay](../audit/discovery/managed.mjs) uses temporary hypothetical approvals and the original discovery details. It exercises reordered schedules, changed supply prices, contradictory tiers, units and expiry. Its listing excerpts identify the source under test. They cannot substantiate a regulatory entitlement alone.

## National edition pass

Use [update.ts](../src/ingest/update.ts) in an isolated workspace for regional-6. The commands below are a private rehearsal. The [illustrative inputs](../examples/reset.ts) write two new files once. Reuse those files for subsequent passes. The JSON strings printed by build identify snapshots.

Use UTF-8 JSON without a byte order mark for selections, review pins and signed decisions. The [operator](../src/ingest/edition.ts) reopens the complete edition before returning a snapshot ID. The snapshot and each network file must fit **4 MiB each** in encoded bytes. The [pointer](../src/static.ts) must fit 4,096 bytes. Private inputs can be larger. Use each exact key only once across all rows and notices in all files. A failed build can leave private objects behind. It cannot update the site or grant approval.

```sh
mise exec -- node examples/reset.ts
mise exec -- node src/ingest/update.ts build before
mise exec -- node src/ingest/update.ts build after
before=24eddffd4995bf21c94dfabfbdcfc6a27f45db9028391e4625176996bf4a7856
after=247a322f4d7e05bb4132a02ca182e75dfc52e3348122b4fc0f0f7ff20584a6a1
mise exec -- node src/ingest/update.ts validate "$after"
mise exec -- node src/ingest/update.ts diff "$after" "$before"
mise exec -- node src/ingest/update.ts verify
```

1. Follow steps 1–3 of the [monthly catalogue pass](#monthly-catalogue-pass) using the national operator. Check at least weekly in active use. Bring forward each earlier source, offer, review or regulatory deadline. Keep rejected captures and verification evidence private. In a reset log the time a human spends verifying each revision and recording the finding. Pause for queries and machine work. Count separate decisions, unresolved items and time on permissions separately. Record engineering and replay time independently.
2. Supply a complete reviewed selection under `.enket/editions/<name>.json` (lowercase letters, digits and hyphens). Include the exact sites, other candidates, attribution, generation and review instants and each [projection](../src/national/regions.ts) with its independently checked canonical SHA-256. Keep all prior notices and add explicit scoped reasons for removals. Retain an empty rows list and the site for withdrawals. Never infer withdrawal from absence. On failed collection mark affected rows failed with original last-success times and hold the update.
3. Use `build <name>`, then `validate <digest>`. Validation checks the bytes and reports the first recheck and collection failure flag. It grants no authority. Use `diff <digest>` for the actual active baseline (empty on first activation). The optional second digest compares against a staged rehearsal only. Inspect `.enket/national/reports/objects/<report>` privately for exact before and after rows, order, clocks, notices, coverage and acknowledgements. Check all fields against source evidence, including text leakage. On error inspect the latest `.enket/national/diagnostic.json`. A failed pass leaves the pointer in place. Verify it before retrying.
4. Keep real releases held. Only after independent code review of the exact snapshot and all outputs, a trusted operator can list its digest in the JSON array `.enket/national-authority/reviewed.json`. Keep existing valid pins there. The builder cannot approve outputs. Apply the separate [human decision and rights procedure](../audit/regional/publication.md#manual-release-procedure) using that national authority directory, the [same decision format](../src/ingest/release.ts), `src/ingest/update.ts` and `.enket/national/` for storage. Use `verify`, then separately signed `publish <digest>` or `rollback <previous>`, then `verify` again. Retain private originals, including the current edition for comparison if its site copy fails. Rollback requires a fresh signature, current evidence and an unexpired review on the predecessor. It must preserve confirmed withdrawals. Prepare a fresh reviewed update if the previous selection is unsafe.

### Collection and retained changes

[Collection](../src/ingest/snapshot.ts) allows 16 pages per retailer and [transport](../src/ingest/source.ts) allows 4 MiB per decoded response. The December discovery archive had at most four pages, 1,886,413 bytes in a listing page and 12,395 in a detail. Reassess the budgets on growth. A limit failure leaves the old listing in place with an error. Invalid JSON objects, conflicting counts and incomplete pages cannot confirm disappearance. Retry instructions accept whole seconds or a canonical GMT HTTP date with matching weekday. Other forms defer to review. Detail IDs sort by UTF-16 code unit for repeatable manifests.

Read `withdrawn` and `reclassified` as changes in this pass. `lastChanges` records removals and reclassifications from the last complete listing with its original `confirmedAt`. It survives a failed pass or an omitted retailer. A successful pass with no removals clears it. Follow the snapshot parent for older events. Only the separately reviewed [edition transition](../ARCHITECTURE.md#national-edition-transitions) can change public notices.

[Retention](../src/ingest/store.ts) now counts staged pointers and objects under `site/v1`, receipt and report objects and temporary diagnostics within the selected store. These additional locations are inventory only, even with `--clean`. Count each stored copy. Inspect a lost or replaced writer lock before retrying.
