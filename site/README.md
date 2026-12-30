# Enket interface

[Open the comparison in Storybook](../design/eucalyptus.md#component-showcase) · [UI plan](../design/eucalyptus.md#comparison-layout) · [Household journeys](../test/plan-comparison.md#four-household-acceptance-cases)

The reusable [Svelte components](ui/) are the active interface. [Comparison.svelte](../showcase/Comparison.svelte) combines them for review with fictional plans. The old TypeScript page and its development server were retired after `6d7708f`. There is no production entry point or deployment bundle.

[Start with a blank home](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Use **5000** and either answer for each ownership question. [Change home](../design/eucalyptus.md#first-visit) lets you revise the same comparison. Try **2113** or **6725** for [network and town confirmation](../design/eucalyptus.md#network-and-town-confirmation). Compare **0872** and **2648** for [coverage gaps](../design/eucalyptus.md#coverage-panel).

[Compare without a current plan](http://127.0.0.1:6006/?path=/story/plan-comparison--without-current-plan) or [start with Base](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters). Change a heading to reorder matching rows. Open a pick to inspect the exact plan and check the timer before changing a routine.

## What stays local

- [Model types](model.ts) follow the national worker response. [Formatting](format.ts) preserves the difference between a missing price, zero and a sub-cent amount.
- [Editable examples](../showcase/savings.ts) compare the same household against an in-memory catalogue. [The worker](../src/national/worker.ts) remains the production calculation boundary. Keep examples, prototype data and Storybook out of the future build.
- [Recovery](../design/eucalyptus.md#update-recovery) uses one [in-memory session](../showcase/visits.ts) per landing story. The [notice](ui/CatalogueNotice.svelte) and the editable comparison use the same verified edition at a fixed example time. Only a matching result allows offline comparison.
- [Local files](files.ts) retain the validated profile and result formats. Both store a query, units and optional network choice. Results include the snapshot and estimates by exact version. Restore validates at most 1 MiB of UTF-8 JSON, upgrades version 1 rates and discards saved estimates and retired results search text. The lookup and exact current key remain independent of the table filters. Recalculate against trusted offers. See [file checks](../test/site/files.test.ts). The component examples have no file controls.
