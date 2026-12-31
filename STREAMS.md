# Archived parallel work towards the public beta

**Integrated locally on 31 December 2026.** The assignments and prompts below are historical. For current work, start with [Next steps](PROGRESS.md#next-steps). See [combined verification](PROGRESS.md#combined-verification) and [preserved checkpoints](PROGRESS.md#parallel-checkpoints) for the results of the original briefs from `3a3674f`.

Run three independent assignments from the same planning commit. The [roadmap](ROADMAP.md#phases-and-completion-criteria) defines acceptance. The [rollout decision](DECISIONS.md#regional-evidence-and-rollout) is one public beta, shared with friends and coworkers first. The local preview stays fictional. These assignments stop before public release.

## Start the agents

Open one chat in each sibling worktree and use its prompt below. Check the branch and working directory with `git status --short --branch` and `git rev-parse --show-toplevel`. The original checkout stays on `main` for integration. Use `git worktree list` to find the local paths.

| Worktree | Branch | First result | Handoff |
| --- | --- | --- | --- |
| `../enket-frontend` | `codex/frontend` | A delayed network choice cannot silently compare the wrong supply | [A](#a-frontend) to local household observation |
| `../enket-catalogue` | `codex/catalogue` | Dated evidence of which offers and routes need review | [B](#b-catalogue) to national coverage expansion |
| `../enket-operations` | `codex/operations` | A repeatable local release rehearsal and a list of outstanding decisions | [C](#c-release-readiness) to hosted verification |

Read [AGENTS.md](AGENTS.md) and [PROGRESS.md](PROGRESS.md) first. A named stream takes precedence over the default P12c prompt. Keep each branch on its own assignment. Use Node 26 via `mise exec --`, independent locked installs, and the [affected checks](TESTING.md#running-the-checks). Only A runs live previews on ports 4174 and 6006. Keep generated files, test results, and temporary stores local to each worktree.

Commit each verified milestone locally with its handover. Replace only your stream’s checkpoint in PROGRESS.md. Include the baseline, observed results, tests run or skipped, remaining uncertainty, and next action. Report the commit IDs and any cross-stream issue. Leave shared priorities, owner decisions, root configuration, and **Next steps** to the integrator. If a change crosses ownership, document the failing example for its owner and continue independent work.

No agent may publish, sign a real decision, change a live pointer, provision hosting, contact people, push, or deploy. Keep raw material and detailed reviews private. No agent may count a synthetic case or historical replay as fresh evidence.

## A. Frontend

**Can I choose the right network and understand what to do with my battery?** Own `site/`, `showcase/`, `design/eucalyptus.md`, the UI suites under `test/site/` and `test/showcase/`, and their synthetic fixtures and helpers. Preserve the existing worker interface. Keep all nine [P12c milestones](ROADMAP.md#p12c-correct-the-frontend) together because they share request state, rate presentation, and end-to-end journeys.

Start with [the 2113 failure](audit/20261231-frontend-triage.md#current-preview). Use the [triage](audit/20261231-frontend-triage.md) to turn the temporary probes into tests. Complete P12c acceptance on the fictional build, including the four homes offline. Report any worker discrepancy with a minimal fictional case. Stop before observation or real plan work.

> Work in codex/frontend. Read AGENTS.md, PROGRESS.md, and STREAMS.md. Complete stream A only, from the delayed 2113 regression through all nine P12c milestones and final local acceptance. Follow the shared boundaries and verification rules. Update only the frontend checkpoint in PROGRESS.md, verify and commit each milestone locally, and stop before household observation or release.

## B. Catalogue

**Which offers can a household actually use, and what still needs confirmation?** Own collection and interpretation in `src/ingest/snapshot.ts`, `src/ingest/source.ts`, `src/interpret/`, their tests, and new dated evidence summaries under `audit/national/`. Preserve historical reports and independent expectations. C owns edition staging. Neither stream changes dispatch or pricing.

1. **Establish the baseline and prioritise the deadline.** Follow [sources and dates](audit/national/editions.md#sources-and-dates). Before 5 January 2027 UTC, or immediately if overdue, check the 76 listing endpoints, selected feed details, disputed SA terms, manual WA and NT sources, and changed routes. Separate live observations from [historical replays](TESTING.md#private-replays). In particular, `audit/discovery/current.mjs` replays December files. It makes no live requests. Record failures and outstanding checks without renewing dates. Keep the 29 January pass and 1 February expiry visible.
2. **Protect the evidence.** Follow the [defect triggers](audit/findings.md#remediation-review-follow-ups). Reproduce and fix R-19 before carrying legacy records forward. Address R-05 and R-20 before relying on newly interpreted participation or import terms. Commit fixes and evidence changes separately. Keep unresolved offers visible and unsupported amounts withheld.
3. **Report gaps.** Produce a dated, shareable summary for each network with the [separate measures](audit/national/editions.md#regional-measures), changed household decisions, missing evidence, and the next review date. Prioritise gaps against the [proposed minimums](audit/national/editions.md#proposed-minimum-for-owner-agreement). Flag proposals awaiting agreement. Pass C the source categories and intended uses requiring clearance. Stop before expanding the published selection or changing pins.

**Private inputs.** Only B uses the original checkout’s `audit/raw/` and historical `.enket/` inputs, read-only. Fresh worktrees omit both. For replays with relative paths, use isolated local copies of only the [required inputs](TESTING.md#p11f-private-draw) in ignored paths. Keep originals intact. Use a fresh private collector store under B’s `.enket/` and one writer. [ENKET_HOME](review/README.md#monthly-catalogue-pass) affects the collector only. Limit requests to the source review. A blanket [detail refresh](review/README.md#cache-and-replay) can issue thousands of requests. If live access or archives are missing, complete portable fixes, identify the exact checks outstanding, and retain the hold.

**Verify** the [ingestion and interpretation cases](audit/findings.md#verification), normal checks, coverage, and relevant private replays. Compare the historical results independently. Record human review time separately from collection and engineering.

> Work in codex/catalogue. Read AGENTS.md, PROGRESS.md, and STREAMS.md. Complete stream B only. Start with the dated national source recheck, use an isolated private store, fix R-19, R-05, and R-20 at their stated boundaries, and report coverage gaps. Keep live checks distinct from archive replays. Update only the catalogue checkpoint in PROGRESS.md, verify and commit each milestone locally, and stop before activation, approval, or distribution.

## C. Release readiness

**Can a household still compare safely if a catalogue update fails?** Own `src/ingest/edition.ts`, its tests, the [operator procedure](review/README.md#national-edition-pass), and a new release readiness report under `review/`. Use disposable synthetic stores and test authority only. No original archives or production credentials are needed.

1. **Rehearse rejection and recovery.** Reproduce [R-17](audit/findings.md#at-the-next-maintenance-pass-on-each-path) and fix rejected editions leaving objects behind. Test empty and populated stores. Preserve independent validation on reopen. Repeat the [national update](TESTING.md#national-updates) and [recovery](TESTING.md#worker-recovery) checks. Verify deterministic builds, expiry, incompatible updates, and rollback without resurrecting a withdrawal.
2. **Prepare the public release checklist.** Map [P13 requirements](ROADMAP.md#p13-harden-and-run-a-public-beta) to local evidence, proposed measurements, owner decisions, and tests that need a host or device. Include cache order, old clients, privacy, offline use, first comparison, lower-powered phones, alerts, and rollback. Compare viable static hosting options without provisioning. Keep [local measurements](TESTING.md#local-benchmarks) separate from hosted results. Run timings on an idle machine.
3. **Inventory distribution holds.** Start with the [rights register](audit/regional/publication.md#source-and-rights-review). Identify required evidence for locality data, adapted files, offline copies, and attribution. Use B’s summary when available. Mark unverified uses as held. Report questions for the owner, including review effort, cadence, and signing responsibilities. No clearance follows from a successful rehearsal.

> Work in codex/operations. Read AGENTS.md, PROGRESS.md, and STREAMS.md. Complete stream C only. Reproduce R-17, verify local release and recovery using synthetic data, and prepare the hosting, rights, and public release checklist. Update only the release readiness checkpoint in PROGRESS.md, verify and commit each milestone locally, and stop before any real approval, external contact, provisioning, or deployment.

## Integration

Use the original checkout. Review each branch’s commits, diff, checks, and outstanding work against its starting revision. Check tracked files for accidental private data before merging. Prefer B, C, then A so the collector and staging checks run together before final website verification. A delayed source check need not block independent fixes. Never overwrite another checkpoint, discard a worktree containing private inputs, or treat a partial pass as complete.

After integration, run the combined [check matrix](TESTING.md#running-the-checks), including `check`, `test:coverage`, `test:browser`, `test:site`, `build:storybook`, and the full Playwright component suite. Repeat affected private replays and confirm the release contains no fixtures or private inputs. Reconcile findings and update [Next steps](PROGRESS.md#next-steps). Keep R-25 for its [seasonal maintenance trigger](audit/findings.md#at-the-next-maintenance-pass-on-each-path).

The next decisions are separate. A enables owner-arranged observation. B guides coverage expansion and independent validation. C informs hosting and rights decisions. All three feed [public beta readiness](ROADMAP.md#p13-harden-and-run-a-public-beta). None authorises release.
