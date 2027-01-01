# Checking private captures and corrections

Use this procedure for the [collector CLI](../src/ingest/cli.ts).
A matching wording note may survive a price change. A field correction
needs its own evidence and an exact match. Neither releases an edition.

Run from the repository root with Node 26. Keep the archive private.
For an existing decision, check
[what can carry forward](#what-survives-a-rate-change)
and [when a credit must be held](#when-a-credit-changes). For a stuck
process, start with [interrupted writers](#interrupted-writers).

## Cache and replay

[cli.ts](../src/ingest/cli.ts) uses `ENKET_HOME` or the ignored `.enket/`. With
an existing snapshot, these commands work offline. `verify` checks bytes,
membership, and identity. Both `verify` and `snapshot` accept a previous
digest. Export the queue after each attempt or approval and save each version
privately. The example replaces `queue.json`, so give earlier exports
distinct names. Changes are relative to the immediate parent.

```sh
archive="${ENKET_HOME:-.enket}"
mise exec -- node src/ingest/cli.ts verify
mise exec -- node src/ingest/cli.ts snapshot
mise exec -- node src/ingest/cli.ts queue > "$archive/queue.json"
```

**Live collection only.** `mise exec -- node src/ingest/cli.ts refresh globird`
contacts a retailer. Pass selected
[directory slugs](../audit/discovery/endpoints.txt) or `--all` for potentially
thousands of requests. Use `--force` to recheck details regardless of age. For
duplicate IDs across pages retry that endpoint from page one with
`--smaller-pages` (950 instead of 1,000). Keep the rejected attempt. Never
combine page sets.

### Collection and retained changes

1. [Collect](../src/ingest/snapshot.ts) all listing pages per selected
   retailer, up to 16. Three workers fetch new, changed, or seven-day-old
   details. Deferred entries keep only listings. Selection v1 deferred variable
   estimates. V2 keeps those for export inspection but defers Amber and
   explicit wholesale candidates. Replay each retailer under its recorded
   policy.
2. [Transport](../src/ingest/source.ts) requires HTTP 200, compatible version,
   valid UTF-8, and at most 4 MiB decoded. Transport, body, timeout, 408, 429,
   and server failures share three 20-second attempts. Wait one then two
   seconds by default. Honour Retry-After whole seconds or canonical GMT dates
   with matching weekday. Defer ambiguous waits or totals above 60 seconds.
   December maxima were four pages, 1,886,413 bytes per page, and 12,395 per
   detail. Reassess on growth.
3. Check counts, unique IDs, electricity type, residential or business class,
   detail identity, and nonempty declared import rate arrays. Investigate
   unknown blocks. Failures keep that retailer’s last success and return
   nonzero. Other retailers can advance. A successful listing can confirm
   `withdrawn` or `reclassified` to business (`outside-residential` in the
   preview).
   [Legacy withdrawals](../audit/findings.md#before-carrying-legacy-records-into-another-collection)
   can include a move to business. Verify retained changes against the original
   collection and confirmation time.
4. Inspect every retailer, even with no jobs. Check `observedAt`, `ageMs`,
   `failed`, `staleDetails`, `stalePages`, and `stale`. Missing or future
   timestamps and collection failures block advisory review. The seven-day
   cache rule only requests another copy during a refresh. There is no
   obligation to run a refresh every week.

Read `withdrawn` and `reclassified` as changes in this pass. `lastChanges`
records removals and reclassifications from the last complete listing with its
original `confirmedAt`. It survives a failed pass or an omitted retailer. A
successful pass with no removals clears it. Follow the snapshot parent for
older events. Only the separately reviewed
[edition transition](../ARCHITECTURE.md#national-edition-transitions) can
change public notices.

The archive stores complete response bytes and parent-linked manifests under
`objects/` by SHA-256. IDs sort by UTF-16 code unit. Retain URL, version,
capture time, and digest. New attempts record status, x-v, content type, Date,
ETag, Last-Modified, and Retry-After, with null for missing values. Verify
rejected attempts separately from usable data. A single rename replaces
`latest.json` under `writer.lock`.

### Interrupted writers

Use a private, single-host filesystem. A writer flushes the staged file before
renaming it. If a process dies, the previous or the new complete pointer should
remain readable. Run `mise exec -- node src/ingest/cli.ts verify` before
resuming. This guards against interrupted processes. Keep separate backups for
disk and power failures.

- Run `mise exec -- node src/ingest/cli.ts recover-writer` only after
  interruption. It checks the host and probes the recorded PID without sending
  a signal. It removes only a confirmed dead local writer’s unique marker and
  empty directory. Elapsed time alone proves nothing. An unknown, empty,
  legacy, or foreign lock, permissions error, or reused PID needs manual
  inspection with all writers stopped.
- Run `mise exec -- node src/ingest/cli.ts retention` to count objects, bytes,
  and abandoned staging files. Add `--clean` to remove only collector, journal,
  and advisory approval temporary files aged at least seven days, under the
  same lock. Unrelated files and all digest objects stay, including unpublished
  captures. Receipts and citations may have no link from the latest snapshot.
  Disk usage can grow indefinitely. Monitor it and retain the whole private
  archive for replay.

[Retention](../src/ingest/store.ts) counts staged pointers and objects under
`site/v1`, receipt and report objects, and temporary diagnostics within the
selected store. These additional locations are inventory only, even with
`--clean`. Count each stored copy. Inspect a lost or replaced writer lock
before retrying.

## Handoff to a local reviewer

1. Read the queue’s jobs. Select pending or expired entries. Batch similar
   reading by wordingGroup, a hash of the terms, variation, incentives,
   eligibility, and discounts. Always evaluate each reviewId against its own
   evidence.
2. Set `REVIEW_ID` to the job’s `reviewId` and export it. Give the reviewer only
   [instructions](prompt.md), [output schema](proposal.schema.json), and the
   exported task. Use an isolated read-only session with no tools or access to
   the archive. Collect its JSON response as a proposal.
3. Validate the proposal locally. The checker accepts a file or stdin, rejects
   extra keys, requires a current context, and verifies that quotes are
   substrings of the cited evidence fields. It cannot establish that a
   conclusion follows from the quotes.
4. Show the human the proposal, sources, and outstanding questions. Check
   contract-specific evidence before approving. Unclear findings and open
   questions block approval. Leave unsupported claims pending. The command line
   is a local trust boundary. Do not give the reviewer permission to run
   approve or write approved files.

```sh
archive="${ENKET_HOME:-.enket}"
mise exec -- node src/ingest/cli.ts task "$REVIEW_ID" > "$archive/task.json"
```

Save the reviewer’s response privately as `"$archive/proposal.json"`.
Check the proposal in the same shell.

```sh
mise exec -- node src/ingest/cli.ts check "$archive/proposal.json"
```

Only after human review and a decision to approve, run the following
in the same shell.

```sh
mise exec -- node src/ingest/cli.ts approve "$archive/proposal.json"
```

Matching wording notes have no automatic expiry. To limit this particular
approval, append an explicit future UTC instant. Existing decisions retain any
such limit. The approval command records a human decision in approved/ and
replaces a previous decision for that scope. No approvals are bundled.
Regenerate the checked-in JSON Schema with
`mise exec -- node src/ingest/cli.ts schema > review/proposal.schema.json`
after a schema change.

### What survives a rate change?

[analyse](../src/ingest/review.ts) hashes the endpoint and projected evidence
into `reviewId`. It omits plan ID, update, and effective start. Positive
scheduled unit prices and daily supply above $0.000001 become placeholders.
Preserve the exact decimals privately. Zero, negative, and near-zero values
remain significant because changing them could create a free window.

A new ID or ordinary price change can retain a wording approval while
schedules, allowances, network, title, and other evidence match. Check each
member’s capture time, URL, digest, and changes. Labels such as `new`,
`listing`, prices, wording, schedule, context, and metadata guide triage. They
cannot grant pricing authority or prove that selling still pays.

## Managed decisions

[Private history](../src/ingest/history.ts) uses the same writer lock and
object store as collection. Each successful append writes a complete,
content-addressed journal and atomically replaces the local `decisions.json`
pointer. Keep the object store with it. Losing a citation or modifying its
bytes stops replay. This protects against mistakes and interrupted writes. It
assumes a trusted local operator with private filesystem access.

Record one decision per exact offer, postcode, network, and field. Preserve the
reviewed listing and detail, cited document digest, HTTPS source, locator, and
verbatim excerpt. Quote matching checks presence in the archived UTF-8 text. A
human still checks the document, context, dates, and support for the value.
Preserve a proposal as text even when correcting it. Rejection keeps the
suggestion and reason without granting authority. An advisory wording approval
cannot write the register.

An approval runs from its recorded instant to exclusive expiry. To replace a
live approval name its ID in `supersedes`. Other scopes survive untouched.
Revocation names the live decision and records who withdrew it, when, and why.
Neither expiry nor revocation revives a predecessor. Rebuild from the current
source.

The [hypothetical Free 4 example](../audit/p8b.md#proposed-correction-boundary)
owns only the single flat RETAILER/OTHER amount in AUD per kWh excluding GST
and applicability to that revision. Neither battery rights nor government
benefits follow.

### Inspecting a refresh

The private `managed` command accepts a JSON array of
[Free 4 selections](../test/fixtures/pilot.ts) against the latest verified
collector snapshot. For example, the following selects one historical
reference. Confirm the exact ID, update, and circuit before selecting it. The
optional 24 kWh fair-use example conveys no contractual right.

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

With an existing successful collection, run locally under Node 26. Store files
in the private archive. Keep the entire report private.

```sh
archive="${ENKET_HOME:-.enket}"
mise exec -- node src/ingest/cli.ts managed "$archive/selection.json"
mise exec -- node src/ingest/cli.ts decision-schema
mise exec -- node src/ingest/cli.ts cite "$archive/terms.txt"
```

Copy the exact `current` binding from the report. Use the generated schema and
the [test proposal and correction](../test/fixtures/decision.ts) for the
decision shape. Cite the digest returned by `cite` alongside the actual source
URL, location, and excerpt. Choose the decision instant and exclusive expiry
explicitly. Only the human runs `decide`. Re-run `managed` after each
collection or decision. Keep its receipt ID for replay.

Only the human operator can record the reviewed decision. In the same
shell, use the saved decision. For the final replay command, set
`EARLIER_RECEIPT` to the receipt ID from an earlier build.

```sh
mise exec -- node src/ingest/cli.ts decide "$archive/decision.json"
mise exec -- node src/ingest/cli.ts history
mise exec -- node src/ingest/cli.ts managed "$archive/selection.json"
mise exec -- node src/ingest/cli.ts receipt "$EARLIER_RECEIPT"
```

Inspect `approval.original`, the proposal, cited evidence, and approved value
beside the latest `listed` slots and `effective` result.

### When a credit changes

In the [Free 4 test](../test/integration/ingest/managed.test.ts), changing only
`lastUpdated` to `2026-12-04T00:00:00Z` makes
[managedBuild](../src/ingest/managed.ts) report `new-revision` for the previous
selection. Its catalogue is null. Selecting the new revision returns the listed
basis. [Credit resolution](../src/ingest/credits.ts) needs a fresh approval to
apply a correction. Recheck
[the evidence and scope](../DECISIONS.md#evidence-and-corrections) before
relying on the credit.

**Same target, conflicting price, unchanged dependencies** — `conflict` keeps
the active approved value. Preserve both observations and investigate. At
expiry recalculate from supported source terms.

**Material condition change or ambiguous credit slot** — `held` withholds the
dependent credit. Obtain matching evidence before restoring it.

**New revision** — Select and review the new key explicitly. No inherited
correction.

**Failed collection** — Inspect `error`, `lastSuccess`, and `fetchedAt`. The
retained capture can still appear.

**Confirmed withdrawal** — Remove the offer. An empty selection yields a null
catalogue.

Only the nested catalogue has the consumer shape. The report stays private. No
step in this workflow publishes a file.

### Regional findings

Run `mise exec -- node src/ingest/cli.ts regional "$archive/region.json"` after
collection. Supply an object with `scope` in the same format as above and a
local example `date` such as `2027-01-12`. Use the
[exact pins](../src/ingest/regional-reviews.ts) and check the
[underlying primary evidence](../audit/discovery/regional.md).

The journal accepts only these three findings against their independently
pinned original detail. The private preview runs the existing battery-only
example. The [dated release](../src/home/regional.md#static-regional-sample)
packages independently reviewed projections. Journal entries and preview
results cannot change its membership.

- **CovaU Ausgrid clock** — Start at 11 am local. In January a noon timer fits
  2.6 instead of 3.9 kWh. Confirm the AEST discrepancy and opt-in.

- **ENGIE AusNet allowance** — One 24 kWh allowance per connection for the
  regulated three hours. No reliance on the fourth listed hour, excess price,
  or missing units.

- **GloBird AusNet claim** — Display the dispute. Calculate only room in the
  listed window. No free price, daily split, export value, or standing
  protection.

All require separate eligibility and battery checks. Check the dated outcome
even on retained findings. Review expiry and the regulatory period are
independent. The [isolated replay](../audit/discovery/managed.mjs) uses
temporary hypothetical approvals and the original discovery details. It
exercises reordered schedules, changed supply prices, contradictory tiers,
units, and expiry. Its listing excerpts identify the source under test. They
cannot substantiate a regulatory entitlement alone.
