# Can I go over my subscription allowance?

**2 January 2027 · January capture, private comparison.** At 5024 with
10 kW solar and 32 kWh usable, ask who can charge the battery before
choosing ENGIE Battery Set & Forget Extra. A retailer refill counts
against the household's monthly allowance. Even with a known weekly
fee, the zero rates in the feed cannot establish savings.

## Same household, same meter readings

Take a 28-day February in SA with no opening balance. Assume an
identical routine, no exports, no separate circuit, and the same grid
imports including battery charging on each plan. Compare the advertised
$30/week on ENG1230060MRE1@EME with an illustrative GST-inclusive
$1/day plus 50¢/kWh. These are conditional costs for four complete
weeks. They exclude any plan change or unconfirmed extra charge.

| Imported kWh | Ordinary bill | Subscription fee | What changes |
| ---: | ---: | ---: | --- |
| 149 | $102.50 | $120 | Carry 1 kWh unless it expires |
| 150 | $103 | $120 | Nothing left to carry |
| 151 | $103.50 | $120 | Within the buffer |
| 180 | $118 | $120 | At the buffer, no reminder |
| 181 | $118.50 | $120 | First reminder with no prior breaches |
| 185 | $120.50 | $120 | Just 50¢ available to cover any extra cost |

The ordinary bill rises by 50¢ per extra kWh. The subscription fee
alone breaks even at 184 kWh. The conditions specify reminders,
without a verified per-kWh excess price. At 185 kWh, an additional
$1 would put the ordinary plan ahead by 50¢. Do not quote a saving.

**Change only the reset date.** Import 140 kWh in January and
185 kWh in February. The ordinary plan costs $221.50 for 59 days
in either case. With the same listed daily equivalent, the fee
component is $252.86 including GST, before any price change.
With 10 kWh carried into February, 185 stays within the buffer
even if the 20% applies only to the 150 kWh base. A 1 February
anniversary clears the 10 kWh. The same usage now triggers a reminder.
Confirm the renewal fee before relying on the second month.

**Change only the refill.** At 180 kWh, another 1 kWh of retailer
charging takes the home from the buffer boundary to a reminder
with no carry. The unused buffer never becomes a credit.

## Terms and discrepancies

Reviewed the [special conditions, clauses 2–6](https://engie.com.au/set-and-forget-special-conditions),
their [PDF, page 2](https://engie.com.au/sites/default/files/2026-05/ENGIE%20battery%20set%20and%20forget%20terms%20and%20conditions%202026.pdf#page=2),
and the [retailer FAQ](https://engie.com.au/residential/energy-efficiency/set-and-forget).
The PDF digest is
`b11de4f056ff579ac21b810ed6d87c8af61cfffa849208fcbd49be4fa6f586f7`.

- Extra monthly kWh from December, March, June, and September are
  150, 400, 654, and 130 in SA, and 200, 475, 484, and 175 in NSW.
  Both sum to 4,002 over twelve months against the printed 4,000.
  Confirm the signed Details and partial months. Do not allocate
  a daily tier or silently trim 2 kWh.
- Carry accumulates until the anniversary. Confirm the balance, reset
  date, and buffer treatment with carry. Excess does not roll forward.
  A reminder requires more than 120% with no carry. The FAQ describes
  possible transfer or termination after three reminders. Clause 6
  refers to consecutive twelve-month windows and leaves the consequence
  incomplete. Check prior reminders and any replacement price.
- The initial price lasts twelve months. Listed daily amounts before
  GST of 3.8961 in SA and 2.987 in NSW imply about $30 and $23 for
  seven days with GST. Only ENG1230060MRE1@EME explicitly advertises
  $30/week in the capture. The public Extra examples quote $30/week
  at 5000 and $23/week at 2000. Their first-year amounts of $1,564
  and $1,199 agree with 365 daily charges after rounding to dollars.
  Never add the two representations together. Check the signed fee,
  start date, and renewal. Lite and Standard are advertised separately
  with no matching current feed revisions in this review.
- Both versions of clause 2 exclude another VPP and life support.
  The PDF excludes controlled load. The HTML omits that exclusion.
  Twenty-two revisions still list a separate circuit. Mark enrolment
  disputed and ask before switching. Confirm homeowner
  eligibility and places under the 500-customer limit.
- Confirm both systems, the smart meter, continuous internet, compatible
  equipment, and export capacity for full discharge (at least 5 kW).
  The feed gives a 5–10 kW solar inverter range, the PDF and FAQ
  give 6–10 kW, and the HTML conditions give 5–15 kW.
  Check battery units against the 10 kWh minimum. Panel capacity alone
  proves neither. VPP participation and remote control are required.
  ENGIE can charge, pause, and discharge to the grid. The average
  cycle limit and its exceptions cannot predict dispatch or backup.
  Clause 4 mentions 20% but clause 6c specifies 19% of a full cycle
  per day on average over the year, with exceptions. Check the signed
  limits and backup reserve. The feed lists zero feed-in credit.
  Do not assume independent sales.

## Inventory

Run `mise exec -- node audit/market/subscriptions.mjs market-jan01`
into a fresh private file. The [reader](subscriptions.mjs) verifies
original responses and keeps overlapping signals separate. Reconcile
with the [mapper](../../src/ingest/market.ts) and the
[earlier count](counts.md#outstanding-terms). Review new fee types,
names, and text hits manually. No text screen proves completeness.

Of 11,667 details, 829 had ended. The only all-zero general schedules
were 31 current ENGIE Extra revisions, four SA from 16 December and
27 NSW from 8 December 2026. They account for 55 network rows with
repeated Essential Energy coverage. The 10,838 current revisions also
include 240 access memberships dependent on wholesale prices.

| Retailer | Annual field | Fixed field | Amount in feed |
| --- | ---: | ---: | ---: |
| Amber | 165 | 25 | $300 |
| GloBird | 20 | 20 | $264 |
| Ezi Market (silver-asset) | 10 | 0 | $264 |

Preserve fixed versus annual units. Verify membership discounts,
billing frequency, GST, network charges, and actual interval imports
and exports before comparing. A membership buys access to variable
prices. It establishes no included kWh or excess rate. Ezi Market
needs this check even with a generic unresolved purchase reason.
Keep these listings unpriced. The other 54 Amber standing offers
have no membership field. Do not transfer the market fee. Other
hits include partner memberships, wholesale adjustments, price spike
benefits, and export allowances. None establishes a subscription
allowance. The manual rates and WA and NT routines are separate
from the residential feed.

## What the household can check

On 2 January 2027 in 5024 with both systems, Happy Hour Plus leads
with general supply. Selecting a separate circuit puts Origin Battery
Earner first. Neither ENGIE Extra reference establishes savings.
Test ENG1230060MRE1@EME without the circuit and ENG1230059MRE1@EME
with it. Asking, accepting, declining, and returning to unanswered
kept both references held. Senior and EV opt-ins cannot resolve
the sign-up conditions or grant dispatch rights.

The [subscription mapper](../../src/ingest/managed-subscription.ts)
keeps terms tied to the exact source and network. Each review digest
uses the canonical array in `confirmed`, including the original detail
digest and both dates. Repeat the inventory and verify the external
terms before refreshing those decisions. A changed zero schedule
needs review even if its title stays the same. The
[tests](../../src/ingest/managed-subscription.test.ts) also cover
changed scope and paid usage beyond an initial zero tier.

The earlier hold kept totals out of picks but left an apparent
free charging window and omitted compulsory control. Keep the
original rates in the private processing report. Remove the zero
purchase schedule from dispatch, retain the listed supply charge
and feed-in credit, and identify the weekly fee in **What to check**.
The [bill reference test](../../src/national/compare.test.ts)
protects this distinction for an automatic listing.

Keep the reviewed HTML, PDF, and inventory in .enket/subscriptions/.
The online conditions digest is
`0eed2492e13f861bef56dc694660a01e8f45dfd426a77eb0f5bb4c6766547ea3`.
The product page digest is
`18d15a39229bd77e338b9de86206e8f84e73388189a4877da01645537e83511d`.
Recheck both on change, particularly whether controlled loads qualify.

## Verification

Compared 4a8bd72c with bc172b7c on the same January capture using
the [private procedure](processing.md#repeat-a-private-comparison).
Ran the assessment in scratch with the selector write disabled.
The report without a prior comparison lacked the change header.
Recalculated the header against the previous records. Matched the
entire report, including 10,838 revisions and no alerts. Reopened
all 20 served files. Neither default selector changed.

- All 81,787 combined records retained their status and any annual
  price. Only the 31 managed revisions changed reasons. Across 13,799
  offer and supply combinations per home, the home with both systems
  kept 13,655 partial results and 144 gaps. Partial can mean a known
  component alone. No annual subscription bill follows. The three
  other homes lacked required equipment. No wholesale membership
  gained a ranking.
- Matched annual prices, partial counts, and annual and seasonal picks
  for both circuit choices across 2,984 supplies and four homes.
  No gains or losses. Replayed these 23,872 website cases on e3e8dd2f.
  The final edition clarifies the PDF conflict on 38 network rows.
  Checked that only this warning and review times changed on the rows,
  and matched every combined outcome again. Compared sampled charges
  with all 365 dates on 55 network rows for each home.
- On the final edition in 5024, inspected both variants offline at
  1434 and 390 px. Checked 320 px reflow, both filters, switching
  circuit, and returning to the initial recommendation. No extra
  requests. The [historical study](prices.md#reproduction) remains
  separate from these results.

### Size and cold visits

Local Chromium 161.0.8219.4, Ausgrid 2113, both systems, 844 px high.
Milliseconds from final submission to usable picks in fresh contexts.
Origin Battery Earner led with an estimated $602.71 annual credit
each time.

| Edition | Largest object in bytes | Desktop 1434 px | Emulated phone 390 px |
| --- | ---: | --- | --- |
| 4a8bd72c before | 2,789,169 | 2567, 2555, 2579 | 2877, 2585, 2563 |
| bc172b7c | 2,793,049 | 2841, 2839, 2841 | 2879, 2880, 2917 |
| 4a8bd72c on the final site | 2,789,169 | 3001, 3012, 2844 | 2891, 2891, 2879 |

The largest wrapped file grew by 3,880 bytes and stayed below 4 MiB.
The later control was also slower than the first run. These samples
cannot isolate machine variation from a change in worker speed.
Keep physical device and hosted measurements for P13f.
