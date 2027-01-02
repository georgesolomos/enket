# Repository review before full-market work

**31 December 2026 · Baseline `99563b4`.** The [private website](national/private.md) compares real plans locally. The immediate risks are how to represent the whole market, how to repeat the selection, and what happens as evidence ages. The findings below describe that revision. See the [subsequent tidy](#small-tidy) for completed changes. The launch issues remain open.

## Launch issues

### Catalogue scale

**Could a household lose alternatives because a network file is too large?** The current [revision](../src/national/terms.ts#L19) repeats terms for each postcode and distributor. The [region verifier](../src/national/regions.ts#L143) binds that scope to the source digest. Both [staging](../src/ingest/edition.ts#L42) and the [browser](../src/static.ts#L45) enforce a 4 MiB object limit. The largest object in the 44-revision preview was only 12,937 bytes.

In the saved [31 December pass](national/private.md#what-was-checked), 1,549 in-date Ausgrid listings mentioned 228 distinct postcodes. Counting each included postcode once per listing after exclusions gave 350,134 candidate combinations. If every combination became a row, the two 64-character fields `key` and `sha256` alone would occupy 44,817,152 bytes (42.74 MiB), before JSON syntax, rates, or conditions. These are candidate mentions before eligibility review. The calculation illustrates the cost of expanding the current representation. It does not establish a final file size or market coverage.

**Next check.** In [P13a](../ROADMAP.md#p13a-measure-the-whole-market), measure actual eligible rows, repeated terms, and rendered results. In P13b, test storing common terms once with explicit scopes. Preserve exact version identity, independent evidence checks, regional downloads, and offline edits. Check that a large network cannot silently lose offers. Keep the size guard.

### Repeatability and public labelling

- The [private loader](../test/site/private.ts) verifies a local selection and digest. The reusable [purchase mapper](../src/ingest/timed.ts) has a caller in the ignored private builder and tests in Git. The [private replay](national/private.mjs) needs the selection. A new checkout cannot reproduce the selection from listings with tracked code alone. Extract reusable mapping and reconciliation logic with unbranded tests during P13a–b. Keep real selections, raw detail, private reviews, and independent expectations separate. Retain the local evidence scripts until their replacements reproduce the decisions.
- The [page](../site/catalogue.ts) distinguishes a marked local private sample from fictional examples. The [national snapshot](../src/national/snapshot.ts) currently admits only `partial` coverage. Simply copying the static build and adding data would leave fictional labels. Define truthful public descriptions and attribution with the coverage evidence, including held results and recovery. Test all surfaces in P13d and P13f. Keep both existing preview modes.

### Dated timer examples

**Can a new customer see an applicable charging time?** The [worker comparison](../src/national/compare.ts#L62) computes the current timer and two fixed dates, 12 January and 12 June 2027. [LimitedOffer](../site/LimitedOffer.svelte#L17) displays only the latter two. An in-memory Node 26 probe used the [fictional listed timer](../test/fixtures/national.ts), a 1 July 2027 start, and a valid 12 July review for a battery-only household. The current result was indicative. Both examples were held for `revision`. The UI path was inspected in source. No real offer was changed or tested in this probe.

For [P13c](../ROADMAP.md#p13c-verify-prices-and-household-choices), protect that case, the opposite expiry boundary, and disputed hours. Show the applicable date or choose supported seasonal examples with clear holds. Do not shift regulatory dates or grant permission. The fixed [bill-editor week](../site/ui/household.ts) deliberately previews non-seasonal weekdays and is a different case.

## Cleanup candidates for owner review

| Candidate | Evidence and proposed handling |
| --- | --- |
| `limits` and `describePeriod` in [household.ts](../site/ui/household.ts) | No tracked caller found. [PeriodRows](../site/ui/PeriodRows.svelte) renders the controls and [HouseholdRateSummary](../site/ui/HouseholdRateSummary.svelte) formats rates in cents. The unused formatter still emits dollars per kWh. These are the only two removal candidates confirmed by this pass. If approved, remove the exports and definitions together, then run UI, coverage, site, and showcase checks. |
| [System settings](../site/ui/SystemSettings.svelte) and [reserve fallback](../site/ui/system.ts) | Both repeat the 32 kWh default defined by [exampleSizes](../site/model.ts#L12). They agree today. Consider sharing the UI constant and protecting blank sizes and resizing. Keep independent test expectations. No behaviour change needed for the diagnostic. |
| [Root introduction](../README.md#start-enket), [architecture](../ARCHITECTURE.md), and [worker guide](../src/national/README.md) | The frozen twelve correctly have no annual prices. These entry points omit the later private 44 and can give readers the wrong picture. The proposed two commands were [superseded](../DECISIONS.md#one-website). Preserve the separate study populations. The [UI entry point](../ARCHITECTURE.md#remaining-worker-dependencies) still describes wiring the worker as future work. |
| [Frontend decision](../DECISIONS.md#frontend-and-identity) and [audit index](README.md#choose-the-right-comparison) | The verification note predates built-site acceptance. The index lacks the private comparison. Annotate current status and link the new evidence while preserving the original decision and dated results. |
| [Release checklist](../review/release-readiness.md#household-acceptance) and [owner questions](../review/release-readiness.md#questions-for-the-owner) | The checklist still asks for minimum coverage and cites only the earlier selection. Align the current gates with [full-market scope](../ROADMAP.md#p13-harden-and-run-a-public-beta). Keep historical measurements scoped to their original builds. |
| Original stream briefs (`git show 3a3674f:STREAMS.md`) and [parallel checkpoints](findings.md#combined-verification) | The streams were integrated. The old prompts and branch handoffs duplicate earlier work and include obsolete next actions. Consider consolidating them into one historical record after preserving inbound links and evidence. The roadmap now groups P12 acceptance under completed work. |

## Retain for now

- **Pilot and historical releases.** [`src/engine.ts`](../src/engine.ts) still exposes pilot and historical regional APIs alongside scenario comparison and private files. [Historical publication](../src/ingest/publish.ts) and the [national operator](../src/ingest/update.ts) have distinct stores and tests. The current site uses [the national worker](../site/App.svelte#L27). Its only runtime dependency under `src/home/` in the module graph was [Solar Sharer](../src/home/solar-sharer.ts). Deleting the directory would break production and independent checks. Keep the known [historical seasonal issue](findings.md#at-the-next-maintenance-pass-on-each-path) scoped to that path.
- **Prototype and evidence.** [The historical page](../design/household.html#L743) loads both JavaScript companions. [Design review](../test/browser.md#comparison-review-checks) still uses it. The live site uses the local rooftop artwork. Keep historical analyses, source commitments, the 109, the frozen twelve, and the private 44 distinct.
- **Tests and tooling.** [Phone replay](../test/replays.md#physical-phone-replay) calls `checkDevice` from a documented command. [Storybook generation](../showcase/prepare.ts) supplies example exports consumed through generated files. Dynamic imports and re-exports also explain apparent orphan modules. No whole module was established as safe to delete.

## Review boundaries

Reviewed the tracked tree at the baseline (726 paths, including 68 Markdown files and 632 TypeScript, JavaScript, and Svelte files). Scanned paths, named exports, import references, and local documentation links. Followed likely candidates through UI consumers, package scripts, CI, generated examples, dynamic imports, test commands, and historical replay procedures. Inspected in-memory esbuild dependency graphs for the worker, builder, operator, and scenario entry point. Used the saved 76-endpoint pass at 11:57 UTC, with no new collection. The [comparison](../src/national/compare.test.ts), [timer](../src/national/timer.test.ts), [private loader](../test/site/private.test.ts), [scheduled offer](../test/site/scheduled.test.ts), and [bundle boundary](../test/integration/engine/boundary.test.ts) suites passed 61 tests. This is a targeted maintenance review. Static scans cannot establish whether external consumers call an exported API. No dependency upgrades or general dependency freshness audit were attempted.

## Small tidy

The review at `99563b4`
identified two unused UI exports. The follow-up removed `limits` and
`describePeriod` and shared the 32 kWh example. The 5000 settings
screenshots matched at 390 and 1434 px.
