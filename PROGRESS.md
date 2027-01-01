# Enket · current work

**1 January 2027 UTC · [P13d passed locally](audit/market/experience.md).
[P13e is next](#next-steps). Public release remains held.**

A household can compare plans locally. We still need to show what changes
after a price reset and determine which data can be distributed.
[Coverage can be partial](DECISIONS.md#regional-evidence-and-rollout).
Show gaps that could change the choice. No permission to share the
private comparison, host it, or activate a release has been granted.

## Direct links

The bookmark fix tested against code from `146171b` skips the landing page while
[checking for plans](site/README.md#from-the-form-to-the-worker).
The [built bookmark test](test/site/home-link.spec.ts) holds the catalogue
request open to check the first screen. This covers rendering and worker
timing together. Fragment validation and supply rules are unchanged.
The private 2040 link with 10 kW and 40 kWh reached the comparison without
a visible entry frame at 390 and 1434 px. `check`, coverage (2,127 tests),
the Storybook build, and all 152 built site tests passed.
The [private walkthrough](audit/market/experience.md#local-review) passed
at both widths using a temporary copy with current catalogue wording and
5.42 kWh display precision. Historical files and price expectations stayed
unchanged.

## Whole-day household use

On `b05420f`, try **4000** in the [private preview](audit/market/preview.md#real-plans-on-this-mac)
on Energex with both systems. Raise winter midday use from 3.2 to 18.8 kWh.
FOUR4FREE narrowly replaces Origin for winter. Origin still leads for
the year. Reset restores the local example. The [hourly profiles](audit/market/whole-day.md) supersede the
[midday-only example](audit/market/household-use.md) on 2,910 reviewed
supplies. The owner declined additional options for moving consumption.
The four controls adjust the same needs across all plans. Keep the WA
and NT routines, unassigned examples, and historical replays separate.

The [research](audit/market/flexible-use.md) identified a winter shortfall
in Canberra. Rechecked all four homes using the 31 December prices.
The annual battery choices held across the 29 groups with alternatives.
Three Jemena groups changed winter choice. A separate calculation matched
400 annual and 824 seasonal amounts. Keep the [source and older client
checks](review/release-readiness.md#distribution-holds) open.

On `b05420f`, Node 26 via mise passed `check` and coverage (2,127 tests
each), both Svelte checks, readability, type-aware lint, 438 tests per host zone
with seed 47, worker parity, site isolation, 152 site cases, and 485
Storybook cases. The [regional browser test](test/site/regional-usage.spec.ts)
needs the supply, controls, annual result, and offline reset together.
Checked all six regions and the four Energex homes in local Chromium
at 1434 and 390 px. Chromium ran outside the filesystem sandbox.
No official Svelte MCP, physical device, full private browser sweep,
live refresh, hosted test, or release. Other local previews retain their
earlier builds.

## Documentation review

Started at `146171b` with 81 Markdown documents (173,640 words).
The 17 READMEs contained 40,332 words by `wc -w`. The root introduces
the demo. Website and design mixed development, private examples, solar
sources, and prototype evidence. The eight engine guides mixed current
and historical rules, especially home (13,472 words) and national (4,492).
Review combined three workflows. The five audit guides ranged from an
evidence index to detailed studies. Preserve generated register links,
source references, and independent expectations.

The [website guide](site/README.md) follows an export edit. Separated
[private examples](audit/market/preview.md), [prototype evidence](design/prototype.md),
and [solar inputs](audit/national/solar.md). Checked local targets,
historical lines, and scripts. All 30 portable site tests passed.

On the engine sources at `6f7bc93`, checked the [national contract](src/national/README.md),
[energy calculations](src/national/calculation.md), and [result interpretation](src/national/results.md).
The [earlier comparisons](src/home/README.md) now separate the pilot,
recurring bills, dated actions, and regional files. Ran the documented
national (376) and pilot (1,131) tests with overlap. Reproduced the
hypothetical $281.2106 Free 4 difference and the $422.81 AGL quote.

The [scenario modules](ARCHITECTURE.md#trace-simulation-and-private-files)
explain how to compare the same trace and value remaining charge.
Ran all eight offline examples and the report CSV on `c57bda8`.
Confirmed 18 modelled and nine unresolved rows. At 23¢ per stored kWh,
selective export wins the winter example by 5¢. At 25¢, scheduled
charging wins by 5¢.

The [review procedure](review/README.md) separates collector evidence,
advisory wording, human corrections, and release decisions. On `cce74df`
the 114 ingest tests passed, the exported proposal schema matched, and
the [disposable rehearsal](review/editions.md#rehearse-a-failed-update)
matched both snapshot IDs and the report twice without activation.

Kept [source-linked findings](audit/sapn/README.md) beside the
[original pilot](audit/sapn/pilot.md) and separated the discovery sample
and market inventory from their guides. On the same sources, 57 pilot
and component cases and 15 export cases passed. Replayed interpretation,
windows, components, imports, exports, and the 31 December inventory
offline. The summary, network counts, register, and matrix matched.
Complete the final documentation checks before P13e.
See `git show 146171b:PROGRESS.md` for previous documentation checks.

## Production readability review

From `f163888` through `c994f2a`, reviewed all 146 production modules
and changed 92. Started with [routine feasibility](src/national/strategy.ts),
[eligibility](src/eligibility.ts), and [reviewed terms](src/national/terms.ts).
Separated a routine that cannot fit from a feasible one with no price.
Clarified time windows, storage losses, thresholds, and offer identities
from collection through billing and reports.

**Equivalence on that revision.** Isolated the comparison from subsequent
regional changes. Matched 49,848 records at 43 operations, including
651 throws, all 119 regional results, 5,445 schema and strategy probes,
and 37,147 equipment, access, and visibility records. A malformed rate
and clock exposed a changed failure order. Restored it in `9502048`.

All 11,936 [priced first visits](audit/market/prices.md#reproduction)
matched the baseline. The independent ledger checked 31,802 annual
estimates and 6,018 withheld amounts. The 2,120 tests passed in eight
host zones. Worker parity, both builds, 150 site cases, and 485 Storybook
cases passed. See `git show e2db821:PROGRESS.md` for coverage and replays.

**Limits.** Some source patterns and calculations exceed 80 columns.
The private CLI has lower portable coverage. Malformed decimal text can
still throw from `safeParse`. The historical worker still suggests
disputed Flow access. Neither behaviour changed in the refactor.

## Earlier results

Use the [evidence index](audit/README.md#choose-the-right-comparison) to
choose the right study. Counts from different selections overlap.
The detailed checkpoint before this edit is available with
`git show 002258d:PROGRESS.md`. Earlier preview ports, deadlines, and
handover prompts in that record are historical.

| Question | Evidence |
| --- | --- |
| What did the frozen inventory cover? | [P13a diagnostic](audit/market/results.md) and [P13b website](audit/market/website.md) |
| Which amounts were independently checked? | [P13c prices](audit/market/prices.md) and [the separate hourly comparison](audit/market/whole-day.md#check-a-new-selection) |
| What changed a household’s choice? | [P13d close result and limited supply](audit/market/experience.md), [battery size](audit/market/battery-sizes.md), and [timing](audit/market/flexible-use.md) |
| What should the page show now? | [Price display and interaction](design/eucalyptus.md#comparison-layout), [export advice](audit/market/preview.md#evening-exports-in-2040), and [bookmarks](DECISIONS.md#bookmark-a-home) |
| Can an old price still appear? | [Refresh policy](DECISIONS.md#catalogue-maintenance). Show age, respect actual end dates, and honour withdrawals. |

### Small tidy

The [repository review](audit/20261231-repository-review.md) at `99563b4`
identified two unused UI exports. The follow-up removed `limits` and
`describePeriod` and shared the 32 kWh example. The 5000 settings
screenshots matched at 390 and 1434 px.

### Private comparisons

The [original local selection](audit/national/private.md#private-acceptance)
through `99563b4` covered 44 revisions on 34 supplies. At least two annual
estimates were available on 27 supplies with solar and 22 without.
This predates the larger private inventory.

### Combined verification

At `ece7eb2`, all three streams passed together. The 2,076 Node tests,
116 built site cases, 482 Storybook cases plus setup, and 24 private
Node output comparisons passed. Release isolation excluded fixtures,
Storybook, and private inputs. Engine coverage was 99.57% of lines and
96.74% of branches. [Separate site TypeScript coverage](audit/20261231-frontend-triage.md#verification-and-gaps)
was 90.31% and 88.66%, excluding Svelte and browser execution.

### Parallel checkpoints

All three streams are closed. To read the original briefs, run
`git show 3a3674f:STREAMS.md`.

#### Frontend

[All nine P12c corrections](ROADMAP.md#p12c-correct-the-frontend) passed
locally. Verified the four homes offline on desktop and emulated phone,
including keyboard, touch, focus, and 320 px reflow. Keep the
[remaining findings](audit/findings.md) separate from completed fixes.

#### Catalogue

The [31 December source check](audit/national/20261231-sources.md)
covered 76 endpoints. The catalogue stream fixed retained withdrawals,
contradictory VPP requirements, and unsupported import estimates.
The historical replays preserved the independent expectations.

#### Release readiness

`f4fee91` rejected key collisions and oversized editions before storage.
The [release checklist](review/release-readiness.md) records local evidence,
proposed hosted checks, unresolved rights, and owner questions.
Local verification grants no authority to publish.

## Next steps

**[P13e only](ROADMAP.md#p13e-keep-plans-current-and-confirm-distribution-rights).
Can households trust the shortlist after rates change?**

1. Read the [private dependencies](TESTING.md#private-website) and
   [source checks](ROADMAP.md#source-checks-throughout-p13). Start with
   the missing Victorian listings, scheduled GloBird ends, same-ID
   changes, successors, and Rimfire access. Use fresh private stores.
   Preserve `.enket/market-dec31/`, P13a–d, beta, and original archives.
2. Follow the [national edition procedure](review/editions.md#national-edition-pass)
   for a quiet refresh and a substantial reset. Reconcile changed, ended,
   withdrawn, and returning revisions. Independently check the report,
   all four homes, rejection, retry, and rollback without reviving a
   withdrawal.
3. Record human review time and exceptions separately from engineering,
   collection, and waiting. Identify who handles failed collections.
   Keep [refresh timing flexible](DECISIONS.md#catalogue-maintenance)
   and approval manual.
4. Complete the [distribution inventory](review/release-readiness.md#distribution-holds),
   credits, and explanations. Check [hourly profiles](audit/market/whole-day.md#check-a-new-selection)
   separately from fixed historical prices. Withhold uncleared material,
   recheck the remaining coverage, and record missing evidence and owner
   decisions. No further [household sessions](ROADMAP.md#household-observation).

> Read AGENTS.md, PROGRESS.md, and TESTING.md. Complete P13e only.
> Show whether households can trust the shortlist after a quiet refresh
> and a substantial reset. Use fresh private stores, verify the four
> homes, check recovery and distribution rights, and document unresolved
> decisions. Verify and commit each milestone locally. Stop before P13f,
> real signing, hosting, sharing, or release.
