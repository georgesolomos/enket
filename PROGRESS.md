# Enket · current work

**1 January 2027 UTC · [P13d passed locally](audit/market/experience.md).
[P13e is underway](#next-steps). Public release remains held.**

## January refresh

On `4cdc6ab`, the [January inventory and recovery check](audit/market/refresh.md)
found new IDs for ZEROHERO. The 9,450 reviewed feed rows still match
their source bytes. The full household replay is in progress. Keep
the real files private. No distribution, signing, hosting, or activation.

The independent stores matched. Passed the disposable reset, operator
and worker checks, browser parity, `check`, and coverage (2,134 tests)
with Node 26 via mise. Corrected a test that read a held reason before
checking status. The new returning offer test needs the report, pin,
and retained star together. The guide, build notices, and related tests
remain separate work in progress. Human timings and rights are open.

## Daily household estimates

**1 January 2027 · focused change from `5426d34`.** [Try 3056](http://127.0.0.1:4180/#postcode=3056&solar=10&battery=40)
with 10 kW of panels and 40 kWh usable. Change winter consumption from
11.1 to 25 kWh/day. CLASSIC replaces FOUR4FREE by $28.83 a year in
the [private sample](audit/market/preview.md#does-winter-consumption-change-the-annual-pick).
Reset restores the original estimate. The owner chose daily averages
and no extra options for moving consumption. The [new controls](design/comparison.md#household-settings)
preserve the timing of demand and sunlight. They cannot isolate a heater
or other load at a particular time. Changing panel size clears solar
edits. The [explainer page](ROADMAP.md#how-enket-works) is planned for
P13e. No page built or release authorised.

Checked all 128 starting comparisons against the previous regional
answers. All picks and priced amounts matched. Verified the 3056
example independently and in local Chromium at 1434 and 390 px with
offline edits, reset, and the same bookmark. Private helpers in
`.enket/daily/` use the previous whole-day inputs and archives.
The [regional browser test](test/site/regional-usage.spec.ts) needs
the supply, controls, worker result, and offline return together.

Node 26 via mise passed `check` and coverage (2,133 tests each), UI
checks, both builds, worker parity, 216 site cases, 485 Storybook
checks including setup, and 453 cases per host zone with seed 47.
Corrected a test using October's spring demand
for September, stale control counts, a routine expectation, and a
hidden calculation table in the constrained connection test.
Svelte MCP found no outstanding issues. Kept the worker effect and
focus bindings. Local browser checks ran outside the filesystem
sandbox. No physical device, live refresh, hosted test, or deployment.

## Friendly plan names

Against `6610ce6`, the [display rules](design/comparison.md#friendly-names)
let a household find its retailer and search by the bill or comparison
title. Keep the full network in supply details. A matching suffix can
disappear from the title, but a partial network name or a date stays.
Unrecognised retailer keys get readable spacing and capitals. Brand
exceptions need review when new retailers appear.

The private comparison at 390 and 1434 px kept the same annual and
winter differences. Both searches found the same GloBird offer offline.
All 20 local catalogue files matched the running preview. Pricing,
source records, and selection keys are unchanged.

Passed `check`, coverage (2,130 tests), and Svelte MCP checks. Repeated
static checks, both builds, 216 site cases, and 485 Storybook checks
including setup after fixing the routine key. Two Custom routines can
share a label and differ by action. The [preferences tests](test/showcase/preferences.spec.ts)
exercise that distinction. No engine or catalogue changes required
worker or archive replays. No outstanding edits or blockers for naming.
P13e follows this change.

## Test layout

[Find a test](test/README.md) by household decision. Offer checks now
sit apart from household workflows. Worker parity, benchmarks, and shared
helpers have their own directories. npm commands are unchanged.

Against `766d8c5` (agent guide updated at `c3853a4`), both Playwright
listings and all 119 canonical regional results matched byte for byte.
Passed `check`, coverage (2,127 tests), worker parity, 216 site cases,
and 485 Storybook checks including setup. The combined home and offer
command passed 783 of those Node tests. Ran the three portable benchmarks
to verify imports only.

The private walkthrough passed at 390 and 1434 px using a temporary copy
with the moved Chromium import, current catalogue wording, and 5.42 kWh
display precision. Keep archives intact when adapting
[older drivers](test/replays.md#older-local-drivers). Other private studies,
hosted CI, and physical devices were outside this layout check.

## Browser checks

The [built site](test/browser.md#site) repeats 16 cases on desktop and
emulated phone in both Firefox and WebKit, including all four homes and
the solar-only reversal at zero export. Chromium retains the full suite.
See [failure traces](test/browser.md#finding-a-failure) and the
[stalled bookmark test](test/site/home-link.spec.ts).
[P13f](ROADMAP.md#p13f-verify-the-release-candidate) calls for repeatable
browser timings before choosing limits.

## Agent guidance

Shortened [AGENTS.md](AGENTS.md) from 1,863 to 898 words. At `766d8c5`,
checked the workflow against the original instructions, package scripts,
and testing guide. Verified local links, anchors, and the 80-column
limit. Documentation only. No application tests or phase work.

## Eucalyptus design system

Starting from `ed44106`, reduced [Eucalyptus](design/eucalyptus.md) to
the shared visual rules. The [comparison guide](design/comparison.md)
explains decisions across components. Use the linked controls, stories,
and tests for behaviour. Earlier walkthroughs remain at
`git show ed44106:design/eucalyptus.md`.

Checked the fictional 5000 comparison at 1 kW of export and the
[GST reversal](design/tariff-schedules.md#why-the-gst-reminder-matters)
against the national calculation. All 118 portable site and showcase
tests passed. Checked local links, historical source ranges, Storybook
IDs, and the diff. No UI changes or browser runs for this edit.

## Earlier documentation review

Reviewed all 17 READMEs and their surrounding guides from `146171b` through
`5b8bb9c`.
The baseline had 81 Markdown files (173,640 words), including 40,332
words in READMEs. The same 17 entry points then contained 12,404 words.
There were 96 Markdown files in total. Counts use `wc -w` and include
the separate bookmark work in `c57bda8`.

- **First visit** — The [demo](README.md#first-comparison) leads to
  [website development](site/README.md). `6f7bc93` separated interface
  rules, private examples, [solar inputs](audit/national/solar.md), and
  [prototype evidence](design/prototype.md). Site fell from 2,268 to
  359 words, and design from 2,275 to 145.
- **Changing a calculation** — `b90cc00` separated the
  [current worker](src/national/README.md)
  (4,492 to 931) from [earlier comparisons](src/home/README.md)
  (13,472 to 322). Follow [energy and tariffs](src/national/calculation.md)
  or [result fields](src/national/results.md). `cce74df` distinguishes
  [trace studies](ARCHITECTURE.md#trace-simulation-and-private-files)
  from the annual comparison.
- **Investigating a price** — `aa3bd59` separates the
  [review procedure](review/README.md)
  (3,262 to 532) from the collector and national operator instructions.
  `0dfcf94` separates the [discovery sample](audit/discovery/sample.md),
  [market inventory](audit/market/inventory.md), and
  [four-offer pilot](audit/sapn/pilot.md)
  from directory navigation. The final pass distinguishes the
  [current journeys](test/plan-comparison.md#four-household-acceptance-cases)
  from older prices and removes a superseded household observation task.

**Trade-off.** There are 15 more reference files to maintain. The collection
as a whole is roughly 175,000 words. Keep exact examples, historical
assumptions, and source-linked sections intact. Some tables, URLs, and
commands still exceed 80 columns. The
[coverage register](audit/coverage/register.md)
and [SA review findings](audit/sapn/README.md#review-priorities) retain
the paths used by scripts. Earlier development logs are available with
`git show 146171b:PROGRESS.md`.

### Verification

The review commits change Markdown only. The separate bookmark commit
is recorded below. On the sources at `0dfcf94`, all 2,127 portable Node
tests and four probe cases passed. Earlier focused runs overlap.

- Ran all eight offline examples and the report CSV (18 modelled, nine
  unresolved), both pilot snippets, and the
  [disposable update](review/editions.md#rehearse-a-failed-update).
  Matched both snapshots and the report twice without activation.
- Matched the proposal schema, discovery summary, national counts,
  coverage register, and pilot matrix. Replayed interpretation, windows,
  components, timed imports, and exports offline. The 31 December
  inventory matched all 11,664 residential details. In
  [2040](audit/market/preview.md#evening-exports-in-2040),
  setting the sale share to zero changed a $602.71 credit into a $157.35 cost
  at generation and at 00:00 UTC on 1 January.
- Checked 3,160 local Markdown links, including 1,242 heading links and
  114 historical line references. Checked Storybook IDs, scripts,
  and shell syntax. The prototype page,
  illustration, and scripts match `e4d50ff`. Reviewed the diff against
  the demo, contributor workflow, and archived household cases.

No browser suite, full private sweep, live collection, or distribution
review for this documentation assignment. No P13e work or publication.
Separate Playwright configuration edits appeared during verification.
They are outside this review. The browser instructions here were
checked against `0dfcf94`.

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

## Regional demand

The [whole-day profiles](audit/market/whole-day.md) at `b05420f` replaced
the midday-only example for 2,910 reviewed supplies. The four home
journeys use the same demand across plans. The ACT, NSW, Queensland,
SA, Tasmania, and Victoria have seasonal estimates. Preserve the WA
and NT routines, unassigned examples, and fixed historical comparisons.
See the [price checks](audit/market/whole-day.md#check-a-new-selection)
for the original selection. The daily controls above supersede that
review's midday edit.

## Earlier results

Use the [evidence index](audit/README.md#choose-the-right-comparison)
to match the study to the household. The production readability review
through `c994f2a` predates the hourly profiles. See
`git show e2db821:PROGRESS.md` for equivalence and replays. The private
CLI had lower portable coverage. Malformed decimals could throw from
`safeParse`, and the historical worker suggested disputed Flow access.
Check the [findings](audit/findings.md) before relying on either path.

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
96.74% of branches.
[Separate site TypeScript coverage](audit/20261231-frontend-triage.md#verification-and-gaps)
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

1. See the [January results](audit/market/refresh.md). Read the [private dependencies](TESTING.md#private-website) and
   [source checks](ROADMAP.md#source-checks-throughout-p13). Start with
   the missing Victorian listings, scheduled GloBird ends, same-ID
   changes, successors, and Rimfire access. Use fresh private stores.
   Preserve `.enket/market-dec31/`, P13a–d, beta, and original archives.
2. Follow the
   [national edition procedure](review/editions.md#national-edition-pass)
   for a quiet refresh and a substantial reset. Reconcile changed, ended,
   withdrawn, and returning revisions. Independently check the report,
   all four homes, rejection, retry, and rollback without reviving a
   withdrawal.
3. Record human review time and exceptions separately from engineering,
   collection, and waiting. Identify who handles failed collections.
   Keep [refresh timing flexible](DECISIONS.md#catalogue-maintenance)
   and approval manual.
4. Complete the
   [distribution inventory](review/release-readiness.md#distribution-holds),
   credits, and explanations. Check
   [hourly profiles](audit/market/whole-day.md#check-a-new-selection)
   separately from fixed historical prices. Withhold uncleared material,
   recheck the remaining coverage, and record missing evidence and owner
   decisions. No further [household sessions](ROADMAP.md#household-observation).
5. Build the [How Enket works page](ROADMAP.md#how-enket-works). Verify
   the worked example, caveats, offline access, and return to the same
   comparison on desktop and phone.

> Read AGENTS.md, PROGRESS.md, and TESTING.md. Complete P13e only.
> Show whether households can trust the shortlist after a quiet refresh
> and a substantial reset. Use fresh private stores, verify the four
> homes, check recovery and distribution rights, build and test the
> explainer page, and document unresolved decisions. Verify and commit
> each milestone locally. Stop before P13f, real signing, hosting,
> sharing, or release.
