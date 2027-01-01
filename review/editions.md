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

Run [national updates](../TESTING.md#national-updates) and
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
