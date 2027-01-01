# Maintaining earlier household comparisons

For the website, start in [national](../national/README.md). It shares
the [Solar Sharer rule](solar-sharer.ts) with this directory. Keep the
[regulatory tests](solar-sharer.test.ts) in scope when changing that
rule. The website does not load the pilot catalogue.

## Compatibility

Choose the caller before interpreting an old result.

- [compareHome](compare.ts) accepts the frozen `home-39` catalogue with
  `adelaide-39` rules for postcode 5000. Result version 39 includes
  recurring labels and seasonal highlights for every active key.
  Version 38 lacks that guarantee. A new revision cannot inherit a
  pilot review.
- [openRegion](regions.ts) reads historical `regional-5` files.
  Follow the [regional contract](regional.md) for network choice,
  fallback, and independently reviewed membership. Its Adelaide
  projection can contain revisions the direct pilot must reject.
- The [Adelaide prototype](../../design/prototype.md) and
  [private v1 reports](../report/README.md) have their own assumptions.

The [pilot day](day.ts) uses 10 kW solar and 32 kWh usable where owned.
It protects up to 2 kWh, limits imports to 6 kW and exports to 10 kW,
and caps `inverterOperatingKW` at 10 kW. The default `home.inverterKW`
is 10. Keep these settings fixed when
reproducing an archived result. The
[current defaults](../national/README.md#what-the-first-visit-assumes)
can give the same home a different answer.

## Trace an Adelaide decision

Start with the [portable selections](../../test/fixtures/archived.ts).
Keep recurring, dated, and managed subscription inputs separate.

1. Follow a
   [credit correction](pilot.md#what-changes-when-the-free-4-credit-is-corrected)
   through the private build. A hypothetical 1¢ credit separates two
   Free 4 options for a solar-only home. Neither controlled circuit
   gains a whole-home estimate.
2. Check the [exact current plan](pilot.md#exact-current-plan-and-savings),
   [filters](pilot.md#import-and-circuit-filters), and
   [picks](pilot.md#picks-and-display-order). A kept version can differ
   from the automatic choice.
3. For a yearly amount, compare the [worked plans](recurring.md).
   For a specific day, check the [charging window](dated.md),
   [allowance](dated.md#reviewed-daily-allowances), or
   [sale](dated.md#dated-sale-options). A window alone grants no access.

The [SA Power Networks study](../../audit/sapn/study.md) owns the
selection counts. Check the
[revision ledger](../../audit/sapn/revisions.md#revision-ledger)
before assuming a test covers the same source, circuit, and dates.
Use the [replay guide](../../test/replays.md#historical-inputs) for
private captures. Keep the independent amounts and commitments separate
from the implementation under review.
