# SA Power Networks evidence

Use these Adelaide studies to check how much free charging or evening
export a household could use. Match the study date and equipment before
relying on a worked figure.

- **24 December 2026** — The [four-offer pilot](pilot.md)
  uses 8 kW solar and 13.5 kWh storage. See the
  [hardware checks](pilot.md#independent-hardware-checks)
  and [replay](pilot.md#reproduction-and-limits). The
  [coverage study](coverage.md)
  uses the wider discovery archive.
- **26 December 2026** — The [larger study](study.md) checks 624 in-date
  records. Find the [exact revision](revisions.md) before following
  [charging](charging.md), [daily allowances](daily.md),
  [Solar Sharer](solar-sharer.md),
  or [sales](sales.md).
- **Maintaining older calculations** — Use the
  [historical household guide](../../src/home/README.md)
  and [regression baselines](baselines.md). For a new comparison, use
  the [national worker](../../src/national/README.md).

## Which assumptions apply?

In the [four-offer pilot](pilot.md), a fourth hour gives a home with
3.7 kW of grid demand room for 2.3 kWh more charging. This assumes
constant imports and no solar during charging. The
[flat check](#first-flat-component-check)
uses the same archive and separate meter readings. The
[review priorities](#review-priorities) below explain what each
retailer’s evidence supports.

The later [Adelaide household comparison](../../src/home/pilot.md)
uses a different load. Its
[example days](../../design/prototype.md#suggested-days)
put 4.7 kW of winter demand at 11:00–15:00, 8 kWh at 16:00–20:00,
and 4 kWh at 00:00–04:00. The separate
[Battery Rewards quote and Origin revisions](../../design/prototype.md#agl-and-origin-evening-exports)
do not enter the four-offer matrix.

## First flat component check

The [pinned test](pilot.ts) uses one complete Adelaide day, 26 December 2026, 4
kWh metered imports, zero exports, and no assumed battery action. The detail
omits the single-rate measure. The CDR default is KWH for this field. Apply it
on a private copy of this exact response after the digest check. Keep the
original missing field in the matrix. Do not change the global unit policy,
remove fees, or expose an executable override.

| Component | AUD |
| --- | ---: |
| Supply | 1.63682909 |
| Usage at 4 × 0.38100273 | 1.52401092 |
| Subtotal before tax | 3.16084001 |
| Subtotal with [10% GST](https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/how-gst-works) assumed for these two charges, rounded once | 3.48 |
| Full bill | Withheld |

The
[Energy Made Easy listing](https://www.energymadeeasy.gov.au/plan?id=FXP1125552SRE1&postcode=5000)
shows 180.05¢ per day and 41.91¢ per kWh including GST. Both match the rounded
source amounts after the conversion. The test preserves the full precision for
multiplication. Confirm payment and delivery method, any additional charges, and
network eligibility.

The fee entries cover connection, disconnection, dishonour, card processing, and
paper bills. An established customer paying by successful direct debit with
electronic bills may avoid them. The schedule compiler retains the fee hold.
The export amount has
no tax adjustment or battery entitlement inferred from this test.

### Reviewed component replay

P7c replays the original [component check](pilot.ts) through the
[private adapter](../../src/components/flat.ts). Run
`mise exec -- node audit/sapn/report.mjs --components` to inspect the
individual decisions, original holds, resolved unit, and remaining holds. The
output must agree with the independent P7a calculation.

The [test decisions](components.ts) use a fictional network tariff, service
answers, and supporting note. They test the boundary without asserting that
Future X accepts a particular site. The source remains the pinned historical
response. A real review needs a verified current capture and customer-specific
evidence. See the [register and limits](../../review/components.md).

## Review priorities

### SolarMax

The
[SA price plan terms, section 1](https://www.covau.com.au/wp-content/uploads/2026/09/CovaU_NonFixed_PricePlan_Onboarding_SM26-NSWQLDSA_v4-04092026.pdf)
support the daily blocks, the off-peak import tail, and the 5¢ export tail. They
require a smart meter and exclude controlled load. Section 3 defaults to site
local time unless otherwise stated. The detail specifies AEST. Check whether
the exact offer summary overrides the default, including the supply day and
daily reset. These are the two possible readings on an Adelaide clock.

| Clock interpretation | Charging | Peak exports |
| --- | --- | --- |
| Site local, either date | 11:00–14:00 | 18:00–21:00 |
| Fixed AEST on 26 December 2026 | 11:30–14:30 | 18:30–21:30 |
| Fixed AEST on 12 June 2027 | 10:30–13:30 | 17:30–20:30 |

The [retailer page](https://www.covau.com.au/solar-battery/) describes battery
charging and discharge and applies the more favourable benefit when periods
overlap. Verify eligibility for the overnight rate, any restriction on
re-exporting grid energy, and treatment of concurrent benefits under the solar
agreement.

The page's 16.5¢ overnight figure including GST is consistent with 0.15 before
tax. The API variation text makes a general inclusive claim. Check each
component against the offer summary, including the GST-exclusive export credit.
Listed fees cover connection, disconnection, reconnection, and failed direct
debit. Review any additional fees. Never sum the two 6–9 pm export entries.

The [P7f import rehearsal](../../review/timed.md) keeps the clock unresolved
and tests each interpretation separately. Run
`mise exec -- node audit/sapn/report.mjs --timed` with the archive. For five
fixed 1 kWh readings, the import amounts before assumed GST are $1.0041 under
LOCAL and $1.3238 under AEST. No actual eligibility, tax, or price decision
follows from either result.

The [P7g export rehearsal](../../review/exports.md) tests the evening rates as
successive tiers under each clock. Run
`mise exec -- node audit/sapn/report.mjs --exports`. The same 3 kWh of direct
solar exports produce test credits of 35¢ under LOCAL and 25¢ under AEST. A
single Wh from storage or an unknown source withholds the credit. Keep the
battery ceiling separate.

### Free 4

**26 December 2026 follow-up** ·
[Energy Made Easy](https://www.energymadeeasy.gov.au/plan?id=OVO704475MRE26&postcode=5000)
displayed the exact ID OVO704475MRE26 and **1¢/kWh retailer feed-in excluding
GST**. It showed 207.05¢/day and import rates of 56.22¢ peak, 17.04¢ shoulder,
32.55¢ overnight, and 0¢ from 11 am to 3 pm, including GST.

The 1¢ amount matches the archived retailer entry, whose dates end in June 2024.
Keep the public listing visible with that conflict. Neither the government
entry nor a right to resell battery energy follows from the public summary. The
historical matrix is unchanged.

The [product page](https://www.ovoenergy.com.au/the-free-4-plan) presents 24
kWh/day. Its [fair use policy](https://www.ovoenergy.com.au/terms-fair-use)
addresses repeated excess and possible loss of the plan. Neither establishes
the marginal price of the next kWh in this SA revision.

Check personal use, grid charging, commercial export restrictions, circuit
scope, the paid tail, and current retailer FiT. Controlled load is excluded from
free usage. Confirm whether GreenPower is selected and whether other fees apply
beyond connection and disconnection. The retailer export description specifies
ex GST. Do not extend that wording to unrelated charges. The detected plan
conditions pass for this meter, but billing still needs these answers.

### ZEROHERO

**Confirmed fact · 26 December 2026** · GloBird confirms that joining its VPP
is optional on standard residential ZEROHERO. The
[VPP enrolment page](https://www.globirdenergy.com.au/join-vpp/) distinguishes
the core plan from optional event income. The
[battery FAQ](https://www.globirdenergy.com.au/energy-saver/battery/) explains
that sign-up requires ticking the consent checkbox.

GloBird leaves the battery disconnected without the inverter details.
Households can schedule it themselves. The $1/kWh wholesale-spike credit
depends on VPP participation and an event. Keep it separate from the $1/day
low-import reward.

This owner-confirmed [product fact](../../src/interpret/vpp.ts) supersedes the
earlier customer report limited to GLO1127666MRE2@EME. It includes
GLO1127667MRE2@EME with controlled load. The
[current review scope](../../src/interpret/participation-reviews.ts) binds the
finding to exact records.

[Recheck a changed capture](../../DECISIONS.md#regional-evidence-and-rollout)
before applying it again. Check separately contracted rebate or participation
obligations on their own evidence. The offer still has restricted eligibility.
Check equipment, new-customer access, control, and eligibility for each reward
separately.

[Product conditions](https://www.globirdenergy.com.au/energy-saver/zerohero/)
flag possible battery charging pauses, excluded circuits, and a 28-day fair-use
basis. Reconcile this with the API daily 50 kWh tier. Verify daily reset and
which household imports consume the allowance.

The evening incentive already includes the base FiT. Confirm energy origin and
reward access before using it. The $1 low-import reward and $365 discount
describe the same opportunity. Check equality at 0.03 kWh/hour, measurement
intervals, event overrides, and stacking. Keep critical events outside routine
dispatch. The base FiT refers to GST where applicable.

Check tax separately for the credits and any other fees beyond connection and
disconnection. The [P0 investigation](../sample.md#why-zerohero-needs-a-review)
records the earlier discrepancy.
