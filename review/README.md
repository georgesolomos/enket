# Reviewing a changed offer

A new listing can change the best time to charge without establishing a price or permission. First verify the capture. Then decide what the evidence supports and whether an existing decision still applies. A separate release decision controls what reaches households.

| What do you need to establish? | Local record | Where to check |
| --- | --- | --- |
| What changed since collection? | Collector snapshot and private queue | [Cache and replay](#cache-and-replay) |
| Does this wording need investigation? | Advisory proposal and optional approval limit | [Reviewer handoff](#handoff-to-a-local-reviewer) |
| Can a specific field override the listing? | Journal and receipt for the exact scope | [Managed decisions](#managed-decisions) |
| Can a household see this revision? | Reviewed edition, rights evidence, and signed transition | [National edition pass](#national-edition-pass) |

Run commands from the root after [setup](../README.md#setup-and-checks). Keep raw responses, queues, proposals, decisions, and reports private. No scheduled job or AI call runs here. The [P7c component register](components.md) has its own authority.

## Rehearse without network access

On a fresh checkout run `mise exec -- node --test "test/integration/ingest/*.test.ts"`. The [review test](../test/integration/ingest/review.test.ts) keeps matching notes on a capture of any age. A neighbouring success cannot renew it. Failed collection still needs attention. A complete empty listing removes the job. The [managed test](../test/integration/ingest/managed.test.ts) preserves the old receipt. Use the [national example](#national-edition-pass) for a synthetic price reset.

## Cache and replay

[cli.ts](../src/ingest/cli.ts) uses `ENKET_HOME` or the ignored `.enket/`. With an existing snapshot, these commands work offline. `verify` checks bytes, membership and identity. Both `verify` and `snapshot` accept a previous digest. Export the queue after each attempt or approval and save each version privately. Changes are relative to the immediate parent.

```sh
archive="${ENKET_HOME:-.enket}"
mise exec -- node src/ingest/cli.ts verify
mise exec -- node src/ingest/cli.ts snapshot
mise exec -- node src/ingest/cli.ts queue > "$archive/queue.json"
```

**Live collection only.** `mise exec -- node src/ingest/cli.ts refresh globird` contacts a retailer. Pass selected [directory slugs](../audit/discovery/endpoints.txt) or `--all` for potentially thousands of requests. Use `--force` to recheck details regardless of age. For duplicate IDs across pages retry that endpoint from page one with `--smaller-pages` (950 instead of 1,000). Keep the rejected attempt. Never combine page sets.

### Collection and retained changes

1. [Collect](../src/ingest/snapshot.ts) all listing pages per selected retailer, up to 16. Three workers fetch new, changed or seven-day-old details. Deferred entries keep only listings. Selection v1 deferred variable estimates. V2 keeps those for export inspection but defers Amber and explicit wholesale candidates. Replay each retailer under its recorded policy.
2. [Transport](../src/ingest/source.ts) requires HTTP 200, compatible version, valid UTF-8 and at most 4 MiB decoded. Transport, body, timeout, 408, 429 and server failures share three 20-second attempts. Wait one then two seconds by default. Honour Retry-After whole seconds or canonical GMT dates with matching weekday. Defer ambiguous waits or totals above 60 seconds. December maxima were four pages, 1,886,413 bytes per page and 12,395 per detail. Reassess on growth.
3. Check counts, unique IDs, electricity type, residential or business class, detail identity, and nonempty declared import rate arrays. Investigate unknown blocks. Failures keep that retailer’s last success and return nonzero. Other retailers can advance. A successful listing can confirm `withdrawn` or `reclassified` to business (`outside-residential` in the preview). [Legacy withdrawals](../audit/findings.md#before-carrying-legacy-records-into-another-collection) can include a move to business. Verify retained changes against the original collection and confirmation time.
4. Inspect every retailer, even with no jobs. Check `observedAt`, `ageMs`, `failed`, `staleDetails`, `stalePages` and `stale`. Missing or future timestamps and collection failures block advisory review. The seven-day cache rule only requests another copy during a refresh. There is no obligation to run a refresh every week.

Read `withdrawn` and `reclassified` as changes in this pass. `lastChanges` records removals and reclassifications from the last complete listing with its original `confirmedAt`. It survives a failed pass or an omitted retailer. A successful pass with no removals clears it. Follow the snapshot parent for older events. Only the separately reviewed [edition transition](../ARCHITECTURE.md#national-edition-transitions) can change public notices.

The archive stores complete response bytes and parent-linked manifests under `objects/` by SHA-256. IDs sort by UTF-16 code unit. Retain URL, version, capture time and digest. New attempts record status, x-v, content type, Date, ETag, Last-Modified and Retry-After, with null for missing values. Verify rejected attempts separately from usable data. A single rename replaces `latest.json` under `writer.lock`.

### Interrupted writers

Use a private, single-host filesystem. A writer flushes the staged file before renaming it. If a process dies, the previous or the new complete pointer should remain readable. Run `mise exec -- node src/ingest/cli.ts verify` before resuming. This guards against interrupted processes. Keep separate backups for disk and power failures.

- Run `mise exec -- node src/ingest/cli.ts recover-writer` only after interruption. It checks the host and probes the recorded PID without sending a signal. It removes only a confirmed dead local writer’s unique marker and empty directory. Elapsed time alone proves nothing. An unknown, empty, legacy or foreign lock, permissions error or reused PID needs manual inspection with all writers stopped.
- Run `mise exec -- node src/ingest/cli.ts retention` to count objects, bytes and abandoned staging files. Add `--clean` to remove only collector, journal and advisory approval temporary files aged at least seven days, under the same lock. Unrelated files and all digest objects stay, including unpublished captures. Receipts and citations may have no link from the latest snapshot. Disk usage can grow indefinitely. Monitor it and retain the whole private archive for replay.

[Retention](../src/ingest/store.ts) counts staged pointers and objects under `site/v1`, receipt and report objects and temporary diagnostics within the selected store. These additional locations are inventory only, even with `--clean`. Count each stored copy. Inspect a lost or replaced writer lock before retrying.

## Handoff to a local reviewer

1. Read the queue's jobs. Select pending or expired entries. Batch similar reading by wordingGroup, a hash of the terms, variation, incentives, eligibility and discounts. Always evaluate each reviewId against its own evidence.
2. Export one job using its reviewId. Give the reviewer only [instructions](prompt.md), [output schema](proposal.schema.json) and the exported task. Use an isolated read-only session with no tools or access to the archive. Collect its JSON response as a proposal.
3. Validate the proposal locally. The checker accepts a file or stdin, rejects extra keys, requires a current context and verifies that quotes are substrings of the cited evidence fields. It cannot establish that a conclusion follows from the quotes.
4. Show the human the proposal, sources and outstanding questions. Check contract-specific evidence before approving. Unclear findings and open questions block approval. Leave unsupported claims pending. The command line is a local trust boundary. Do not give the reviewer permission to run approve or write approved files.

```sh
archive="${ENKET_HOME:-.enket}"
mise exec -- node src/ingest/cli.ts task "$REVIEW_ID" > "$archive/task.json"
# Save the reviewer’s response privately as "$archive/proposal.json".
mise exec -- node src/ingest/cli.ts check "$archive/proposal.json"
# Only after human review and a decision to approve
mise exec -- node src/ingest/cli.ts approve "$archive/proposal.json"
```

Matching wording notes have no automatic expiry. To limit this particular approval, append an explicit future UTC instant. Existing decisions retain any such limit. The last command records a human decision in approved/ and replaces a previous decision for that scope. No approvals are bundled. Regenerate the checked-in JSON Schema with `mise exec -- node src/ingest/cli.ts schema > review/proposal.schema.json` after a schema change.

### What survives a rate change?

[analyse](../src/ingest/review.ts) hashes the endpoint and projected evidence into `reviewId`. It omits plan ID, update and effective start. Positive scheduled unit prices and daily supply above $0.000001 become placeholders. Preserve the exact decimals privately. Zero, negative and near-zero values remain significant because changing them could create a free window.

A new ID or ordinary price change can retain a wording approval while schedules, allowances, network, title and other evidence match. Check each member’s capture time, URL, digest and changes. Labels such as `new`, `listing`, prices, wording, schedule, context and metadata guide triage. They cannot grant pricing authority or prove that selling still pays.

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

Inspect `approval.original`, the proposal, cited evidence and approved value beside the latest `listed` slots and `effective` result.

### When a credit changes

In the [Free 4 test](../test/integration/ingest/managed.test.ts), changing only `lastUpdated` to `2026-12-04T00:00:00Z` makes [managedBuild](../src/ingest/managed.ts) report `new-revision` for the previous selection. Its catalogue is null. Selecting the new revision returns the listed basis. [Credit resolution](../src/ingest/credits.ts) needs a fresh approval to apply a correction. Recheck [the evidence and scope](../DECISIONS.md#evidence-and-corrections) before relying on the credit.

| Latest observation | Decision for the household |
| --- | --- |
| Same target, conflicting price, unchanged dependencies | `conflict` keeps the active approved value. Preserve both observations and investigate. At expiry recalculate from supported source terms. |
| Material condition change or ambiguous credit slot | `held` withholds the dependent credit. Obtain matching evidence before restoring it. |
| New revision | Select and review the new key explicitly. No inherited correction. |
| Failed collection | Inspect `error`, `lastSuccess` and `fetchedAt`. The retained capture can still appear. |
| Confirmed withdrawal | Remove the offer. An empty selection yields a null catalogue. |

Only the nested catalogue has the consumer shape. The report stays private. No step in this workflow publishes a file.

### Regional findings

Run `mise exec -- node src/ingest/cli.ts regional "$archive/region.json"` after collection. Supply an object with `scope` in the same format as above and a local example `date` such as `2027-01-12`. Use the [exact pins](../src/ingest/regional-reviews.ts) and check the [underlying primary evidence](../audit/discovery/regional.md). The journal accepts only these three findings against their independently pinned original detail. The private preview runs the existing battery-only example. The [dated release](../src/home/regional.md#static-regional-sample) packages independently reviewed projections. Journal entries and preview results cannot change its membership.

| Finding | What can be used | What remains open |
| --- | --- | --- |
| CovaU Ausgrid clock | Start at 11 am local. In January a noon timer fits 2.6 instead of 3.9 kWh. | Confirm the AEST discrepancy and opt-in. |
| ENGIE AusNet allowance | One 24 kWh allowance per connection for the regulated three hours. | No reliance on the fourth listed hour, excess price or missing units. |
| GloBird AusNet claim | Display the dispute. Calculate only room in the listed window. | No free price, daily split, export value or standing protection. |

All require separate eligibility and battery checks. Check the dated outcome even on retained findings. Review expiry and the regulatory period are independent. The [isolated replay](../audit/discovery/managed.mjs) uses temporary hypothetical approvals and the original discovery details. It exercises reordered schedules, changed supply prices, contradictory tiers, units and expiry. Its listing excerpts identify the source under test. They cannot substantiate a regulatory entitlement alone.

## Monthly catalogue pass

Monthly is a possible rhythm for a manual pass. Run it whenever useful. The [owner chooses when to refresh](../DECISIONS.md#catalogue-maintenance).

**Distribution remains [on hold](../audit/regional/publication.md#source-and-rights-review).** The two operators use separate stores relative to the working directory. `ENKET_HOME` affects the collector CLI only. In either store `verify` reopens the active snapshot and files. Expect JSON null before first activation.

| Format | Check active pointer | Store and authority under `.enket/` |
| --- | --- | --- |
| [National `regional-8`](#national-edition-pass) | `mise exec -- node src/ingest/update.ts verify` | `national/` and `national-authority/` |
| [Historical `regional-5`](#historical-release) | `mise exec -- node src/ingest/publish.ts verify` | `publication/` and `release-authority/` |

1. Record the active pointer. Look for source changes, actual offer ends, and regulatory changes since the last pass. During a reset, measure human work on completeness, new structures, variants, documents, individual findings, outstanding queries, permissions, and release separately. Exclude pauses, machine time, and engineering.
2. Follow [collection](#cache-and-replay) once. Compare complete listing sets, including exclusions, network labels, and deferred details needed for selected offers. Check [manual sources](../audit/regional/tariffs.md#wa-review) separately.
3. Reconcile exact evidence, clocks, and coverage before changing projections or pins. Run [source checks](../TESTING.md#private-replays), build twice, validate, and test the [national](../audit/national/editions.md#recovery-and-household-outcomes) or [historical](../audit/regional/browser.md) results. Replaying historical inputs cannot renew evidence.
4. Require clearance and a new owner decision for a transition. If no replacement is safe, retain the verified release with its age, respect the scope of any permissions, and address known withdrawals. Recheck the pointer and household result after changes. Rehearse signed transitions only in temporary storage with test authority.

### Historical release

Use [publish.ts](../src/ingest/publish.ts) for the [pinned historical builds](../audit/regional/publication.md#build-and-validate), including its `build national` sample. [Candidate digests](../src/ingest/candidate.ts) restrict membership. Follow the [historical rights and rollback procedure](../audit/regional/publication.md#manual-release-procedure) and [operator tests](../src/ingest/publication.test.ts). Never reuse a signature for a reversal.

## National edition pass

Run the [national operator](../src/ingest/update.ts) for `regional-8` from
a private working directory. The store is relative to that directory.
Use UTF-8 JSON without a byte order mark for selections, review pins, and
signed decisions.

**What does a successful build establish?** [Staging](../src/ingest/edition.ts)
checks that every key appears once across rows and notices. Before writing
any object it checks the encoded size of the snapshot and each network
file against **4 MiB per object**. Private inputs can be larger. The
[pointer](../src/static.ts) must fit 4,096 bytes.

Staging reopens every stored object and checks digests, terms, and history
before returning an ID. A damaged object or an I/O failure can interrupt
storage. Preserve the evidence, inspect the diagnostic, and verify the
pointer before retrying. Never delete unreferenced objects automatically.

**What can reach a household?** Building leaves the active comparison
unchanged. The operator can validate inspection-only listings but refuses
activation of candidates with listing groups, site gap notes, or failed
collections. Keep the [release checklist](release-readiness.md) separate
from local verification.

### Rehearse a failed update

From the repository root, use this disposable exercise with [invented schedules](../examples/reset.ts) only. It needs no archives or authority. It compares the whole staged tree across two builds from the same JSON and checks that neither pass activates anything.

```sh
mise exec -- sh -eu <<'SH'
root=$PWD
mkdir -p .enket
scratch=$(mktemp -d "$root/.enket/reset.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
cd "$scratch"
node "$root/examples/reset.ts"
before=499a690c6a10b93d79da2dcef2f902b8245cc87a06f20e370ce5f936516eeca0
after=7986be76cfa182ac00e23776a6c9597f5b8d06f51d91a8f503fe4da7b6e735ed
report=de2b736e6869d01de869aa6ac25c2d7a9859b8168dcfd981496e9dda18590eb9
operator() { node "$root/src/ingest/update.ts" "$@"; }
for pass in one two; do
  mkdir -p "$scratch/$pass/.enket"
  cd "$scratch/$pass"
  cp -R "$scratch/.enket/editions" .enket/
  test "$(operator build before)" = "\"$before\""
  test "$(operator build after)" = "\"$after\""
  operator validate "$before"
  operator validate "$after"
  operator diff "$after" "$before"
  test -f ".enket/national/reports/objects/$report"
  test "$(operator verify)" = null
done
cd "$scratch"
diff -r one/.enket/national two/.enket/national
SH
```

Both passes should report `firstOfferEnd: null` and `failed: false`.
The final file comparison should print nothing. The two-digest comparison
uses a staged baseline and leaves the active pointer empty.

The snapshot IDs come from the [operator tests](../src/ingest/update.test.ts).
The report digest covers the [change report](../src/ingest/update.ts) too.
In `396caf8`, `firstOfferEnd` replaced the catalogue-wide `deadline` under
the [refresh policy](../DECISIONS.md#catalogue-maintenance). This changed
the report bytes while both fixture snapshots stayed identical.

Run [national updates](../TESTING.md#national-updates) and [worker recovery](../TESTING.md#worker-recovery) next. The [collision tests](../src/ingest/edition.test.ts) require unchanged inventories in empty and populated stores. The [operator tests](../src/ingest/update.test.ts) exercise disposable signatures. The [four-home reset](../test/reset.mjs) keeps the old comparison during a failed download, then switches the cheaper daily routine from Timed to Flat after a verified retry. The age of a predecessor cannot block rollback. Restoring a withdrawn offer still fails even with fresh approval.

### Review a national candidate

After the [catalogue checks](#monthly-catalogue-pass), work in the national
store. The commands below are arguments to [update.ts](../src/ingest/update.ts).

#### Prepare the selection

Save `.enket/editions/<name>.json` using lowercase letters, digits, and
hyphens for the name. Include sites, other candidates, attribution,
generation and review times, and the independently checked canonical
SHA-256 of each [network projection](../src/national/regions.ts).

Keep prior notices. For a withdrawal, keep the site even if its row list
becomes empty. Record an explicit reason for each removed revision and
scope. Absence alone cannot establish withdrawal. If collection fails,
mark affected rows failed, keep their last successful observation times,
and hold the update.

#### Inspect the candidate

1. Run `build <name>`, then `validate <digest>`. Check the stored bytes,
   failed collections, and `firstOfferEnd`. This is the earliest listed
   end, possibly in the past, or null if none is listed. Each revision
   ends independently. Omit `reviewAfter` and row `expiresAt` on new
   editions. Legacy metadata in pinned files grants no authority.
2. Run `diff <digest>` against the active edition. The first activation
   has an empty baseline. Only a rehearsal uses a second digest to
   select a different staged baseline.
3. Inspect `.enket/national/reports/objects/<report>` privately. Compare
   the before and after rows, order, clocks, notices, coverage, and
   acknowledgements with the source. Check every field for leaked text.
   On failure, inspect `.enket/national/diagnostic.json` and verify the
   unchanged pointer before retrying.

#### Keep real transitions on hold

After independent code review of the exact snapshot and all outputs,
a trusted operator can add the digest to the JSON array in
`.enket/national-authority/reviewed.json`. Keep existing valid pins.
The builder cannot approve its outputs.

Follow the [human decision and rights procedure](../audit/regional/publication.md#manual-release-procedure)
with the national authority directory, [decision format](../src/ingest/release.ts),
and `.enket/national/` store. Verify the active edition with `verify`
before and after any authorised, separately signed `publish <digest>`
or `rollback <previous>`.

Retain private originals in case the live copy fails. Rollback needs
a fresh signature and valid distribution authority for the predecessor.
It must preserve confirmed withdrawals. If restoring the predecessor
would revive a withdrawn plan, prepare a new reviewed edition.
