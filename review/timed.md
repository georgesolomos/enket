# Rehearsing a timed import review

**The clock changes which kWh are free.** The
[archived SolarMax detail](../audit/sapn/README.md#solarmax) specifies AEST.
The plan terms describe a local default with exceptions. P7f keeps both
[window hypotheses](../src/comparison/windows.md) visible. The ordinary result
has no import amount. Two separate exercises show the consequences of choosing
each clock, without deciding which one the retailer applies.

Run the [portable tests](../test/integration/components/imports.test.ts)
without private files. The other commands require the discovery archive.

```sh
mise exec -- node --test test/integration/components/imports.test.ts
mise exec -- node audit/sapn/report.mjs --timed
mise exec -- node audit/sapn/report.mjs --timed --json
```

## The same five readings

On 26 December 2026 the example household imports 1 kWh in each half hour
starting at 02:00, 08:00, 11:00, 12:00 and 16:00 Adelaide time. All other
readings are zero. Both traces keep the five nonzero readings at identical UTC
instants. The leading and trailing zeros differ because a complete AEST day
starts half an hour later. There are no exports or battery actions.

| Assumed clock | Free window in Adelaide | Free imports | Import calculation before assumed GST | With illustrative 10% |
| --- | --- | ---: | --- | ---: |
| Site local | 11:00–14:00 | 2 kWh | $0.15 + $0.3197 + $0.5344 = $1.0041 | $1.10 |
| Fixed AEST | 11:30–14:30 | 1 kWh | $0.15 + 2 × $0.3197 + $0.5344 = $1.3238 | $1.46 |

The 11:00 reading alone accounts for the 31.97¢ difference before tax. The
overnight rate, network tariff, meter qualification and tax basis are **test
assumptions**. A household that moves its charging schedule would have
different flows. These results isolate clock sensitivity only.

## What the exercise verifies

[rehearseTimed](../src/components/timed.ts) runs privately in Node.
[The pilot](../audit/sapn/report.mjs) verifies the archived listing, revision
and raw bytes against the SolarMax pin before running the exercise. Portable
tests use a fictional identity and a new digest. The separate
`enket.timed-import-exercise` register accepts only test decisions and test
approvals. There is no live timed adapter.

- [Shared verification](../src/components/decisions.ts) checks the source
  identity, archive age, decision digest, exact site and network scope, current
  approval, sign-up and effective dates, and referenced bytes. Two current
  decisions in one register conflict. The
  [two exercises](../audit/sapn/timed.ts) deliberately run in isolation. A flat
  approval has no effect here.
- The supporting test note must cover clock, scope, service, rates and tax. The
  decision identifies the clock taking precedence, inclusive final minutes,
  contract-midnight reset, the first and excess paths, tax assumption and
  absence of stacking. Digest checks cannot prove the meaning of a document.
  The real terms still need human review.
- The fixed input requires all
  [P7c service answers](components.md#household-inputs), general supply,
  household load only and confirmed overnight eligibility. The only pending
  qualification allowed in the exercise is the smart-meter description at
  `/electricityContract/eligibility/0`. The Type 4 smart meter itself must be
  confirmed. The original eligibility finding stays visible. A meter total
  cannot prove how energy was used.
- The adapter checks the full all-week, all-year shape of
  `/electricityContract/tariffPeriod/0/timeOfUseRates`. Index 0 covers peak
  hours, 1 contains three off-peak windows, 2 covers overnight and 3 has the 50
  kWh midday block. The excess rate must equal the off-peak rate. Units, rate
  counts, periods and boundaries are checked against the detail. Review data
  cannot replace prices.
- [Daily settlement](../src/billing/blocks.md) allows one outside rate. This
  tariff has three. A private [billing schedule](../src/billing/schedule.ts)
  supplies the actual timing and first-rate paths. Only the identified midday
  tier hold is removed on the working copy. The adapter splits each day's
  midday Wh at 50,000 and prices the excess separately. Feeding this
  intermediate schedule directly into ordinary billing would incorrectly make
  every midday Wh free.
- Use exact, aligned readings for complete contract days, with zero exports.
  Each charge shows the UTC bounds of its schedule segment, rate path, Wh, unit
  price and amount. The two midday entries refer to the same segment. The
  allocation does not establish a precise instant of exhaustion. Decimal prices
  and whole Wh are accumulated before any tax conversion or rounding.

The adapter returns an import component or a hold. The fee and export holds
remain and `totalAUD` stays null. It grants no permissions and changes neither
eligibility nor v1 files. The 50 kWh boundary tests deliberately use larger
volumes than the example site's connection can deliver in three hours. They
verify tariff arithmetic independently of dispatch feasibility.
