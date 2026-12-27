# Working on Enket

Enket helps Australian battery owners find electricity plans that make their battery more useful. Start with what a household could do on each plan, what it values and what could change its choice. Free charging, premium feed-in periods, winter resilience, control and effort matter even when a bill cannot be calculated.

## Privacy and transparency

Follow the [product commitment](ROADMAP.md#privacy-and-transparency). Keep Enket open source and deployable as a static site. Run every household calculation in the browser without an account or application backend. Keep catalogue collection and publishing independent of visits. Preserve offline recalculation after the app and public data load.

Resolve postcodes locally. Keep household data out of network requests, URLs, analytics, logs and error reports. Make assumptions and calculations inspectable through code, explanations and portable tests. If a feature would require a service, explain the benefit, privacy impact and operating cost, and keep it optional.

## AI-first development

The repository is Enket's long-term memory. Prefer a fresh chat at major phase boundaries and compact within a phase as needed. Use a fresh perspective for architectural reviews. Check earlier assumptions against the product goal and current evidence, and explain any change in recommendation.

## Resuming a session

1. Read the opening of [PROGRESS.md](PROGRESS.md) and its [next steps](PROGRESS.md#next-steps) for the current checkpoint and first task. Check `git status --short --untracked-files=all` and `git log -3 --oneline`. A checkpoint can include work awaiting a commit. Preserve it.
2. Read [ROADMAP.md](ROADMAP.md) for product decisions and phase outcomes. Follow the [P9 delivery order](ROADMAP.md#p9-delivery-order) and preserve the [four worked journeys](design/README.md#p8a3d-worked-journeys). SA is the development pilot for a nationwide beta. Leave external feedback until the owner has a polished version to share. Keep retailer-specific pricing work paused unless a concrete household decision needs it.
3. Follow the relevant links in the [code map](PROGRESS.md#code-map-and-invariants). The [README](README.md) covers setup. Earlier audit documents record observations at the time of capture.

## Engineering context

- The owner is a senior engineer using AI throughout development. Explain each milestone in terms of a decision it improves for a household. Flag assumptions, trade-offs and remaining uncertainty. Quality takes priority over speed.
- For each new revision, identify the household question, what the engine can already answer and what evidence is missing. Prefer reviewed data and independent expectations for familiar terms. Explain any new calculation with a case that changes the household's choice. Keep behaviour-preserving refactors separate from adding offers or changing rules.
- Keep [13/71 discovery](audit/sapn/coverage.md) and the [90/624 SA study](audit/sapn/study.md) separate. Count each revision once per population. Distinguish recurring comparisons, dated examples and audit-only findings. Record evidence review effort separately from engineering changes. Preserve independent checks when retiring duplicate logic.
- Prioritise a useful first comparison. Require only postcode and whether the home has solar and a battery. Use 10 kW solar and 32 kWh usable battery capacity for examples where both are present. Keep sizes, current plan and historical data optional. Test the first visit without relying on the owner's setup.
- Keep uncertain offers visible. Use labelled indicative estimates when there is a defensible assumption. Show what could change the result. Withhold unsupported amounts and retain the useful parts of the comparison. Never treat a preset or a scenario as consent, eligibility or permission.
- Keep household data local. Keep raw retailer responses and review material private. Separate published facts, physical limits, owner consent, contractual permissions and calculated results. Missing information must never silently become a zero price, an unlimited allowance or permission.
- Treat API fields as evidence that can be incomplete or wrong. For a discrepancy that changes a household decision, check current primary sources. Verify the exact offer class, network, revision and applicable dates before applying a regulated rule. A similar name, standing status or matching hours alone cannot establish coverage. Respect verified retailer benefits above a regulatory minimum. Preserve the original fields, provenance, review date, decision and tests. Resolve only the supported fact. See the [Solar Sharer example](audit/sapn/study.md#regulated-solar-sharer-evidence).
- Use Node 26 via `mise exec --`, native ESM TypeScript and the locked dependencies. Run `mise exec -- npm run check` for code changes. It includes Prettier, Oxlint, both strict TypeScript projects, `npm test` and the portable Free 4 probe. Check [worker parity](README.md#setup-and-checks) for shared engine changes. For changes to the plan comparison page, also run `mise exec -- npm run test:plan-comparison` and check the visible journey on desktop and mobile. Keep the isolated correction experiment separate. See [offline commands](PROGRESS.md#offline-commands) for examples and archive checks.
- A fresh checkout lacks `.enket/` and `audit/raw/`. Use portable fixtures, distinguish checks actually run from earlier results and keep historical replays separate from live collection.
- Keep `design/` as a working reference for household decisions and interaction design. Build the production UI separately against the shared comparison API in P12. Keep prototype pricing, curation and DOM dependencies out of production.
- Follow [TESTING.md](TESTING.md) when writing or reviewing tests. Protect observable behaviour with independent expectations. Review uncovered branches by risk and avoid tests written solely to increase coverage. Run `mise exec -- npm run test:coverage` when changing source or tests. The aggregate minimum is 90% each for lines and branches. Preserve the prototype regression checks through the migration. Build isolated Playwright Test specs alongside the production UI in P12. Use only portable data in screenshots, reports and traces.

## Committing completed work

At the end of each completed phase or self-contained milestone, run the relevant checks, review the diff and commit the work to local Git without waiting for a separate request. Include any handover updates in the same commit. Leave unrelated changes and private files out of the commit.

Use a short imperative subject, a blank line and a few concise bullet points covering the outcome, key decisions and verification. In the final reply, include the short commit hash and message. If a commit is blocked, explain why and identify what remains uncommitted. Push only when the owner asks.

## Handing over

At a major milestone or when the owner requests a handover, leave enough context for someone with only the repository to continue.

1. Update `PROGRESS.md` with completed and unfinished work, verification results, skipped checks, outstanding issues and the exact next task. Include relevant paths, functions, commands and any dependency on private files. Flag only work that will remain uncommitted after handover. Replace superseded checkpoint text. Keep detailed evidence and worked cases in the relevant audit or module guide, link them from the checkpoint and leave older run logs in Git history.
2. Preserve decisions and their rationale, especially owner preferences, trade-offs and edge cases that the code alone cannot explain. Update `ROADMAP.md` when scope or priorities change and `AGENTS.md` when working practices change.
3. Check the handover against the working tree. End with a short, copyable prompt for the next chat naming the phase and first action. For a handover-only request, stop before starting further implementation.
