# Enket checkpoint · 29 December 2026

**In progress · [P11f · Representative Australian tests](ROADMAP.md#p11f-representative-australian-tests).** P11e passed locally. Enket is not production-ready. The [national plan](ROADMAP.md#phases-and-completion-criteria) adds three steps before the website. Test representative Australian households, remove pilot assumptions from the comparison engine and prove we can keep the catalogue current.

## Current implementation

There is **no server processing household data**. Enket has two main parts.

| Part | What works today | What is still missing |
| --- | --- | --- |
| [Private catalogue tools](ARCHITECTURE.md#from-evidence-to-catalogue) | Collect offers, preserve original evidence, review corrections and build verified files. Rehearse a release or rollback locally. | A repeatable new national edition independent of the historical sample, sustainable review effort and clearance to distribute. |
| [Comparison engine](ARCHITECTURE.md#household-comparison) | Find the local network, compare supported actions and some costs, explain missing amounts and recalculate offline after loading a verified file. | One set of rules for all regions, editable site limits, reliable switching advice and a visible result for every useful option. |

The current page is a separate design exercise. Freeze it. Build the [production website](ROADMAP.md#p12-build-the-website) on the national engine and retire the duplicate implementation with replacement checks. Earlier studies remain historical evidence. Select new cases by household decision, independently of the products used in those studies.

### What the evidence supports

- [December sample](audit/p11c.md#regional-measures) · 17 routes across 16 networks in eight jurisdictions. Only 13 of 2,221 feed postcodes plus three supplementary localities. Of 109 reviewed revisions, 107 supported an example for the exercise. For a home with both systems, ten had both seasonal net costs and four had yearly estimates, all in Adelaide. These counts cannot establish population coverage.
- [Pre-website review](audit/pre-p12.md) · On 16 routes useful results fell outside the ranked list. The engine cannot accept a zero export limit even though it can reverse a choice. Disputed enrolment, mandatory control, saved examples and stalled updates need explicit tests. These findings remain open.
- [Release status](audit/p11d.md#source-and-rights-review) · All four candidates held. No real activation, public deployment or scheduled jobs. The pinned edition becomes stale on 5 January 2027 UTC. Its strategy examples expire on 1 February UTC. Recheck [current evidence and deadlines](audit/pre-p12.md#coverage-and-release-readiness) before reuse.

### Verification

[P11e at `a215f07`](audit/p11e.md#acceptance-review) tested the local worker on desktop and both screens of a Galaxy Z Fold8. [Review recorded in `9bec60c`](audit/pre-p12.md#verification-and-limits) covered 1,405 Node tests, eight host time zones, Chromium and private replays at that implementation. These checks did not establish national pricing accuracy, hosting or usability. This planning update changes documentation only.

## Next steps

**Complete P11f only.** Can an Australian household tell when a tariff would help, when a condition rules it out and when the evidence is insufficient?

1. The [P11f draw](audit/p11f.md#frozen-design) from c410188 is frozen before comparisons. Node 26.15.1 npm run check passed (1,405 tests). Replayed 10,845 listings, drew 41 and reserved five other endpoints. Fresh v3 bytes in ignored .enket/p11f/. The [private screen](audit/p11f.md#independent-source-checks) after 54748fc matched 41 details, 20 import components, four holds and five manual examples. Zero exact feed matches in the join. All historical private replays, staging and static-national passed, plus npm run check (1,405 tests). Check the manual source caveats. After 204e55b the [portable journeys](audit/p11f.md#portable-comparisons) passed 86 shared Node and worker scenarios, including all 64 first visits. npm run check (1,491 tests), test:browser and test:coverage passed. Next measure open defects separately, exercise replacement and calendar boundaries and prove the oracle catches a wrong answer. Leave the validation terms sealed.
2. Build independent worked expectations and portable tests for the four ownership journeys, local boundaries, tariff structures, refusal, physical limits and missing evidence. Check real revisions against current primary sources privately. Report uncovered situations and discrepancies separately from passing cases.
3. Run the [required checks](TESTING.md#running-the-checks), browser comparisons and [available private replays](TESTING.md#private-replays). Historical inputs are in `audit/raw/discovery/`, `.enket/p8a3/`, `.enket/p10-workload/` and `.enket/p11c/`. Keep captures private and record skipped checks. Review every P11f exit criterion and commit each milestone with its handover.

Stop before P11g. No production rule changes, prototype development, website implementation, settlement expansion, real approvals, publication, scheduling or push.

> Complete Enket P11f. Read AGENTS.md and PROGRESS.md. Build the representative Australian acceptance suite, document independent expectations and measure current gaps against the P11f roadmap. Verify and commit each milestone locally. Follow the exclusions in Next steps and stop before P11g.
