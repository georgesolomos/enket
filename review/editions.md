# Preparing a national edition

Use the [catalogue checks](README.md#catalogue-checks) to establish what
changed. Here the operator checks that the same reviewed inputs produce
the same files and that a failed update leaves households with a usable
comparison. Start with the [offline rehearsal](#rehearse-a-failed-update)
or [inspect a candidate](#review-a-national-candidate). Real transitions
remain [on hold](#keep-real-transitions-on-hold).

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
unchanged. Reviewed files may include unpriced listings and site-specific
tariff gaps. Inspect their text, scope, dates, and changes alongside
the rates. Exclude private notes. A removal notice and a listing for
the same revision at the same supply conflict. Check the source and
correct the selection before retrying. Failed collections still block
activation. The [release checklist](release-readiness.md) applies to
every file, including files with no priced rows.

### When collection fails

George Solomos handles collection failures and corrections at
[enket@georgesolomos.com](mailto:enket@georgesolomos.com).
The person running the collection should preserve the failed attempt,
record the affected endpoints and scopes, and check the active pointer.
Keep the previous observation times and withhold the candidate. Retry
in a fresh store after checking the directory, response versions, and
pagination. Reconcile every page and affected detail before deciding
whether anything ended or returned. A missing page cannot justify a
withdrawal. Escalate unresolved differences to the catalogue reviewer
and any risk to a live comparison to the release operator.

Log [active review time](../audit/market/refresh.md#review-load)
separately. Record who took the incident and the outcome. Confirm backup
coverage with George before relying on this procedure.

### Rehearse a failed update

From the repository root, use this disposable exercise with
[invented schedules](../examples/reset.ts) only. It needs no archives or
authority. It compares the whole staged tree across two builds from the same
JSON and checks that neither pass activates anything.

```sh
mise exec -- sh -eu <<'SH'
root=$PWD
mkdir -p .enket
scratch=$(mktemp -d "$root/.enket/reset.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
cd "$scratch"
node "$root/examples/reset.ts"
before=2ba4cac90f9ab522356ebef51555c5db06ad675dbf4acfa161127f849690f01c
after=c1d2650cfc09bc95fa80d6337e27fbc10c0020a9a68f09dcd06b17f5af0da8ec
report=66131bb554b3fc79af1e25eb04540d3025223cbd34ad957453a1fbd153aa7708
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

Run [national updates](../test/national.md#national-updates) and
[worker recovery](../TESTING.md#worker-recovery) next. The
[collision tests](../src/ingest/edition.test.ts) require unchanged inventories
in empty and populated stores. The
[operator tests](../src/ingest/update.test.ts) exercise disposable signatures.

The [four-home reset](../test/worker/reset.mjs) keeps the old comparison during a
failed download, then switches the cheaper daily routine from Timed to Flat
after a verified retry. The age of a predecessor cannot block rollback.
Restoring a withdrawn offer still fails even with fresh approval.

### Review a national candidate

After the [catalogue checks](README.md#catalogue-checks), work in the national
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

Follow the
[human decision and rights procedure](../audit/regional/publication.md#manual-release-procedure)
with the national authority directory,
[decision format](../src/ingest/release.ts),
and `.enket/national/` store. Verify the active edition with `verify`
before and after any authorised, separately signed `publish <digest>`
or `rollback <previous>`.

Retain private originals in case the live copy fails. Rollback needs
a fresh signature and valid distribution authority for the predecessor.
It must preserve confirmed withdrawals. If restoring the predecessor
would revive a withdrawn plan, prepare a new reviewed edition.

## Process ordinary offers

Start with [automatic processing](../audit/market/processing.md).
A reviewer checks the exact source, fees, benefits, signup terms, meter,
clock, tax, and solar entitlement. The [review input](../src/ingest/automatic-review.ts)
has no price fields. Supply `generatedAt` and an array of `reviews`.
Each binds an endpoint, ID, update, source digest, network, postcode
list, review instant, evidence reference, and publishable checks to the
ordinary general-use decision. Group confirmed postcodes on the same
network. Keep private references out of the checks. Resolve any conflict
before proceeding. Retain unanswered cases in the listing set.

For the January rehearsal with its ignored inputs, run from the root.

```sh
out=$(mktemp .enket/proposal.XXXXXXXX)
mise exec -- node audit/market/propose.mjs market-jan01 \
  .enket/p13e/one/national \
  bc1bb5672c19d50498243efbf0f689dd995a6e5466e4b0c5823136d10b689cb5 \
  .enket/automatic/decisions.json > "$out"
```

The [proposal](../audit/market/propose.mjs) recomputes terms from the
archive. It omits review pins deliberately. Independently reconcile
the output against the original projection, raw details, and decisions.
Check all included and excluded postcodes, key and schedule construction,
and the remaining listings. Only then supply each `termsSha256` from the
separate check. Use [fresh stores](#review-a-national-candidate) and
repeat the [coverage check](../audit/market/breadth.md#repeat-the-check).
A later review can reuse the capture only within the same known
offer period. It cannot establish that a retailer has made no changes.

For this rehearsal, private helpers in `.enket/automatic/` include
`verify.py` for the proposal and commitments, `stage.mjs` for the two
stores, and `compare.mjs` and `prices.py` for household comparisons
and independent repricing. Use fresh output paths on replay. The
exercise gives no authority to activate or share the catalogue.

## Build the private automatic comparison

Use the entire reviewed supply inventory and a complete capture from
the same period. Work in a fresh ignored directory. Set `base` and
`id` to the input store and snapshot. Set `at` to the comparison instant
after generation of the inventory. The [January pass](../audit/market/nation.md#first-private-household-pass)
used `.enket/nation/packed` and its adjacent `packed-id`.

```sh
out=$(mktemp -d .enket/automatic-XXXXXXXX)
root="$out/store"
mise exec -- node --max-old-space-size=8192 audit/market/automatic.mjs \
  market-jan01 "$base" "$id" "$root" "$at"
snapshot=$(cat "$root-id")
mkdir "$out/ledger"
for network in $(seq 0 17)
do
  mise exec -- node audit/market/outcomes.mjs "$root" "$snapshot" "$network" \
    > "$out/ledger/$network" || break
done
mise exec -- node audit/market/coverage.mjs market-jan01 "$root" "$snapshot" \
  "$out/ledger" > "$out/coverage"
```

Check the number of files against the manifest before changing captures.
Reconcile every location. Preserve the original files and earlier
ledger. A generated projection hash cannot authorise a release.

## Catalogue compatibility

The [reader](../src/national/regions.ts) requires both `regional-8` and
`household-4`. Change the relevant identifier if a previous catalogue
or reader could silently give a different household answer. Keep one
current development format. Recompile from source, reconcile all four
homes, and test rejection and recovery with the last compatible pair.
Never relabel a store. Every changed projection needs its own review.

- Household-2 lacked sign-up restrictions and could rank a members-only
  offer. Recheck [access evidence](../audit/market/eligibility.md).
- Household-3 spread charge across hours. Household-4 uses it in time
  order and checks three hourly imports separately. This can change a
  purchase price or reward. Keep exact bill identities stable.

The [historical replay](../audit/national/editions.mjs) substitutes older
headers on an in-memory copy solely to reproduce frozen identifiers.
Preserve independent expectations. Historical `reviewAfter` and `expiresAt`
values record commitments. They do not expire comparisons or prevent
activation. [Source age](../DECISIONS.md#catalogue-maintenance), offer
availability, and the signed transition window have distinct purposes.
