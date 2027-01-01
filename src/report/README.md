# Private study files and replay

These files preserve a [matched scenario study](../comparison/README.md). They
can contain consumption patterns and personal labels. Keep JSON and CSV
private. A [website bookmark](../../DECISIONS.md#bookmark-a-home) carries only
the starting home.

Run the [synthetic study](../../examples/report.ts) from the root. It
checks the imported result against an independent rerun. Save the JSON
and CSV in the ignored local directory.

```sh
mkdir -p .enket/examples
mise exec -- node examples/report.ts > .enket/examples/study.report.json
mise exec -- node examples/report.ts --csv > .enket/examples/study.csv
```

Of 27 data rows, 18 contain adjusted costs. Nine explain why the free
tier could not be priced. In winter, scheduled charging on the free
afternoon offer shows three different amounts.

| Amount | Meaning |
| ---: | --- |
| $3.58 | Bill for the simulated flows |
| $2.29 | Cost after allowing for the energy left in storage |
| −$2.36 | Adjusted cost minus flat self-consumption in the same winter case |

## File boundary

The [file functions](files.ts) run in Node and the browser. They operate on
JSON strings in memory. The caller handles file selection, persistence, and
downloads. The caller supplies the generation time explicitly, independently of
the decision instant and weather calendar.

```ts
const home = importProfile(profileJSON)
const json = exportReport({ ...study, profile: home }, candidates, generatedAt)
const saved = importReport(json)
const csv = summaryCSV(json)
const current = replayReport(json, candidates)
```

- `exportProfile` and `importProfile` support just the v1
  [profile](../../examples/home.json). This is enough to start a new study. A
  postcode is a four-character string.
- `exportReport` computes the [comparison](../comparison/README.md) from one
  scenario set and ordered, independently supplied candidates. A v1
  `enket.report` includes `generatedAt`, engine and adapter versions, `input`,
  `selection`, and `comparison`. Engine and adapter revisions both start at the
  string `"1"`. Change these independently as numerical behaviour or evidence
  interpretation changes. Unknown versions require explicit migration.
- `input` includes the profile, decision instant, every original load and solar
  series in Wh, provenance, optional independent day assumptions, fixed policy
  parameters, and optional reference. `selection` binds zero-based offer
  indices to ordered brand, opaque ID, and revision, plus endpoint and raw
  SHA-256 where available. The comparison retains the projected
  [evidence and screening](evidence.ts), capture metadata, assumptions,
  [outcomes](results.ts), differences, coverage, ranges, and priority fields.
  No raw payload, retailer conditions, review prose, compiled schedule, or
  interval-by-interval dispatch log is included.
- `importReport` validates the snapshot for inspection offline. It checks
  order, identifiers, rate references, policy parameters, and scenario context.
  It rederives differences, summaries, and priority fields from the saved
  outcomes. **An edited file can still contain false claims.** Validation
  cannot authenticate a bill, a review, a permission, or household consent.
  Render imported strings as plain text.
- `replayReport` requires independently loaded candidates matching the ordered
  selection. Only the household inputs, scenarios, policies, reference, and
  decision time are reused for calculation. A changed digest or revision needs
  a new study. For matching identities, missing trusted terms can turn a
  previously modelled case into a pending case. A new review state can appear
  on replay. Never build candidates, review decisions, or executable terms from
  the file. All authorisation remains external. The original decision instant
  is retained, so replay does not establish availability today.
- [`summaryCSV`](csv.ts) reads validated JSON and emits UTF-8 comma-separated
  text with CRLF endings. One row represents one offer, fixed policy, and case.
  A missing quantity or cost is blank. Zero is explicit. An unpriced run can
  still have a bill when only terminal valuation is missing. The selected
  export credit is included in the bill. Policy ranges repeat on each case row.
  Text fields are quoted, control characters flattened, and potential formulas
  prefixed with an apostrophe. Use JSON for exact text, traces, and decimals.

## Scope and limits

The initial [limits](files.ts) are local resource budgets. Check file size
before reading in a future browser picker. Profiles are limited to 64 KiB,
reports to 8 MiB, and CSV output to 16 MiB. Reports allow 100 offers, 16 policy
configurations, 32 cases, and 4,096 runs. Count the sum of case intervals and
elapsed days (rounded up per case) times offers times policies.

Limits are two million intervals and 40,000 days. A full year of five-minute
readings on three offers and three policies fits the work budget. The 367-day
scenario limit still applies. Large catalogues need smaller selections. These
checks apply to file operations. Direct trusted engine calls retain their
existing behaviour.

[Portable tests](../../test/integration/report/replay.test.ts) cover all six
statuses, both unpriced outcomes, rate links, order, malicious text, and work
limits. The [archive audit](../../audit/readiness.mjs) round-trips selections
without supplying permissions. Follow the
[worker parity checks](../../TESTING.md#running-the-checks).

esbuild bundles the pure engine in memory. Playwright runs a dedicated Web
Worker in headless Chromium. The worker test uses only synthetic and reduced
portable inputs. The test compares JSON and CSV byte for byte, checks replay,
and independently asserts 20:00 local on both Adelaide DST transitions and
rounding of ±0.5 cent to ±1 cent. The ordinary Node test suite needs no
browser.

V1 accepts up to 4,096 keys per object and 1,024 characters for scenario
provenance and day labels, including the repeated day in the result. These
limits also apply to earlier files. Keep the originals if a file exceeds the
new bounds. [File tests](files.test.ts) start with an exported study and change
one boundary at a time.
