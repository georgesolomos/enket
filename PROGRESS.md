# Enket · current work

**Review the [comparison design](design/eucalyptus.md#comparison-layout) before building the [website](ROADMAP.md#p12-build-the-website).** The first production UI is retired. The working interface is the [Svelte component showcase](site/README.md). There is no production build or full-page test suite at present.

After [setup](README.md#setup-and-checks), run `mise exec -- npm run storybook` and open [Quick filters](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters). The [connected example](showcase/Comparison.svelte) recalculates fictional plans locally. It still shows the earlier layout. Use the [Adelaide prototype](design/README.md#historical-prototype) to compare interactions. Keep both out of production.

## What changed

The cleanup after `6d7708f` removed the first TypeScript page, its build, preview, CI steps and page-specific tests. That revision contains the last complete page for historical comparison. General comparison search and the standalone sort menu were removed from Storybook. [Current-plan lookup](site/ui/PlanLookup.svelte), manual rates, full settings controls, [file compatibility](site/files.ts) and [national worker](src/national/worker.ts) remain. No pricing rules changed.

Node 26 checks and coverage passed 1,965 tests with 99.57% lines and 96.67% branches under `src/`. Chromium matched Node for 97 Australian journeys and 81 annual estimates. All 376 remaining desktop and phone Storybook checks passed. Compared the filters with the Adelaide reference at 1280 and 390 px. Checked local documentation links and all linked Storybook examples. These results cover components, file handling and worker behaviour separately. The [four end-to-end journeys](test/plan-comparison.md#four-household-acceptance-cases) need fresh verification in the replacement site. No physical phone, screen reader, hosted CI, private replay or deployment.

The [reviewed sample](audit/national/editions.md#regional-measures) has no supported annual estimates. Preserve the [distribution hold](audit/regional/publication.md#source-and-rights-review), [review deadlines](audit/national/editions.md#sources-and-dates) and [remediation triggers](audit/findings.md#remediation-review-follow-ups). Recheck by 5 January 2027 UTC or earlier on change. Renew or remove reviewed examples before 1 February 2027 UTC.

## Next steps

Review how a household compares summer, winter and annual choices while seeing the timelines change. Use the [existing components](site/ui/), [review checks](design/eucalyptus.md#comparison-review-checks) and the same Adelaide home on desktop and phone. Start with the cheapest annual total and show how the current plan fits in the order. The [worker](src/national/compare.ts) currently pins it first. Preserve its exact identity and differences outside filters. Keep the actual sliders and ranges. Do not treat simplified mockup inputs as design changes. No private data is needed.

> Read AGENTS.md and PROGRESS.md. Show the proposed Enket comparison using the existing components and the agreed design. Check sorting and filter feedback on desktop and phone. Stop for owner review before implementation. After approval, verify and commit agreed changes locally. Keep tariff changes, deployment and publication separate.
