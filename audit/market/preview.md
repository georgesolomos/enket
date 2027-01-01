# Comparing the private inventory locally

Use the archived 31 December 2026 offers to investigate a household
choice. The sample cannot establish address eligibility or permission
to distribute the files. Keep the server on loopback and all inputs
private. For a fresh checkout, use the
[fictional demo](../../README.md#setup-and-checks).

## Real plans on this Mac

With the
[ignored evidence and additional price checks](prices.md#new-price-evidence) on
this Mac, run `mise exec -- npm run preview:private` and open
[the private site](http://127.0.0.1:4177/). Stop with Ctrl+C. The
[local preview](preview.mjs) rebuilds the files before listening. Only the
built site and reduced catalogue objects reach the browser. Missing captures,
inconsistent scopes, or changed commitments stop startup. Nothing goes into the
fictional catalogue or a signed release.

Try **3056** with 10 kW of solar and 40 kWh of usable storage. Confirm
the network if asked. In **Household settings**, the Victorian example
starts at 11.3 kWh/day in summer and 11.1 in winter. Melbourne solar
starts at 49.7 and 22.3 kWh/day. Enter 25 for winter household
consumption. Check both the annual and winter picks, then choose **Reset usage**.
The [initial estimates](whole-day.md) are unchanged. The website now
scales the whole day, so it cannot reproduce historical edits to midday
alone. The ACT, NSW, Queensland, SA, Tasmania, and Victoria have regional
profiles.

### Does winter consumption change the annual pick?

For the 3056 CitiPower home above, keep Balanced and edit only winter
consumption. Use the [31 December sample](prices.md#new-price-evidence)
and the [whole-day profiles](whole-day.md#reproduce-the-profiles).
Each row gives annual costs in AUD. Both GloBird offers were reviewed
on this network as part of the Victorian price checks.

| Winter kWh/day | FOUR4FREE | CLASSIC | Nectr flat | Nectr timed |
| ---: | ---: | ---: | ---: | ---: |
| 11.1 starting example | $241.18 | $286.91 | $353.72 | $353.72 |
| 25 | $592.96 | $564.13 | $625.26 | $597.83 |

FOUR4FREE leads at the regional estimate. At 25 kWh/day, CLASSIC leads
by $28.83. A different spread of demand within the day could matter
at that margin. Check actual use and the network tariff before switching.

To repeat the independent hourly calculation, use the four CitiPower
revisions GLO820131MR, GLO820224MR, NEC802173MR, and NEC802183MR
from the Victorian sample. With 40 kWh usable and 10% protected, the
battery can deliver 34.2 kWh after discharge losses. Keep the original
hourly amounts for October–March. For the second row, multiply each
April–September hour by 25 divided by the unrounded mean kWh/day for
those 183 days. Round each hour to Wh before netting solar. Retain the
same solar production, tariff hours, and percentages for stored sales.
The independent ledger and the browser agreed on both annual leaders
to the cent. These are conditional examples at the archived rates.

## Which private example should I try?

- **Does selling help?** In [2311](prices.md#choices-to-try) on Essential
  Energy Standard, use both systems. Compare keeping and selling stored
  solar, then set the export limit to zero. For a different pair of
  offers, decline stored sales in [5006](../national/private.md#adelaide).
- **Is a timed plan worth it with solar alone?** Try 3000 in Victoria
  or compare Nectr’s flat and timed rates at 3105 on United Energy.
- **Does the network matter?** In 2113 choose Ausgrid or Endeavour.
  In 2109 check the Ausgrid listings without reviewed prices.
- **Which version matches the bill?** In
  [2321](experience.md#finding-the-right-version)
  on Essential Energy Standard, search by retailer, name, or ID.
  Spaces can replace a hyphen in the retailer name.
- **What if switching is limited?** Try 6000, 6725 with town confirmation,
  or 0800. A town tariff cannot price a remote service.

Page through unpriced listings offline. Filters for reviewed plans leave
these listings visible. They carry no reviewed rate or switching advice.
Only a reviewed version can supply a catalogue reference. For an unreviewed
plan, enter bill rates where that option is available.

The [31 December capture](inventory.md) cannot establish
address eligibility. Network labels can overlap. Check independent and
embedded sellers, solar conditions, and meter permissions. The device
clock controls expiry and may differ from the replay instant.

## Limited-supply routines

On a [limited supply](experience.md#changing-routine-on-limited-supply),
compare each change with the same day. The
[worker](../../src/national/strategy.ts) supplies the local hours, energy after
losses, and each separate price or hold. The
[page](../../site/LimitedOffer.svelte) omits unavailable refills, explains
missing units and import limits, and keeps a lost solar credit outside the
example. A separate restriction can prevent a comparison altogether. Check
tariff access before acting.

## Evening exports in 2040

Try [2040 on Ausgrid](http://127.0.0.1:4177/#postcode=2040&solar=10&battery=32)
with the [private preview](#real-plans-on-this-mac). In the
31 December sample,
[Origin Battery Earner](https://www.originenergy.com.au/solar/battery-plans/)
lists 29¢/kWh from 17:00 to 21:00 and 3¢/kWh otherwise. The
[Ausgrid offer](https://cdr.energymadeeasy.gov.au/origin/cds-au/v1/energy/plans/ORI1206296MRE1@EME)
covers the postcode. Its network tariff, metering, feed-in scheme, and system
limits still matter.

At 23:04 UTC on 31 December 2026, with 10 kW of solar, 32 kWh usable,
and the NSW profile, Balanced estimates a $602.71 credit for the year.
Under **Adjust preferences**, move **Spare stored solar to sell** from 50% to
zero. The estimate
becomes a $157.35 cost. The $760.07 difference uses unrounded estimates.
Actual spare energy and export permission depend on the home.

The [advice](../../site/routines.ts) uses the priced sale and a single
[daily window](../../site/offers.ts) in local time. A tiered sale shows
seasonal quantities beside the first rate, allowance, and subsequent rate.
Shared limits count direct and stored exports together. Withhold a fixed export
instruction for variable windows, unknown terms, blocked choices, and held
years. The [savings summary](../../site/ui/savings.ts) explains sales in the
alternative and the reference independently.

## January comparisons

With the [expanded private edition](processing.md#do-the-new-offers-change-a-choice)
on this Mac, run the following from the repository root.

```sh
mise exec -- npm run preview:private -- .enket/automatic/one \
  9fe4aaad60d98008fe62204d4c506c8a4058f98b9e64a47af0f30ea74322cbac
```

Open [the January comparison](http://127.0.0.1:4181/). Try 2113 on
Ausgrid with a battery alone. Choose **Adjust preferences**, then
**Never** for grid charging. Compare the leading plan and the runner-up.
Return to 2113 and try Endeavour. The server only exposes the selected
snapshot and its network files alongside the site. The trial pointer
exists in memory. Stop with Ctrl+C. The December preview remains separate.
