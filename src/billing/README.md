# Pricing a meter trace

The [national calculation](../national/calculation.md) shares clock and money
helpers with this module. Use the schedule compiler here for explicit scenario
terms and recorded flows.

**What would these meter readings cost?** Run
`mise exec -- node examples/billing.ts` from the repository root.
The [synthetic example](../../examples/billing.ts) prints the schedule,
source pointers, and bill for 12 January 2026 in Adelaide. The meter
flows are given. To choose when to run a battery, see
[dispatch](../dispatch/README.md).

| Component | Calculation | AUD |
| --- | --- | ---: |
| Supply | 1 day × 1.1000 | 1.10 |
| Imports | 2.5 kWh × 0.32123456 | 0.8030864 |
| Export credit | 1.25 kWh × 0.0800 | −0.10 |
| Net before rounding | Supply + imports − credit | 1.8030864 |
| **Payable** | **Round once** | **1.80** |

For synthetic hard daily limits and paid excess, see
[daily allowances in time order](blocks.md). The independent experiment leaves
the schedule compiler’s real tier holds intact.

## Contract boundary

[compileSchedule](schedule.ts) takes a [normalised offer](../offer.ts), a
`BillingRange`, and explicit `BillingTerms` from trusted scenario code. The
terms must name the same brand, plan ID, and `lastUpdated`. These checks catch
mistakes in scenarios. They do not prove retailer terms, household eligibility,
tax treatment, or permission to operate a battery.

No live or cached plan has been approved for this billing path. Keep this
separate from review notes and imported JSON. A production adapter still needs
evidence tied to the endpoint, source digest, network, applicable dates, and
household.

- Use minute-aligned UTC instants in a half-open range up to 367 elapsed days.
  For now the whole range must fit the revision's effective dates. A sign-up
  deadline may differ from an existing customer's contract end. Confirm this
  distinction before real billing.
- LOCAL uses the site's IANA zone through [Intl](clock.ts). AEST always uses
  UTC+10. The same clock defines supply days. A partial first or last day
  withholds supply and the total. A short or long day still costs one daily
  charge. Segments split at each midnight, clock change, and import or export
  boundary. Their UTC bounds distinguish repeated wall times.
- Seasons include both month-days. A missing pair on an export scheme means
  year-round for these scenarios. Imports and supply require both dates.
  Overnight windows follow their starting weekday and season. Specify inclusive
  or exclusive end minutes explicitly for timed prices. Inclusive 10:59 and
  exclusive 11:00 both stop at 11:00. A null convention withholds timed
  pricing. Mixed conventions need a separate adapter.
- Select exactly one feed-in entry by its JSON pointer and confirm entitlement
  and energy origin for the entire trace. A single entry can contain several
  time bands. This releases only the named entitlement hold. Multiple schemes,
  tiers, and other eligibility holds remain unresolved. A null option keeps
  exports unknown. Explicitly disabled exports require zero export readings.
- Missing or overlapping rates block that direction even if no energy was
  recorded there. Hold the total when any blocker remains, including unpriced
  benefits or fees. Independent components stay visible. Use the original
  interpretation for evidence of unsupported opportunities such as
  volume-capped free periods.

## Meter readings

[bill](bill.ts) accepts the in-memory Schedule and a MeterTrace. Supply
equal-length arrays of nonnegative safe integer Wh starting at the schedule
start. Intervals are consecutive elapsed minutes of equal duration (1–1,440)
and must cover the entire range. Invalid inputs throw. Unresolved contract
facts return null amounts and blockers with paths.

Default `exact` allocation blocks a direction when a non-zero reading straddles
different prices. Choose `uniform` only when assuming constant flow within each
interval. For example, a 1 kWh reading from 11:00 to noon with free imports
starting at 11:20 incurs exactly one third of the paid rate under that
assumption. No energy is rounded at the boundary. The
[tests](../../test/integration/billing/bill.test.ts) include a full year of
five-minute readings, both daylight saving changes, and independent timed
exports.

## Settlement convention

Prices are signed AUD decimal strings. Preserve the original spelling on each
segment. Use a common scale of 10¹⁸ per dollar internally, rejecting higher
precision. With whole Wh and equal-length intervals of M minutes, accumulate
price × Wh × minutes of overlap for each direction. A daily supply price uses a
multiplier of 1,000 × M. All three sums therefore have denominator 10¹⁸ × 1,000
× M. Use BigInt throughout the calculation.

Subtract export credit from supply plus imports **before** rounding. Round the
net amount once to cents, with exact half cents rounded away from zero. Show
independent components to at most 12 decimal places using the same tie rule.
These display values never feed into the net. This is an Enket comparison
convention. A retailer may round differently. Prices must already reflect the
intended tax treatment. No automatic GST adjustment.
