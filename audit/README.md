# Audit evidence

Start with the [current assignment](../PROGRESS.md#next-steps) and [national worker contract](../src/national/README.md). Use the records below for source decisions, independent expectations, and regression cases. Each result applies to its named revision, inputs, and dates. An archived price or working timer establishes neither eligibility nor permission to charge or sell.

## Find the evidence for a change

| Household question | Read first | Check against |
| --- | --- | --- |
| Can I still find a plan if its bill is unknown? | [National decisions and saved plans](national/validation.md#acceptance-review) | [Four journeys](../test/plan-comparison.md#four-household-acceptance-cases) and [frontend verification](../PROGRESS.md#frontend) |
| What changes when household use moves to a different time? | [Regional hourly use](market/whole-day.md) and [earlier midday example](market/household-use.md) | [Timing research](market/flexible-use.md) and [limits of the earlier national example](market/national-scope.md) |
| How much stored solar could I sell in the evening? | [Battery sizes and seasonal exports](market/battery-sizes.md) | [Household use and reserve](../src/national/calculation.md#can-i-refill-or-export) |
| Could heating, solar, or a timer change my choice? | [Local actions](national/annual.md#local-actions) and [regional clock evidence](discovery/regional.md) | [Worker journeys](../test/helpers/australian-journeys.ts) |
| Is the saving meaningful? | [Independent annual answers](national/annual.md#independent-annual-answers) and [close comparisons](national/annual.md#financial-comparisons) | [Daily ledger](../test/helpers/year-ledger.ts) and [annual integration tests](../test/integration/home/annual.test.ts) |
| What happens when a price changes or a plan disappears? | [Update and recovery rehearsal](national/editions.md) | [Edition procedure](../review/editions.md#national-edition-pass) and [remediation status](findings.md#remediation-review-follow-ups) |
| What is missing from each supply? | [Full-market diagnostic](market/results.md) | [Source reconciliation and exclusions](market/README.md) |
| How can a household check a close choice? | [Private walkthrough](market/experience.md) | [Changing one assumption](market/experience.md#choosing-between-two-close-estimates) and [limited supply](market/experience.md#changing-routine-on-limited-supply) |
| What can we show in each network? | [Private price checks](market/prices.md) and [earlier network gaps](national/20261231-networks.md) | [Source recheck](national/20261231-sources.md), [distribution holds](../review/release-readiness.md#distribution-holds), and [full-market criteria](../ROADMAP.md#p13-harden-and-run-a-public-beta) |

The [findings register](findings.md) separates pending work from fixes and links each decision to its tests. Use [DECISIONS.md](../DECISIONS.md) for owner commitments. Keep changes to calculations separate from new evidence.

## Choose the right comparison

The samples overlap. Count a revision once within the chosen population. Never pool the counts or transfer a price, approval, or coverage claim between them.

| Population | Scope and limits |
| --- | --- |
| Private inventory · 31 December 2026 | [Complete feed comparison](market/website.md), [price evidence](market/prices.md), and scoped WA and NT examples. Unreviewed listings have no price or permission. |
| Original private selection · 31 December 2026 | [44 distinct real revisions](national/private.md#private-acceptance) across 34 postcode and network combinations. For the example home with both systems, 29 revisions support a year. See the [private replay](../TESTING.md#private-website). |
| National engine · P11f–P12a | [Frozen draw](national/draw.md#frozen-design) of 41 feed revisions plus five reserved cases. [Manual schedules](national/draw.md#separate-manual-frame) have their own denominator. The [12 reviewed examples](national/validation.md#acceptance-review) support no annual amounts. The 81 annual checks use synthetic data. |
| Historical regional worker · P10–P11e | [109 reviewed revisions](regional/tariffs.md#regional-measures) in the private join, including 90 from Adelaide. Four annual results for the home with both systems. Use the [regional comparison](regional/comparison.md) for the old shortlist gaps and disputed Flow enrolment. |
| Adelaide 5000 · 26 December 2026 | [SA Power Networks study](sapn/study.md) found 90 window revisions among 624 in date. Keep the frozen recurring selection separate from the expanded replay. Use the [revision ledger](sapn/revisions.md) and [regression baselines](sapn/baselines.md) for exact matches. |
| Original discovery · 24 December 2026 | [National inventory](discovery/national.md) covers 11,674 listings, [920 selected details](discovery/README.md), and 981 captures including pilots. [Adelaide](sapn/coverage.md) has 13 window revisions among 71 captures. The [four-offer pilot](sapn/README.md) uses different equipment. |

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

- For tariff fields and restrictions, start with the [seven source examples](sample.md), [supplementary retailer search](coverage/README.md), [eligibility checks](eligibility.md), and [reasons for withheld bills](readiness.md).
- For the solar-only Free 4 reversal, compare the [hypothetical credit](p8b.md) with [review and refresh](regional/refresh.md). The hypothetical correction carries no authority.
- For the historical release path, see [catalogue migration](regional/catalogues.md), [publication rehearsal](regional/publication.md), and [desktop and phone measurements](regional/browser.md). These timings apply to that worker and sample.

## Reproduce a result

Use Node 26 via `mise exec --` from the repository root. Start with the [portable checks](../TESTING.md#running-the-checks). The [private replays](../TESTING.md#private-replays) list the required captures, commands, and order. Keep `audit/raw/`, `.enket/`, detailed output, and review material private. A fresh checkout lacks those archives. A new fetch cannot reproduce a historical capture.

Keep independent expected values outside production calculations. When evidence changes, record the exact revision, network, dates, source, decision, remaining holds, and test. Follow [evidence precedence](../DECISIONS.md#evidence-and-corrections) and record review effort separately from implementation time.
