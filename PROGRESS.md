# Enket · current work

**1 January 2027 UTC · [P13d passed locally](audit/market/experience.md).
[P13e is underway](#next-steps). Public release remains held.**

## Source rule review

From `275e1c0`, separated source identity, correction scope, tier
matching, billing periods, and circuit checks. A line break after
return broke the daily cap proof. The test caught it and the report
changed. Fixed it and supplied explicit TypeScript returns. The full
January report and rebuilt `1e8dc5ca` snapshot matched. Node 26 passed
check, coverage (2,201 each), and 440 cases in each of eight zones,
seed 47. No browser code or tariff changes in this refactor.
The national replay finished. Reconcile the handover against
`.enket/nation/complete` and `repeat15`. No activation.

## Complementary product evidence

From `c313800`, [verified free usage and corrected a metered export
limit](audit/market/nation.md#additional-product-evidence). The new
battery condition can remove a solar-only pick. Fixed reuse across
distributors, rechecked 157 exact details, and repriced 35 network
examples independently. In `.enket/nation/`, discard `resolved`.
Use `complete`, `repeat.json`, `confirmed.json`, and `jan12`.
The whole inventory replay completed. No public authority.

Node 26 passed check, coverage (2,201 each), both UI checks, build,
worker parity, 440 tests per zone with seed 47, 234 site tests, 485 Storybook checks, and the
four private browser journeys. Svelte MCP found no issues. All the
older browser replays completed with updated private driver copies.
Review the new losses and the complex source rules before sign-off.

## National verification

From `51f00af`, [checked the annual and shorter outcomes](audit/market/counts.md).
The [overnight sensitivity](audit/market/nation.md#which-change-matters)
changes the solar-only choice. The January store in `.enket/nation/final`
has 5,319 annual revisions with both systems. Rechecked 6,643 no-system
examples and 24 full-flow cases. Fixed a desktop overlap and a TypeScript
inference failure. The first layout test used the wrong runner config.
Repeated it in the site suite. Node 26 passed check, coverage (2,195
each), 431 tests per zone with seed 47, UI checks, both builds, worker
parity, and 234 site checks. Svelte MCP found no issues. Storybook and
the older dense replay passed. The following pass adds allowances and a missing timed
export threshold. No activation.

## Dense browser

From `63b2002`, [verified postcode preparation](audit/market/nation.md#dense-worker-replay)
on local moves, all four Ausgrid cases, and offline edits. Node 26
passed check and coverage (2,187), UI checks, build, and worker parity.
The current P13e walkthrough passed with the displayed retailer name.
No price changes or release. Initial comparison remains slow.

## Automatic refresh

From `b4b6274`, [repeated the inventory](audit/market/nation.md#maintenance-replay).
A new comparable plan elsewhere cannot cancel a loss on the household’s
supply. All January ledgers matched. Node 26 passed check and coverage
(2,186 each). December and January processing reports are in
`.enket/nation/{dec7,jan7}`. Private assessment in `refresh7`.
No public change. Earlier historical browser scripts need updated
selectors. Verify these separately from the current build.

## Supplementary examples

From `01b4ef9`, [checked WA and NT](audit/market/nation.md#supplementary-supply).
Moving appliances changes the Perth choice. Check eligibility.
Fixed a duplicate binding before staging. Node 26 passed check, coverage
(2,181 each), 423 cases in each zone with seed 47, UI checks, build,
and all 12 supplementary visits. The feed projections matched. Further
browser and historical replays are underway.

## Revised household pass

From `5a62a92`, [rechecked the January rankings](audit/market/nation.md#revised-comparisons).
Stored solar changes the separate circuit choice. Confirm export rights.
Annual estimates now cover 5,227 revisions with solar. The other
outcomes and overlapping holds are in `.enket/nation/candidate-ledger`
and `candidate-coverage`. No activation. Node 26 passed check, coverage
(2,178 each), 420 cases per zone with seed 47, UI checks, and build.
Verified private browser journeys, source samples, and independent
purchase and annual calculations. Repeat the full browser suites after
the supplementary changes.

## Automatic components

From `1f21cd0`, [compiled](audit/market/nation.md#automatic-components)
10,043 purchase and 9,470 direct credit schedules. Confirmed the
purchase periods separately. Prices unchanged. Node 26 passed check,
coverage (2,163 tests each), and 404 cases per zone with seed 47.
Checked links and the diff. Remaining compound terms need household
calculation and evidence. No website changes in this step.

## Shared network terms

From `a98ea95`, [grouped identical terms](audit/market/nation.md#shared-terms)
in a fresh private store. All local identities, 328 canonical replies,
and 10,838 ledger records matched. An auxiliary iteration order differed.
Fixed the scope rejection order and reran after a temporary edit broke
parsing. Node 26 passed check, coverage (2,155 tests), worker parity,
and 396 cases per zone with seed 47. Checked links and the diff.
No price changes or approvals. Dense timing still needs actual prices.

## Full inventory assignment

From `25e964a`, replayed December and January offline and reconciled the
[expanded baseline](audit/market/nation.md) with all four homes. Prices
unchanged. Preserved the checkpoint and captures. Private output in
`.enket/nation/` includes the ledger, raw-field counts, and 328 comparison
digests. Documentation only. Checked local links and the diff. No new
human review timing or live collection.

## Automatic gap reporting

**1 January 2027 · from `1335544`.** Each [market collection](audit/market/inventory.md#private-replay)
now processes every current revision. Supply the previous report to
flag new engine gaps and evidence checks. The [January replay](audit/market/processing.md#january-replay)
found 53 new revisions needing calculation work and 15 with evidence
checks only. No earlier ID lost a mapped component. A household with
a separate hot-water circuit still cannot assume its battery can use
that rate. Keep the charge, dates, and applicability separate.

All 2,621 general-use schedules, 4,297 general schedules on separate
plans, 7,552 dedicated rate observations, and 6,684 direct credit
candidates matched raw fields independently. No new prices in this
extension. The [NSW comparison](audit/market/processing.md#do-the-new-offers-change-a-choice)
remains the latest private candidate. Prioritise removing repeated
terms in network files before expanding more families. Keep the
4 MiB limit and explicit supply checks.

Node 26 via mise passed `check` and coverage (2,152 tests each),
plus 21 tests per host zone with seed 47. Repeated `check` after
wiring the report into collection. Matched the previous NSW proposal
byte for byte. Replayed both captures and the collector offline.
Concurrent completion changed report order. Confirmed equivalence by
ID, stopped the oversized order-only diff, sorted the output, and
matched the entire replay apart from capture metadata. Checked local
links and the diff. No further UI or worker edits, browser runs, live
collection, or approval. Human review minutes and real reset evidence
remain open.

## First automatic comparisons

From `4114d75`, the [review path](review/editions.md#process-ordinary-offers)
rebuilds domestic rates from archived v3 details. A separate check
binds the results. The [private preview](audit/market/preview.md#january-comparisons)
adds 14 revisions on 1,215 supplies. At 2113 on Ausgrid, a battery-only
home refusing grid charging can see Alinta $309.95 below the previous
Nectr leader. Verify meter and tariff. [Annual coverage](audit/market/processing.md#household-evidence)
is now 55 revisions with solar and 49 without. Most plans remain
unpriced. No real activation.

Node 26 via mise passed `check` and coverage (2,146 tests), worker
parity, and the production build. Repeated 15 cases in eight zones,
seed 47. The proposal and two private stores matched. Independently
repriced 112 new scenarios using engine flows. Checked 24 private
Chromium visits at 390 and 1434 px on loopback, including all four
homes, offline edits, and selected axe and reflow checks. The December
preview occupied 4177. Verified the new private snapshot on 4181 with
request recording disabled. No UI edits, physical device, measured
human review, real signing, or publication.

## Automatic extraction

From `a135c21`, the [private processor](audit/market/processing.md)
reports unsupported structures and source checks for every current
revision. All 1,945 initial purchase schedules matched an independent
reader. Only 808 also had a simple direct credit. No new ranking yet.
Repeated the January baseline unchanged. Rechecked 14 exact Alinta
and Powershop details against current listings for the next milestone.
Node 26 passed `check` and coverage (2,143 tests each), nine cases in
each of eight host zones, and two matching full processing runs.
No changes to browser calculations, deployment, or active catalogues.

## Compare every applicable plan

**1 January 2027 · from `ed835f7`.** The owner wants all plans compared
with specific exclusions. The [coverage decision](DECISIONS.md#regional-evidence-and-rollout)
supersedes treating a useful sample as sufficient for beta. The
[roadmap](ROADMAP.md#compare-every-applicable-plan) now prioritises
actual comparisons before the remaining refresh and release checks.

**Finding.** Reusing reviewed terms across postcodes broadened reach
while leaving most alternatives unpriced. In the [January baseline](audit/market/breadth.md),
only 41 of 10,838 current feed revisions enter any annual ranking for
a solar and battery home. All 41 are market offers. At 2113 on Ausgrid
that home can compare three yearly costs. Another 1,546 listings could
include better options. A missing price remains a gap.

**Implementation.** The [offline check](audit/market/breadth.mjs)
reconciles all 2,851,730 feed matches. It reports annual membership,
specific switching exclusions, other holds, and unreviewed listings
for all four homes. It keeps manual supplies separate. The two initial
groups for pricing contain 943 timed and 1,002 single-rate revisions.
These are candidates for review. No change to prices or the public site.

**Verification.** Node 26 via mise passed `check` and coverage
(2,138 tests each). The first coverage command completed but the
surrounding shell tried to assign a read-only variable. Reran successfully.
The [portable tests](test/integration/audit/breadth.test.ts) need the
engine and scope join together to distinguish a disputed price from a
ranked price. Tested the missing-unit signal separately. The two private
stores gave identical per-revision records. Checked distinct identities,
offer classes, and household counts separately. Reused equivalent
reviewed inputs for annual membership. The earlier full paired sweep
and independent price checks remain separate. Checked local links and
the diff. No UI, worker, release, or tariff changes, browser runs,
new collection, timed human review, or publication.

## Unpriced alternatives in approved catalogues

**1 January 2027 · From `a1d71db`.** The [operator](src/ingest/update.ts)
previously rejected a whole edition if any supply had unpriced listings
or a note about another tariff. All 18 private files triggered that rule.
An approved edition can now show both. A household can look up an
alternative that might cost less. Enket withholds its price and ranking.
The [tariff warning](site/ui/OtherTariffs.svelte) stays visible with
annual results, shortlists, and limited routines. The
[independence policy](DECISIONS.md#independent-plan-comparisons) still applies.

Reproduced the rejection with disposable approvals. Also reproduced
a missing warning on annual results and a removed revision returning
as an unpriced listing. The [edition check](src/ingest/edition.test.ts)
now detects that conflict for the exact supply and source revision.
A new revision or a neighbouring postcode can still be listed.
The [operator tests](src/ingest/update.test.ts) cover all four homes,
the offer end, a missing review pin, refresh, and signed rollback.
The [browser tests](test/site/listings.spec.ts) need the worker reply,
layout selection, and offline shortlist together.

### Checks for this change

Node 26 via mise passed `check` and coverage (2,135 tests each),
101 overlapping operator and recovery cases, worker parity, both
UI checks, and both builds. Ten focused cases passed in each of
eight host zones with seed 47. Fixed a Svelte MCP finding about
list keys. Retained the existing focus bindings and explicit spacing.
Checked fictional warnings visually and with axe at 1434 and 390 px,
plus 320 px reflow at doubled text. The private walkthrough passed
at both widths with current display names and the daily controls,
including offline listing search, limited supplies, and retry.

The first site run timed out in the Firefox phone solar-only shortlist.
The trace showed a click before the new reference savings appeared.
Five isolated repeats passed. The [shared journey](test/helpers/households.ts)
now waits for the $586.09 saving before starring Export. This changed
test timing only. All 232 site cases and five further Firefox phone
repeats passed. The 485 Storybook checks including setup passed
before the timing edit. Repeated the affected desktop and phone
stories afterwards. Local browser checks ran outside the filesystem
sandbox with loopback or intercepted data.

Repeated the disposable two-store reset. Rebuilt the two private
[January comparison inputs](audit/market/refresh.md#can-we-reproduce-the-change)
in a fresh store. Both snapshot IDs, the report, and every stored
object matched. No active pointer. No pricing rules or file format
changed. The earlier 11,936 paired comparisons below remain a separate
check. Verified local links and reviewed the diff. No fresh collection,
physical device, real signing, hosting, release, or outstanding edits.

## January refresh

**Keep P13e open.** A family in 5000 still has the same reviewed
options. Twenty new ZEROHERO market IDs across ten networks cannot
inherit earlier decisions about enrolment or battery control. Other
unpriced offers could change the choice. Keep the default demo and
[December preview](audit/market/preview.md) distinct from the new
private rehearsal. No real signing, sharing, hosting, or activation.

- **What changed** — [January evidence](audit/market/refresh.md)
  from `4cdc6ab`, with the returning offer regression at `c7a26b8`.
  Matched all 11,667 residential details. The 9,450 reviewed feed rows
  kept their original evidence. Matched independent stores and reports.
  All 11,936 paired comparisons across 2,984 supplies matched outside
  the unpriced lists at the same January instant.
  Verified the twelve actual GloBird ends separately from the invented
  reset. The retained star, reference, and report need the edition and
  comparison together.
- **What can ship** — The [January candidate](review/release-readiness.md#january-distribution-review)
  remains private. George Solomos handles
  [failed collections and corrections](review/editions.md#when-collection-fails).
  Active human review minutes remain unknown. Collection took about
  four minutes. Engineering and test runs are separate.
- **What a household can check** — [How Enket works](design/comparison.md#how-enket-works)
  opens offline from entry or results. The invented 2113 example
  compares a $619.92 timer year with $2,314.10 without grid charging.
  Flat stays at $2,074.68. The guide explains what to check and how to
  contact George without sending household details. No message sent.

### Local verification

From `c7a26b8`, Node 26 via mise passed `check` and coverage (2,134
tests each), both UI checks, both builds, 228 built-site cases, and
the Storybook suite (485 including setup). Chromium, Firefox, and
WebKit restored the form and shortlist offline. Checked the local
links and diff. The release test initially found missing software
notices. Both bundles now carry their applicable licences. Svelte MCP found no issues. Kept existing worker effects and
focus bindings. The [guide tests](test/site/guide.spec.ts) exercise
native focus, the same mounted shortlist, an independent calculation,
and requests together. Keep retry before the guide. The closed guide
now leaves its content out of the document. On a phone the top-left
test tap snapped to the star. Verified the click target and moved
the padding check clear of both controls, with an explicit star check.

The January candidate passed guide, return, and correction-link checks
at 390 and 1434 px in local Chromium at 5000, 6000, 2109, and 0872.
The older walkthrough used private copies of the driver with the
current daily control and Red Energy display name. At 3105, moving
winter consumption from 30.8 to 30.9 kWh/day kept Nectr ahead of
FOUR4FREE by $5.41 in the fixed study. Preserve the historical midday
edit and expectations separately. Local browser runs used loopback
or intercepted files outside the filesystem sandbox. No physical
device, hosted trial, human timing, or release.

At `c2b1af7`, rechecked the report independently and matched the two
stored trees. The six private runs cover all 18 networks and 2,851,730
feed matches. Stopped the duplicate serial run after both builds.
The final roadmap and audit update changes documentation only.
Checked local links, headings, and the diff. No outstanding code edits.

## Daily household estimates

**1 January 2027 · focused change from `5426d34`.** [Try 3056](http://127.0.0.1:4180/#postcode=3056&solar=10&battery=40)
with 10 kW of panels and 40 kWh usable. Change winter consumption from
11.1 to 25 kWh/day. CLASSIC replaces FOUR4FREE by $28.83 a year in
the [private sample](audit/market/preview.md#does-winter-consumption-change-the-annual-pick).
Reset restores the original estimate. The owner chose daily averages
and no extra options for moving consumption. The [new controls](design/comparison.md#household-settings)
preserve the timing of demand and sunlight. They cannot isolate a heater
or other load at a particular time. Changing panel size clears solar
edits. See the [later guide](ROADMAP.md#how-enket-works) for the worked example.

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

The [built site](test/browser.md#site) repeats 18 cases on desktop and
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

> Continue [P13e](ROADMAP.md#compare-every-applicable-plan) to help
> households compare every applicable offer. Check the loss report under
> .enket/nation/complete against the confirmed equipment requirements. Use .enket/nation/supp and supp-id
> from .enket/automatic/one. Preserve previous captures and
> stores. Process .enket/market-jan01 across all families, build private
> comparisons, check refresh alerts, and reconcile all four homes.
> Verify independent amounts, scope, privacy, offline use, and recovery.
> Run required checks and commit each milestone locally. Stop at complete
> private comparison or specific external evidence or owner barriers.
> No activation, hosting, publication, or push.
