# Audit evidence

Start with the [current assignment](../PROGRESS.md#next-steps) and
[national worker contract](../src/national/README.md). Use the records below
for source decisions, independent expectations, and regression cases. Each
result applies to its named revision, inputs, and dates. An archived price or
working timer establishes neither eligibility nor permission to charge or sell.

## Find the evidence for a change

- **A missing offer** — Check the [market evidence](market/README.md)
  and [January refresh](market/refresh.md). Distinguish a changed ID
  from a withdrawal, a circuit mismatch, or a gap on this supply.
- **A plan with no price** — Start with the [outstanding terms](market/counts.md#outstanding-terms)
  and [daily charge check](market/counts.md#which-daily-charge-is-missing).
  Compare the [four journeys](../test/plan-comparison.md#four-household-acceptance-cases)
  with the [national register](market/nation.md#final-reconciliation).
- **A different routine** — Start with
  [regional hourly use](market/whole-day.md).
  Check [timing](market/flexible-use.md), [storage](market/battery-sizes.md),
  and [local actions](national/annual.md#local-actions) against the
  [worker journeys](../test/helpers/australian-journeys.ts).
- **A close choice** — Compare the
  [worked change](market/experience.md#choosing-between-two-close-estimates)
  with the
  [independent annual answers](national/annual.md#independent-annual-answers),
  [daily ledger](../test/helpers/year-ledger.ts), and
  [annual tests](../test/integration/home/annual.test.ts).
- **A changed or withdrawn price** — Compare the
  [recovery rehearsal](national/editions.md)
  with the [edition procedure](../review/editions.md#national-edition-pass).

The [findings register](findings.md) separates pending work from fixes and
links each decision to its tests. Use [DECISIONS.md](../DECISIONS.md) for owner
commitments. Keep changes to calculations separate from new evidence.

## Choose the right comparison

For Enket today, check the [latest counts](market/counts.md) and
[remaining decisions](market/nation.md#remaining-decisions).
The studies below record earlier results.

The samples overlap. Count a revision once within the chosen population. Never
pool the counts or transfer a price, approval, or coverage claim between them.

**Private inventory · 31 December 2026** —
[Complete feed comparison](market/website.md),
[price evidence](market/prices.md), and scoped WA and NT examples. Unreviewed
listings have no price or permission.

**Original private selection · 31 December 2026** —
[44 distinct real revisions](national/private.md#private-acceptance) across 34
postcode and network combinations. For the example home with both systems, 29
revisions support a year. See the
[private replay](../TESTING.md#private-website).

**National engine · P11f–P12a** — [Frozen draw](national/draw.md#frozen-design)
of 41 feed revisions plus five reserved cases.
[Manual schedules](national/draw.md#separate-manual-frame) have their own
denominator. The
[12 reviewed examples](national/validation.md#acceptance-review) support no
annual amounts. The 81 annual checks use synthetic data.

**Historical regional worker · P10–P11e** —
[109 reviewed revisions](regional/tariffs.md#regional-measures) in the private
join, including 90 from Adelaide. Four annual results for the home with both
systems. Use the [regional comparison](regional/comparison.md) for the old
shortlist gaps and disputed Flow enrolment.

**Adelaide 5000 · 26 December 2026** — [SA Power Networks study](sapn/study.md)
found 90 window revisions among 624 in date. Keep the frozen recurring
selection separate from the expanded replay. Use the
[revision ledger](sapn/revisions.md) and
[regression baselines](sapn/baselines.md) for exact matches.

**Original discovery · 24 December 2026** —
[Discovery](discovery/README.md) and its [national inventory](discovery/national.md) cover 11,674 listings,
[920 selected details](discovery/sample.md), and 981 captures including pilots.
[Adelaide](sapn/coverage.md) has 13 window revisions among 71 captures. The
[four-offer pilot](sapn/pilot.md) uses different equipment.

In the [Adelaide fixtures](../test/fixtures/archived.ts), keep discovery
matches in `datedInputs` and preserve the original recurring selection
for the [historical join](sapn/historical.ts). Extend `studyDatedInputs`
separately. Exclude `studySubscriptionInputs` from worked example counts.

## Trace an older decision

Read source line numbers at the revision under review. The
[frontend review](20261231-gemini-frontend-review.md) and its
[triage](20261231-frontend-triage.md) use `34b2185`.
The [repository review](20261231-repository-review.md) uses `99563b4`.
For example, to read the original offer checks at lines 190–207,
run this from the root.

```sh
git show 34b2185:site/offers.ts | sed -n '190,207p'
```

- For tariff fields and restrictions, start with the
  [seven source examples](sample.md),
  [supplementary retailer search](coverage/README.md),
  [eligibility checks](eligibility.md), and
  [reasons for withheld bills](readiness.md).
- For the solar-only Free 4 reversal, compare the [hypothetical credit](p8b.md)
  with [review and refresh](regional/refresh.md). The hypothetical correction
  carries no authority.
- For the historical release path, see
  [catalogue migration](regional/catalogues.md),
  [publication rehearsal](regional/publication.md), and
  [desktop and phone measurements](regional/browser.md). These timings apply to
  that worker and sample.

## Reproduce a result

Use Node 26 via `mise exec --` from the repository root. Start with the
[portable checks](../TESTING.md#running-the-checks). The
[private replays](../TESTING.md#private-replays) list the required captures,
commands, and order. Keep `audit/raw/`, `.enket/`, detailed output, and review
material private. A fresh checkout lacks those archives. A new fetch cannot
reproduce a historical capture.

Keep independent expected values outside production calculations. When evidence
changes, record the exact revision, network, dates, source, decision, remaining
holds, and test. Follow
[evidence precedence](../DECISIONS.md#evidence-and-corrections) and record
review effort separately from implementation time.
