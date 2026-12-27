# P9 architecture review brief

**Start in a fresh chat after EVMax is complete and committed, before expanding the SA comparison.** The decision is whether to change the structure of the code before adding more offers. A recommendation to keep the current design is a valid outcome.

## Why review here?

[P8b](p8b.md) proposed an architecture based on the prototype. With EVMax, the [13 historical Adelaide windows](sapn/coverage.md) should exercise daily and weekend charging, fixed and local clocks, seasonal sale decisions, and partial results alongside recurring comparisons. Check that checkpoint against the repository. The [larger SA study](sapn/study.md) has 90 window records among 624 in date. The samples overlap and their counts must stay separate.

**How much work would it take to add a seventh offer with a familiar daily window?** Commit `aeb7984` added six daily offers across 24 files. Of 741 added lines, 287 were under `src/`, 347 were tests and fixtures, 77 were audit code and 30 were documentation. Inspect the diff to distinguish one-time work, necessary evidence checks and changes that would recur for each offer. Line counts alone cannot answer that question.

## First investigation

Trace a battery-only household's 3.9 kWh winter refill from the [private projection](../src/ingest/daily.ts) through the [catalogue](../src/home/catalogue.ts), [dated examples](../src/home/dated.ts) and [comparison](../src/home/compare.ts) to its [portable tests](../test/integration/home/daily.test.ts). Identify what would change for another revision with familiar terms. Contrast that with EVMax's January and June sale decision, which introduces a different household question. Check the conclusions against a recurring comparison and the [Free 4 correction](p8b.md#proposed-correction-boundary).

| Area | Questions for the reviewer |
| --- | --- |
| Retailer rules and catalogue | Which differences could be expressed as validated data? Which need new behaviour or narrow exceptions? How would a refresh preserve revision scope and corrections? |
| Responsibilities | Where do source interpretation, calculations, assumptions and presentation belong? Which duplicated decisions across ingestion, audits and the engine can drift? Which independent checks catch mistakes? |
| Partial results | Can a caller explain a missing window, an exhausted tier and an unknown allowance consistently? Can it distinguish a conditional sale from proposed dispatch and keep unsupported costs out of picks? |
| Tests and maintenance | Could a new engineer or fresh AI session locate a rule, change it safely and verify the household outcome? What can be deleted, consolidated or retired without losing independent expectations? |
| Nationwide operation | How would catalogue size, worker code, memory and comparison time change across more networks? Use the [performance baseline](../README.md#performance-baseline) and [national inventory](discovery/national-counts.md). Label estimates and unknowns. |

## Expected handover

Write the review in `audit/p9-review.md`. Lead with whether to refactor before expansion. Rank findings by household impact and cost of delay. Cite specific files, functions and tests. Compare keeping the current design with the smallest useful changes, including trade-offs, migration risks and what evidence would change the recommendation.

Preserve [local, offline comparison](../ROADMAP.md#privacy-and-transparency), the [four journeys](../test/plan-comparison.md), exact offer conditions, separate permissions and Node/worker parity. Record checks actually run and any unavailable private evidence. Keep raw material private.

Stop after the assessment and handover. Schedule justified changes as a separate milestone with behaviour-preserving tests, then resume P9 coverage. Revisit publication and national scale before P11, and the frontend's use of the comparison API before P12.

## Prompt for the next chat

> Review Enket P9 architecture and code quality after EVMax. Follow AGENTS.md and audit/p9-review-brief.md. Start by tracing the 3.9 kWh winter refill, then compare the work needed for another familiar offer with EVMax's sale decision. Challenge P8b's assumptions and recommend what to keep, simplify or retire before expanding SA coverage. Write and commit the review and handover only. Leave implementation for a separate milestone.
