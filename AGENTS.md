# Working on Enket

Enket helps Australian solar and battery households decide which electricity plans suit them. Start with what the household can use, what it values and what could change its choice. Free charging, premium feed-in periods, winter resilience, control and effort matter even when a bill cannot be calculated.

## AI-first development

The repository is Enket's long-term memory. Prefer a fresh chat at major phase boundaries and compact within a phase as needed. Use a fresh perspective for architectural reviews. Check earlier assumptions against the product goal and current evidence, and explain any change in recommendation.

## Resuming a session

1. Read the opening of [PROGRESS.md](PROGRESS.md) and its [next steps](PROGRESS.md#next-steps) for the current checkpoint and first task. Check `git status --short --untracked-files=all` and `git log -3 --oneline`. A checkpoint can include work awaiting a commit. Preserve it.
2. Read [ROADMAP.md](ROADMAP.md) for the product direction, phase outcomes and reasons behind the order. The important transition is **P7g → P8a**. After the export rehearsal, design the household comparison before adding more retailer-specific calculations.
3. Follow the relevant links in the [code map](PROGRESS.md#code-map-and-invariants). The [README](README.md) covers setup. Earlier audit documents record observations at the time of capture.

## Engineering context

- The owner is a senior engineer using AI throughout development. Explain each milestone in terms of a decision it improves for a household. Flag assumptions, trade-offs and remaining uncertainty. Quality takes priority over speed.
- Keep household data local. Keep raw retailer responses and review material private. Separate published facts, physical limits, owner consent, contractual permissions and calculated results. Missing information must never silently become a zero price, an unlimited allowance or permission.
- Use Node 26 via `mise exec --`, native ESM TypeScript and the locked dependencies. Run `mise exec -- npm run typecheck` and `mise exec -- npm test` for code changes. See [offline commands](PROGRESS.md#offline-commands) for worker parity, examples and archive checks.
- A fresh checkout lacks `.enket/` and `audit/raw/`. Use portable fixtures, distinguish checks actually run from earlier results and keep historical replays separate from live collection.

## Handing over

At a major milestone or when the owner requests a handover, leave enough context for someone with only the repository to continue.

1. Update `PROGRESS.md` with completed and unfinished work, verification results, skipped checks, outstanding issues and the exact next task. Include relevant paths, functions, commands and any dependency on private files. Flag work still awaiting a commit.
2. Preserve decisions and their rationale, especially owner preferences, trade-offs and edge cases that the code alone cannot explain. Update `ROADMAP.md` when scope or priorities change and `AGENTS.md` when working practices change.
3. Check the handover against the working tree. End with a short, copyable prompt for the next chat naming the phase and first action. For a handover-only request, stop before starting further implementation.
