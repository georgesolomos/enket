# Enket checkpoint · P12a complete

**[Visual comparison and approximate costs](audit/national/annual.md#acceptance-review) verified locally. Stopped before P12b.** When is it worth charging or selling, and could winter or less sunshine change my choice?

## Current implementation

- `8bee478` established [independent 2027 answers](audit/national/annual.md#independent-annual-answers). After accounting for $58.56 of missing inverter clipping in the ledger, 81 synthetic annual estimates and 36 orders agree exactly. The result applies to matched example flows. The real selection has no supported yearly bills.
- `e2ba6d5` added [local worker bands](src/national/README.md#when-can-i-act). Higher heating exhausts the cheaper tier. Lower yield can remove the higher export rate’s advantage. Timers and sales remain conditional. Read the limits, participation requirements and gaps with each row.
- `9590849` compares [leaders, selected plans and exact pins](src/national/README.md#is-it-worth-switching) before rounding. The default close label excludes exactly $50. Keep seasonal trade-offs, effort, order and tie intervals. A rolling 365 days now counts leap day when present, reversing a 20¢ illustrative choice.
- The [accepted remediation review](audit/findings.md#remediation-review-follow-ups) keeps all five follow-ups on schedule. Address R-19 before carrying legacy records forward, R-05 and R-20 before relying on newly interpreted offers, R-17 and R-25 at maintenance of those paths. Keep [distribution holds](audit/regional/publication.md#source-and-rights-review), [review dates](audit/national/editions.md#sources-and-dates) and [coverage proposals](audit/national/editions.md#proposed-minimum-for-owner-agreement). Recheck before 5 January 2027 UTC or earlier on change and renew or remove strategy reviews before 1 February. Measure human review separately at a reset.

## Verification

Clean `08b1e89` passed 1,803 tests. On `9590849` plus acceptance checks, Node 26.15.1 check and coverage passed 1,865, 99.54% lines and 96.88% branches. Readability clean. [Acceptance evidence](audit/national/annual.md#acceptance-review) records the eight seeded zones, all 120 directed comparisons, browser parity, offline pins, reset, isolation and private replays. Ledger-to-worker totals, eligibility and exact pin mapping meet at the [static catalogue](test/integration/home/annual.test.ts). The [browser harness](test/australia.mjs) checks message and request boundaries. Pricing, allocation, calendar, timeline and financial decisions have focused tests.

Both private national builds and [all 18 network measures](audit/national/editions.md#regional-measures) matched. Twelve actions in nine files, zero complete seasonal pairs and zero annual amounts. Historical evidence stays separate. No live renewal, physical phone or hosted performance test, frontend work, deployment or push.

The [audit guide](audit/README.md) separates historical evidence. [Architecture](ARCHITECTURE.md) traces the national worker.

**Editor fix from `caa90ac`** · The [root TypeScript project](tsconfig.json) includes tests so Node assertions narrow held and indicative results correctly. Both compiler projects retain the same options and file lists. TypeScript 7.1.2 reproduced the crossover diagnostics before the fix and reported no errors or warnings across all 365 tracked TypeScript files afterwards. Node 26 check and coverage passed all 1,865 tests. No calculation changes.

**Documentation pass from `c2f88cb`** · No implementation changes or private replays.

1. Separated national requests and held results from the pilot and regional-5. Both pilot snippets, 1,268 focused Node 26 tests and repository links passed.

2. Separated owner choices from the four journeys and mapped all 34 scenario calls. Node 26 test:plan-comparison and test:prototype passed with local Chromium. The hypothetical credit changed the solar-only choice and preserved the winter reversal. A concurrent package.json edit is outside this assignment.

## Next steps

**Documentation consolidation only. Stop before [P12b](ROADMAP.md#p12b-production-frontend).** A contributor should be able to trace why a household would change a charging routine, why a saving is withheld and which test protects that decision. Make the current national path easy to find without losing the evidence behind earlier behaviour.

### Start here

Start with [the check matrix](TESTING.md#running-the-checks) and [the operator guide](review/README.md). Keep the [architecture walkthrough](ARCHITECTURE.md#trace-a-comparison) as the style reference and follow [document ownership](AGENTS.md#where-to-read-and-what-to-maintain).

### Remaining milestones

3. **How do I verify a change?** Keep [TESTING.md](TESTING.md#running-the-checks) as the index of required checks by change. Group specialist archive, phone, isolation and recovery instructions by purpose. Check commands against [package scripts](package.json), [CI](.github/workflows/check.yml) and actual entry points. In [review](review/README.md), share collection steps once and keep approval, evidence and rollback instructions specific to each store. A fresh checkout must show what runs offline, what requires private inputs and which operator verifies each format. Preserve the national `update.ts` and historical `publish.ts` distinction.
4. **What ships, what was decided and what remains?** Keep [README](README.md) focused on purpose, setup, current status and one reproducible first comparison. Route detailed benchmarks and dispatch examples to their existing guides. Condense completed [roadmap](ROADMAP.md#completed-work) phases into linked outcomes, preserving acceptance references and all unfinished criteria. In [decisions](DECISIONS.md), retain owner commitments, rationale, superseded choices and their replacements. Check the remaining module and component guides for overlap as you follow links. Keep distinct worked calculations and independent evidence intact.
5. **Read it as a new contributor.** Start at README and trace an export-limit reversal, an unpriced timer, a saved plan after failed refresh and a changed offer awaiting review. Check the path from question to code, test and remaining uncertainty in each case. Report the before and after size, material moves, unresolved conflicts and checks actually run. Replace this temporary plan with the next P12b handover using `git show c1bec70:PROGRESS.md` for the original assignment. Update its links and retain the [four journeys](test/plan-comparison.md#four-household-acceptance-cases), [frontend findings](audit/findings.md#remaining-work-for-p12b), release holds, remediation schedule and [private dependencies](TESTING.md#private-replays). Stop there.

### Verification and limits

At each milestone check claims against code and test expectations, resolve repository-wide local Markdown links and anchors, search for obsolete paths, run `git diff --check` and review the whole change. Follow [documentation checks](TESTING.md#running-the-checks). Exercise revised portable examples with Node 26 via `mise exec --`. Record skipped checks separately from earlier results. Update this checkpoint and commit each milestone locally before continuing.

Keep edits to documentation. Treat the consolidated audit and architecture as references, repairing links where necessary. Preserve [open findings](audit/findings.md), source identities, review dates, original study populations and both [yearly cost decisions](DECISIONS.md#approximate-yearly-costs). Leave code, executable tests, CI, generated files, reviewer prompt and schema, prototype assets and private archives untouched. Preserve any anchors these files reference. No archive is required for this pass. Do not collect, approve, publish, change owner commitments or phase scope, implement P12b, deploy or push.

> Complete the remaining documentation milestones in PROGRESS.md. Verify and commit each with its checkpoint. Restore the P12b handover and stop before implementation. No deployment or push.
