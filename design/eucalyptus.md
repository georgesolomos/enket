# Eucalyptus

**Help someone decide what to do with their electricity today.** Green and gold recall Australia, gum leaves and sunlight. The interface should feel like a helpful conversation at home. A household can get a useful answer without learning how a tariff is modelled.

[Direction](../DECISIONS.md#frontend-and-identity) · [Type specimens](typography.md) · [Household interactions](README.md#first-visit) · [Examples to exercise](#component-showcase)

**Agreed** · Svelte, the Eucalyptus identity, [Nunito Sans](typography.md), a friendly household voice and a component showcase. **Working examples** · The colour values and component patterns below are a starting point for the redesign. The [current site](../site/README.md) still uses native TypeScript rendering and system fonts.

**Design reference** · Use the [original interactive comparison](README.md#historical-prototype) to review the first visit, compact rows, shared time axis, strategy changes and expanded details. Check the same tasks at phone width. The national preview is the calculation baseline. Call out intentional interaction changes during design review.

## What to show first

For a battery-only household with a 32 kWh example battery, the [winter example](../test/site/catalogue.ts) could read like this.

> **Charge at midday · 11:00–15:00 local time**
>
> Your home uses 18.8 kWh of the 24 kWh allowance. That leaves 5.2 kWh for the battery.
>
> **Check first** · Ask your retailer if the free hours cover battery charging.

Keep the action, time and condition together. Follow with the cost of a typical winter day and the effort involved. In this example, a second timer before dawn makes Timed cheaper. With only a midday timer, Steady costs less. Let the household change the routine where it can see both results. Expand **How we worked this out** for the assumptions, losses, tiers, source dates and exact plan version.

- Use everyday verbs such as **buy**, **charge**, **sell** and **keep**. Spell out specialist terms when someone first needs them. Ask one question at a time when location or access needs confirmation.
- Keep comparisons aligned. On a phone, pair each amount with its unit and period. Keep the condition that could invalidate an action in view even when details are closed.
- Preserve [all four homes](../test/plan-comparison.md#four-household-acceptance-cases). Omit battery controls without a battery and sales without solar. In limited-choice areas a useful time on the existing supply can be the whole answer.
- Distinguish a household preference from retailer permission. Keep the action conditional until its requirements are confirmed. Never make an offer look approved because a household selected it.

## Colour roles

Use named roles in components. Reserve raw values for the palette. When the Svelte work starts, put the values in one shared CSS file consumed by the site and showcase. Keep component-specific layout in the component. The tables are a design reference until that file exists.

| Role | Working value | Use |
| --- | --- | --- |
| Page / surface | `#F8F7EF` / `#FFFEFA` | Warm ivory behind the page, near-white for reading and comparison |
| Text / secondary text | `#123D38` / `#425C52` | Main copy, then supporting context and labels |
| Eucalyptus | `#0A5147` | Main action, selected controls and the leading routine. Use near-white text. |
| Sunlight | `#FFCC62` | Highlight time on eucalyptus or use dark text on a small gold surface. Keep it scarce. |
| Check text / background | `#80420A` / `#FFF0D5` | State a specific question the household can resolve. Include the word “Check”. |
| Error | `#982F26` | Invalid input or failed operation. Name the field and the recovery action. |

**Energy has a separate meaning.** Keep the same colour and verb across the timeline, legend and expanded explanation. Show times and quantities in text. Separate adjacent bands with space or a contrasting boundary. Include a text alternative for every chart. Never use green to declare a winner or red to mean a high price.

| Flow | Working colour on ivory | Written cue |
| --- | --- | --- |
| Grid purchase | Blue `#3268B2` | Buy from grid |
| Battery input | Violet `#7654B5` | Charge from grid or solar |
| Generation | Deep ochre `#885800` | Generate from solar |
| Export | Deep teal `#106C61` | Sell direct solar or stored solar |

The original ochre `#D99A18` and teal `#168477` give 2.28:1 and 4.25:1 on ivory. The darker variants above give 5.68:1 and 5.85:1. Gold on green gives 6.17:1, gold on ivory just 1.39:1. Use gold on ivory only as decoration. Check the actual adjacent colours, focus and selected states in rendered components. Target at least [4.5:1 for normal text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [3:1 for essential visual cues](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Passing these pairs alone cannot establish accessibility.

## Reusable decisions

| Pattern | Always visible | Optional detail |
| --- | --- | --- |
| Routine | Action, local hours, season or date, permission to check | Alternative timer, competing household load, reserve |
| Amount | Indicative amount, sign, unit and period, or a reason it is unavailable | Purchases, supply, discounts, rewards and export credits |
| Comparison | Which costs less, an exact tie or a held comparison, effort and what could reverse it | Both seasonal totals and the full break-even range |
| Assumption | Example or edited value, unit and what it changes | Limits, source and how to restore the example |
| Plan choice | Distinguishable version, current or shortlisted state and conflicts | Full ID, network, dates and review age |

Use comfortable space between decisions and tighter alignment within each one. Prefer a simple divider over another box. A selected control needs a checkmark or text plus its programmatic state. Keep focus visible and stable as results change. Honour reduced motion. Final spacing, corners, icons and motion can wait for the first component review.

**Example language**

- **Known zero** · “0¢/kWh for the first 24 kWh, shared with household use.”
- **Missing price** · “We can show the hours. Check the price before setting a timer.”
- **Held comparison** · “We can’t estimate a yearly saving until we know your export rate.”
- **Close** · “These estimates are close. Would a second timer suit you?” Follow the [worker’s exact comparison](../src/national/README.md#is-it-worth-switching), including ties and seasonal differences.

## Component showcase

**Proposed** · Use local [Storybook for Svelte](https://storybook.js.org/docs/get-started/frameworks/svelte-vite) with synthetic data. Confirm build integration when implementation begins. Keep Storybook, its fixtures and development dependencies out of shipped assets. The production site stays static and account-free.

Start with a routine and its price. Use the [winter switch](../test/site/choices.spec.ts) to show how changing effort changes the answer. Pair it with the [disputed timer](../test/site/routes.spec.ts) where a physical opportunity has no supported price. Then add the long plan name, exact tie, small credit, filtered pin, withdrawn version and invalid input as those components arrive.

Use the same Svelte components and CSS in the showcase and site. Exercise the narrowest phone width, enlarged text, fallback font, keyboard and focus states. The [browser journeys](../TESTING.md#how-the-plan-comparison-check-works) still verify worker answers, privacy and recovery.

**Where changes belong** · Record owner choices and rationale in [Decisions](../DECISIONS.md#frontend-and-identity). Keep reusable guidance here and household flows in the [interaction guide](README.md). Once built, let CSS own the exact values and stories show actual component states. Link to them here instead of maintaining a second gallery of screenshots. The [type comparison](typography.md) is a dated decision aid.
