# P9 household comparison pilot

[The first five versions](../../test/home-fixture.ts) answer two questions for Adelaide 5000. Does the retailer credit make the two general Free 4 versions comparable for solar only? Does a paid refill change the winter choice for battery only? Future X Anytime provides a separate flat control.

Run the [catalogue](../../test/catalogue.test.ts) and [household](../../test/home.test.ts) tests with `mise exec -- node --test test/catalogue.test.ts test/home.test.ts`. To inspect the test scenario locally from the repository root, run

```sh
mise exec -- node --input-type=module <<'JS'
import { compareHome } from './src/engine.ts'
import { at, pilot, correction } from './test/home-fixture.ts'

for (const source of [pilot(), pilot([correction])]) {
  const result = compareHome(source, { at, home: { postcode: '5000', solar: true, battery: false } })
  console.log(result.free4.period, result.free4.keys.map(key => result.versions[key].facts.planId))
  for (const row of Object.values(result.versions)) console.log(row.facts.planId, row.annualAUD)
}
JS
```

## Private build

[observe](../ingest/credits.ts) checks the supplied bytes against their digest, reconciles the listing and checks geography. Retain each slot and path even when a price is missing. Resolve one unique flat RETAILER/OTHER kWh slot against exact endpoint, ID, update, network and postcode targets. A correction owns both price and applicability. Government credits stay separate. The test passes an active set on each build. Rebuilding with an empty set restores the latest observations. The managed register, history, expiry, rollback and publication remain future work.

[buildCatalogue](../ingest/catalogue.ts) takes explicit pilot selections and produces a [strict projection](catalogue.ts). The version key binds scope and source bytes. A change to effective content changes the catalogue ID even when the source key stays the same. The caller supplies a trusted build. Schema checks at both ends reject unexpected fields and incompatible rules. The browser receives no bytes from the private archive, evidence paths or register. Never accept a household-supplied catalogue as authority.

## Shared rules

[compareHome](compare.ts) checks the decision instant, postcode, two ownership answers and optional example settings. Positive sizes up to 100 in steps of 0.01 kW or kWh are supported here. Grid charging defaults to a conditional example. A veto stops free and paid refills. Unknown permissions, retailer access, fees and meter checks remain explicit. The circuit choice narrows Free 4 suggestions while keeping every in-date version inspectable. Compare annual amounts first and fall back to winter general use within the same circuit type. Return all exact ties. Review means no supported choice.

[Monthly days](day.ts) use the [Adelaide assumptions](../../design/README.md#suggested-days), local all-week hours, 6 kW import limit, 10 kW inverter and export limit, and a protected 2 kWh up to capacity. The 24 kWh shared threshold is an explicit example. The source zero tier has no volume. Free 4 uses 11 am–3 pm, with possible refills at 10–11 am, 3–4 pm and 4–6 am. Preserve the household load and replace only dearer later purchases after losses. No stored sales on flat credits, so Balanced and Maximise earnings coincide. This is a repeating energy balance with advance knowledge of the day. It cannot verify chronological dispatch.

Seasonal flows are daily AC kWh means. Costs are AUD per day or per 365-day example. The 10% illustrative purchase and supply uplift excludes credits. Integer ratios preserve energy, efficiency and price precision through aggregation and ranking. Return decimal strings to 12 places at most. Zero direct sales need no credit. An unavailable input holds dependent amounts. Both separate circuits stay unpriced. Future X assumes the missing purchase unit is kWh and uses its undated 3¢ credit conditionally. The example withholds its annual amount because the listed end falls inside the next 365 days.

**Intentional difference from the prototype** · Without a correction the four stale Free 4 listings support no solar-only suggestion. The page separately assumes 1¢ on 704475. Applying the test fact to all four makes 704473 cheaper by $281.2106 in purchases. No household access, battery export permission or real settlement follows. Keep the [isolated experiment](../../audit/p8b.md#reproduce-the-experiment) separate.
