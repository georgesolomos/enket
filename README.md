# Enket

[Implementation checkpoint and next steps](PROGRESS.md)

Compare residential electricity plans for Australian solar and battery households. The first question is **under what conditions would I choose a different plan?** Show the tariff, what the home can actually use, and how the answer changes with weather, season and operating policy.

This repository is a design sketch. [TypeScript contracts](src/model.ts), an [example profile](examples/home.json) and a [rate lookup](src/rates.ts) are implemented. The lookup expects validated, clock-adjusted inputs. The [P1b collector and review workflow](review/README.md) runs locally. The [local eligibility check](audit/eligibility.md) works on cached offers. The [billing engine](src/billing/README.md) prices synthetic meter traces. The [opportunity analysis](src/opportunities/README.md) compares hardware limits and break-even conditions. Scheduled deployment, physical dispatch simulation and UI are planned.

## Developer guide

**Node.js 26** ([mise](mise.toml)) runs TypeScript directly as ES modules without a build step. **TypeScript 7.1.2** provides [strict type checking](tsconfig.json). Use explicit `.ts` extensions for local imports and keep TypeScript syntax erasable.

### Setup and checks

From the repository root with mise activated in your shell, run

```sh
mise install
npm ci
npm run typecheck
npm test
```

If mise is installed but inactive, prefix each npm or Node command with `mise exec --`, for example `mise exec -- npm ci`. With Node 26 and npm already on your PATH, you can skip `mise install`.

`npm run typecheck` checks `src/**/*.ts` and dependency declarations without emitting JavaScript. `npm test` runs `test/*.test.ts` with Node’s built-in test runner. To try the billing engine locally, run `node examples/billing.ts`.

## First comparison

Start with hardware and preferences. Two owners with identical systems may choose differently because one wants an unattended schedule and the other will trade control for upside. Show what each benefit requires and which conditions the user can decline. Historical meter data is optional.

Run `node examples/opportunities.ts` to compare three synthetic days on the same hardware. In the cloudy winter example, heating leaves only 0.9 kWh of free imports for the charger. The battery alone misses the break-even point, yet free household heating puts the plan ahead. See [the calculations and limits](src/opportunities/README.md).

The [P0 evidence and support matrix](audit/README.md) covers seven SA Power Networks offers. Free charging can have a volume cap, export rewards can sit outside feed-in tables, and a single rate can represent a wholesale estimate. P1 should retain the entire source alongside derived fields.

### Catalogue discovery

P1a found 11,674 residential electricity listings across 38 brands. A sample of 920 details supports deterministic extraction of timed imports, free allowances and timed feed-in rates, with separate evidence for text-only benefits. Treat plan families as review aids. Assume VPP participation for VPP offers unless explicitly optional or covered by a manual exception. Check dispatch rights separately. Defer wholesale simulation.

P1b adds incremental source snapshots and a [review queue](review/README.md). Run `npm ci`, then `node src/ingest/cli.ts refresh globird` and `node src/ingest/cli.ts verify`. Review is optional and independent of any AI provider. [P1c interpretation](src/interpret/README.md) separates published export opportunities from import pricing, preserves review evidence and compares operating effort with household preferences. P2 adds [normalisation and eligibility](audit/eligibility.md). Run `node src/ingest/cli.ts assess globird 'GLO1127666MRE2@EME' examples/home.json 2026-12-24T06:00:00Z` after caching the example revision.

[P2b](audit/coverage/README.md) found seven unmatched names among 26 advertised plan families. Keep a small supplementary review list for these and for conditions missing from matched offers. The [evidence register](audit/coverage/register.md) tracks them separately from billable plans.

## Later dispatch acceptance test

Use two fictional offers with identical supply charges and export terms. A offers free imports from 11 am to 2 pm and charges 40 c/kWh otherwise. B charges 30 c/kWh all day. Hold household demand and solar constant between offers in each scenario.

| Day | Assumptions | A | B |
| --- | --- | ---: | ---: |
| Sunny summer | Solar covers all load and fills the battery | $0 | $0 |
| Cloudy winter | 4 kWh evening shortfall, empty battery, no grid charging | $1.60 | $1.20 |
| Same winter day | A can store 4 kWh during the free window | $0 | $1.20 |

These are incremental energy costs. Assume no other grid flows, 100% efficiency, enough power and headroom, same initial and final charge and no cycling cost. B can wait until evening. With only 1 kWh of free energy delivered to the evening load, A ties B. **The break-even point is 1 kWh delivered**, regardless of the advertised window length. Repeat with losses, reserve constraints and consecutive cloudy days. Separately test an evening export premium against the cost of refilling before morning.

## Architecture and storage

Start with one TypeScript repository. Run a scheduled Node job for public data and share a pure comparison library between tests and a browser worker. Serve versioned files over HTTP. No account, household upload or request-time dependency on the regulator. A static catalogue can replace a query service until measured size or refresh latency justifies one.

| Boundary | Proposed storage and contract |
| --- | --- |
| Source archive | Private object storage, exact response bytes keyed by SHA-256. Record list pages and details with URI, request parameters, response version, fetch time and status in a run manifest. Keep snapshots because expired offers can disappear. |
| Public API | GET /v1/latest.json returns snapshot ID, generated time, retailer coverage and immutable catalogue URL. GET /v1/catalogues/{id}.json returns Catalogue. Revalidate latest, cache immutable snapshots long term. Start with one region. Split by distributor if needed. |
| Household | Versioned Profile JSON file. Keep in memory by default, opt in to local IndexedDB persistence. Store interval series separately by scenario. No address or NMI required. |
| Export | Versioned Report JSON embeds selected offers, traces, profile, assumptions, engine version and results. Treat it as private. Derive a summary CSV for spreadsheets. A profile alone should be enough to start a new comparison. |

Parse all external JSON as unknown. Add runtime schemas before accepting imports, derive types from them and migrate older formats explicitly. Reject unknown versions. Validate timestamps, IANA zones, finite values, units, bounds, unique IDs and references, matching trace lengths and file size. Keep postcodes as strings. Missing limits need a stated assumption or an unresolved result. Schema, snapshot, adapter and engine versions vary independently.

## Build order and exit criteria

1. **P0 · Audit real offers.** [Initial sample complete](audit/README.md). Resolve flagged questions against revision-specific terms before enabling affected calculations.
2. **P1 · Make collection repeatable.** Maintain retailer base URIs from the AER list. Page through lists, fetch details for new or changed (base URI, plan ID, lastUpdated) tuples and periodically recheck unchanged entries. Start daily with bounded concurrency, backoff and Retry-After. Validate identity, page counts and duplicates. Publish atomically after validation. On failure retain the previous retailer snapshot with visible age and error. Infer withdrawals only from a complete successful listing. Test an interrupted refresh, a new plan ID and replay from the archive without network access.
3. **P2 · Normalise and check eligibility.** Separate source facts from household-specific decisions. Filter residential electricity, dates, included/excluded postcodes, distributor, meter and network tariff. Return eligible, ineligible or needs confirmation with reasons. Require evidence for combining export schemes. Preserve contract variation terms, fees, tax basis and unsupported fields. Block affected totals for unresolved demand, tiering, controlled load, dynamic rates or material conditions. Still show verified windows and restrictions. Exit when every fixture has an explained outcome.
4. **P2b · Audit retailer coverage.** [Initial audit of 15 retailers](audit/coverage/README.md) complete. Compare public battery, solar and EV offers from 10–15 retailers against the full residential list and sampled details. Distinguish unmatched products from add-ons, trials, aliases and missing benefits. Record sources, uncertainty and what can be shown independently. Decide whether manual curation, monitoring or bespoke adapters are justified before automating retailer access.
5. **P3 · Compile schedules and verify billing independently.** [Synthetic cases complete](src/billing/README.md). The compiler supports daily supply, flat and timed imports, and a single confirmed export scheme. Preserve decimal strings, compile UTC intervals against local time or fixed AEST and round the net once. Run `node examples/billing.ts` to reproduce a hand-worked $1.80 day. Keep live offers out until evidence supports the relevant assumptions.
6. **P4 · Compare hardware opportunities.** [Synthetic cases complete](src/opportunities/README.md). No history required. Apply explicit vetoes on retailer control and operation first. Bound free charging by window duration, shared allowance, connection, inverter, efficiency and available capacity. Bound exports by reserve, discharge power, shared inverter, export limit, window and paid volume. Show assumptions for unknown headroom or load. Compare summer, winter and cloudy-day needs. Show break-even conditions and avoid adding incompatible maxima. Verify identical hardware produces different shortlists when control preferences differ.
7. **P5 · Model physical dispatch.** Begin with explicit load and PV traces for sunny, cloudy and winter multi-day scenarios. Meter import/export reflects the old controller's decisions and cannot uniquely recover gross load, PV or battery state. Use NEM12 for fixed-flow replay or calibration later. For counterfactuals request inverter data or label synthetic assumptions. Enforce energy balance, reserve, efficiency, power, shared inverter and connection limits, export permissions and no simultaneous charge/discharge or grid import/export. Compare self-consumption, scheduled grid charging and selective export under the same information budget. Require equal terminal energy or account for its value. Label perfect foresight as an upper bound. Pass the worked example and conservation tests.
8. **P6 · Compare and export locally.** For each plan × scenario × policy show supply + imports − export credits, minimum charge, free charging actually used, and remaining uncertainties. Show worst tested cost separately from contractual rate stability. Highlight upside and downside across the same scenarios. Give priorities control over which measures are prominent. Avoid probabilities without defensible weather weights. Verify report round trips and identical calculations in Node and browser, then design the UI around the trade-offs.

## Source evidence

The [AER product reference guide](https://www.aer.gov.au/energy-product-reference-data) describes public access, per-retailer pagination, current offers and coverage (ACT, NSW, Qld, SA, Tas and Vic). Use the [CDR Energy APIs](https://consumerdatastandardsaustralia.github.io/standards/index.html#energy-apis) for wire schemas. Keep endpoint versions independent.

A live probe of the AGL list (x-v 1) and detail (x-v 3) for AGL1067312MRE5@EME returned a July–June period, LOCAL clock, a 09:59 end followed by a 10:00 start, and separate retailer and government feed-in entries. Verify inclusive minute conventions against descriptions before converting to half-open windows. This sample establishes a parsing case only. It says nothing about a particular household's entitlement.

